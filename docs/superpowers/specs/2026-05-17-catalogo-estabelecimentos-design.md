# Subsystem #2 — Catálogo & Estabelecimentos — Design Spec

**Date:** 2026-05-17
**Documento Mestre reference:** cap. 6 (Fluxo Verificado)
**Depends on:** #0 Foundation (schema, AppError, middleware, Supabase client), #1 Auth (JWT, `auth` middleware, `users` table)
**Independent of:** #3 Pedidos, #4 Pagamentos (commission volume input and boost billing are deferred to those subsystems)
**Verification:** Build + unit/fake tests are the gate. Live Supabase / FE↔BE e2e is **deferred** per the established cadence (env-exit-by-design integration suites, run in batch once the user unlocks Supabase).

---

## 1. Goal

Deliver the verified-flow catalog domain: establishment cadastro with manual operator approval, a flat product catalog (name, description, price, photo, category, per-product time-of-day availability), scaled commission as a pure tested function, optional paid boost modeled with catalog ranking (billing deferred to #4), establishment pause and weekly hours. Wire the relevant `apps/web` screens to the real endpoints.

## 2. Scope decisions (locked during brainstorming)

| Decision | Choice |
|---|---|
| Catalog depth | **Núcleo**: establishment + flat product. Variations / addons / addon-groups are **out of scope** (future sub-spec #2b or when #3 needs them). |
| Approval mechanism | **`users.role` enum + `requireRole('operator')`**. Operator promoted via SQL/seed for now. |
| Commission & boost | **Model + rank now, charge later.** Commission = pure function; boost = table + catalog ranking; **no payment** (TODO → #4). |
| Photos | Store **URLs** (no binary upload infra). `establishments.photo_urls text[]`, `products.photo_url`. |
| Pause & hours (6.6) | Included at establishment level. |
| Min 5 products + 3 photos + CNPJ + PIX (6.1) | Enforced at **submit-for-approval**, not at row creation. |
| Categories | Free-text string on establishment + product. No categories table (YAGNI). |

## 3. Architecture

New module `apps/api/src/modules/catalog/` mirroring the #1 auth pattern exactly:

- `catalog.repository.ts` — Supabase service_role data access. No business logic.
- `catalog.service.ts` — pure business logic, dependencies injected (`CatalogDeps`), unit-testable with an in-memory fake repository (same pattern as `auth.service.ts`).
- `catalog.routes.ts` — Express 5 router + Zod request validation, maps service results / `AppError` to the `{ error: { code, message } }` envelope.

Supporting:

- `apps/api/src/lib/commission.ts` — pure helper `commissionBpsForVolume`.
- `apps/api/src/http/middleware/auth.ts` — add `requireRole(role)` middleware (composes with existing `auth` middleware).
- `packages/shared/src/catalog.ts` — shared request/response DTOs (Zod-inferred or plain TS types, consistent with `packages/shared/src/auth.ts`).
- `supabase/migrations/0003_catalog.sql` — schema extension. Handed to the user to run in the Supabase SQL Editor (Supabase deferred). Idempotent-friendly (`add column if not exists`, `create table if not exists`).

Route registration in `apps/api/src/http/app.ts` alongside the existing auth router.

## 4. Data model — `supabase/migrations/0003_catalog.sql`

All statements use `if not exists` / `add column if not exists` so re-running is safe. RLS stays enabled on every table (backstop; API uses service_role).

### 4.1 `users` (extend)
```
alter table users add column if not exists role text not null default 'customer';
-- allowed: 'customer' | 'merchant' | 'courier' | 'operator'
```
A CHECK constraint enumerates the four roles. `operator` is granted manually via SQL/seed (no self-service promotion in #2).

### 4.2 `establishments` (extend)
Existing columns (from `0001`): `id, owner_user_id, cnpj, name, pix_key, status, commission_bps, created_at`.

Add:
```
description       text
category          text
photo_urls        text[]      not null default '{}'
hours_json        jsonb       not null default '{}'::jsonb
paused_until      timestamptz
rejected_reason   text
submitted_at      timestamptz
approved_at       timestamptz
```

Status lifecycle (string `status`, CHECK constraint): `draft` → `pending` → `approved` | `rejected`. `rejected` may return to `draft` on edit + re-submit. `0001` default is `'pending'`; migration sets the default to `'draft'` going forward (`alter column ... set default 'draft'`) and leaves existing rows untouched.

`hours_json` shape (per ISO weekday 1–7, omitted day = closed):
```json
{ "1": [{ "open": "08:00", "close": "18:00" }], "6": [{ "open": "09:00", "close": "13:00" }] }
```

### 4.3 `products` (extend)
Existing columns (from `0001`): `id, establishment_id, name, price_cents, photo_url, active, created_at`.

Add:
```
description     text
category        text
available_from  time          -- nullable: null/null = always available
available_to    time
```
If exactly one of `available_from`/`available_to` is set it is treated as "always" (defensive; validated at the service layer to require both-or-neither on write).

### 4.4 `establishment_boost` (new)
```
create table if not exists establishment_boost (
  id               uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references establishments(id) on delete cascade,
  plan             text not null,            -- 'bronze' | 'prata' | 'ouro'
  starts_at        timestamptz not null default now(),
  expires_at       timestamptz not null,
  status           text not null default 'active', -- 'active' | 'cancelled' | 'expired'
  created_at       timestamptz not null default now()
);
create index if not exists establishment_boost_active_idx
  on establishment_boost (establishment_id, status, expires_at);
alter table establishment_boost enable row level security;
```
CHECK constraints enumerate `plan` and `status`. Monthly price per plan (Bronze R$79 / Prata R$129 / Ouro R$199) lives in code config, **not** charged in #2 (no `payments` row created — explicit `// TODO(#4): charge boost` marker).

## 5. Commission — `apps/api/src/lib/commission.ts`

Pure, no I/O, fully unit-tested:

```ts
// cap. 6.3 — comissão escalonada sobre o valor dos itens (não incide sobre frete/taxa)
export function commissionBpsForVolume(monthlyVolumeCents: number): 900 | 800 | 700 {
  if (monthlyVolumeCents <= 500_000) return 900;        // até R$ 5.000  -> 9%
  if (monthlyVolumeCents <= 1_500_000) return 800;      // R$ 5k–15k     -> 8%
  return 700;                                            // > R$ 15.000   -> 7%
}
```
Boundary semantics: `<= 500_000` inclusive at 9%; `<= 1_500_000` inclusive at 8%; `> 1_500_000` is 7%. Negative input is clamped to 0 (treated as 9% tier) and the service logs a warning.

Service method `recomputeCommission(establishmentId, monthlyVolumeCents)` calls the pure function and persists `commission_bps`. The volume argument is supplied by the caller; in #2 there is no order/payment source yet, so this method is exercised only via unit tests and an operator-internal path. Wiring volume from real orders/payments is explicitly **#3/#4 work** (marked `// TODO(#3/#4): feed real monthly volume`).

## 6. Endpoints

All under the existing API prefix. JSON in/out, Zod-validated, `{ error: { code, message } }` on failure.

### 6.1 Merchant (requires `auth`; ownership-checked)
| Method | Path | Behavior |
|---|---|---|
| `POST` | `/establishments` | Create. Caller becomes `owner_user_id`; caller `users.role` set to `merchant` if currently `customer`. Status `draft`. |
| `PATCH` | `/establishments/:id` | Update mutable fields (name, description, category, cnpj, pix_key, photo_urls). Owner only. If status `rejected`, allowed and clears `rejected_reason`. |
| `POST` | `/establishments/:id/submit` | Validate ≥5 active products **and** ≥3 `photo_urls` **and** non-empty `cnpj` **and** non-empty `pix_key`; on success status → `pending`, set `submitted_at`. Else `ESTABLISHMENT_NOT_READY`. |
| `POST` | `/establishments/:id/pause` | Body `{ minutes: 15 | 30 | 60 }`. Sets `paused_until = now() + minutes`. Owner only. |
| `PUT` | `/establishments/:id/hours` | Replace `hours_json` (validated shape). Owner only. |
| `POST` | `/establishments/:id/boost` | Body `{ plan: 'bronze'|'prata'|'ouro' }`. Creates an `active` `establishment_boost` row, `expires_at = now()+30d`. **No charge** (TODO #4). Owner only. |
| `DELETE` | `/establishments/:id/boost` | Sets the current active boost `status = 'cancelled'`. Owner only. |
| `GET` | `/establishments/mine` | List establishments owned by caller (any status). |
| `POST` | `/establishments/:id/products` | Create product. Owner only. |
| `PATCH` | `/establishments/:id/products/:pid` | Update product (incl. `active`, availability window — both-or-neither). Owner only. |
| `DELETE` | `/establishments/:id/products/:pid` | Soft path: set `active=false` (no hard delete in #2 to preserve future order references). Owner only. |

### 6.2 Operator (requires `auth` + `requireRole('operator')`)
| Method | Path | Behavior |
|---|---|---|
| `GET` | `/operator/establishments?status=pending` | List by status (default `pending`). |
| `POST` | `/establishments/:id/approve` | Status `pending` → `approved`, set `approved_at`. Else `INVALID_STATE`. |
| `POST` | `/establishments/:id/reject` | Body `{ reason }`. Status `pending` → `rejected`, set `rejected_reason`. |

### 6.3 Public catalog (auth optional — readable without a token)
| Method | Path | Behavior |
|---|---|---|
| `GET` | `/catalog/establishments?category=&openNow=` | Only `approved`. Optional `category` filter. Optional `openNow=true` filters by `hours_json` for the current time and `paused_until` not in the future. **Ranking:** establishments with an `active`, non-expired boost first (ordered Ouro > Prata > Bronze), then the rest, each group by `name asc`. |
| `GET` | `/catalog/establishments/:id` | Establishment detail + its menu (only `active` products; each product annotated `availableNow` based on its time window; establishment annotated `open`/`paused`). 404 if not `approved`. |
| `GET` | `/catalog/products/:id` | Product detail (parent must be `approved`). |

`openNow` / `availableNow` / boost-expiry are computed at read time from a single injected `now()` clock (DI for deterministic tests).

## 7. Authorization rules

- `auth` middleware (from #1) populates the authenticated user.
- Ownership check: merchant endpoints load the establishment and require `owner_user_id === authUser.id`, else `NOT_ESTABLISHMENT_OWNER` (HTTP 403).
- `requireRole('operator')`: new middleware; reads `users.role`; mismatch → `FORBIDDEN_ROLE` (HTTP 403). Composes after `auth`.
- Public catalog endpoints skip `auth` entirely (no token required); if a token is present it is ignored for these routes in #2.

## 8. Error model

Extend `AppErrorCode` union with: `ESTABLISHMENT_NOT_FOUND` (404), `NOT_ESTABLISHMENT_OWNER` (403), `ESTABLISHMENT_NOT_READY` (422), `FORBIDDEN_ROLE` (403), `BOOST_PLAN_INVALID` (400), `PRODUCT_NOT_FOUND` (404), `INVALID_STATE` (409). All flow through the existing error middleware → `{ error: { code, message } }`. HTTP status mapping added to the existing status map.

## 9. Frontend wiring (`apps/web`)

Add `src/lib/catalog-api.js` built on the existing `apiGet`/`apiPost`/`ApiError`/`withAuthRetry` (from #1). State-based navigation preserved; existing PT copy preserved; props (`onContinue`/`onBack`) unchanged.

| Screen | Wiring |
|---|---|
| `ScreenPartnerOnboarding` (PartnerExtras2) | `POST /establishments` then `POST /establishments/:id/submit`; surface `ESTABLISHMENT_NOT_READY`. |
| `ScreenPartnerMenu` (PartnerExtras2) | `GET /establishments/mine` → first owned establishment's products. |
| `ScreenPartnerNewProduct` (PartnerExtras2) | `POST /establishments/:id/products`. |
| `ScreenPartnerProduct` (PartnerPlus) | `PATCH /establishments/:id/products/:pid` (incl. active toggle). |
| `ScreenPartnerSettings` (PartnerPlus) | `PUT /hours`, `POST /pause`, `POST|DELETE /boost`. |
| `ScreenHome` (Shopping) | `GET /catalog/establishments` (category + openNow), render boost-ranked list. |
| `ScreenMerchant` (Shopping) | `GET /catalog/establishments/:id` (detail + menu). |
| `ScreenProduct` (Shopping) | `GET /catalog/products/:id`. |

Screens keep working with placeholder data if the API is unreachable (deferred-infra friendliness): a fetch failure shows the existing static layout with a non-blocking notice, never a crash.

## 10. Testing

| Layer | Tests | Runs now? |
|---|---|---|
| `lib/commission.ts` | Pure unit: boundaries (0, 500000, 500001, 1500000, 1500001), negative clamp. | Yes |
| `catalog.service.ts` | Unit with in-memory fake repository (auth-service pattern): create→submit gating (≥5 products / 3 photos / cnpj / pix), ownership, approve/reject transitions, boost create/cancel, pause, hours validation, catalog ranking (boost ordering + openNow + product availability window), recomputeCommission persistence. Injected `now()` clock. | Yes |
| `catalog.routes.ts` | supertest with fake deps: status codes, error envelope, `requireRole` gating, ownership 403, public routes need no token. | Yes |
| `catalog-api.js` (web) | Vitest: request shaping, `withAuthRetry` integration, error mapping. | Yes |
| Integration / live Supabase | `0003` applied, real establishment→submit→approve→catalog round-trip, FE↔BE. | **Deferred** (env-exit by design) |

## 11. Out of scope (explicit)

- Product variations, addons, addon-groups, "escolha 1 obrigatório / até N opcional" (6.2 advanced) — future sub-spec.
- Boost payment/charging and commission's real monthly-volume source — #4 / #3.
- Order placement, merchant accept/reject of orders, split (6.5) — #3.
- Binary photo upload / storage — store URLs only.
- Admin/operator UI screens — operator endpoints are API-only in #2.
- Política de mesma carta enforcement / penalties (6.7) — not modeled in #2.
