# Catálogo & Estabelecimentos (Subsistema #2) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the verified-flow catalog domain — establishment cadastro with operator approval, flat product catalog, scaled commission, modeled boost with catalog ranking, pause/hours — and wire the relevant `apps/web` screens to it.

**Architecture:** New `apps/api/src/modules/catalog/` module mirroring the existing `#1` auth pattern exactly (repository = Supabase data access, service = pure DI'd logic testable with an in-memory fake, routes = Express 5 + Zod). Pure helpers in `apps/api/src/lib/`. Shared DTOs in `packages/shared`. Schema extension in a new migration handed to the user (Supabase live verification deferred).

**Tech Stack:** Node 22, Express 5, TypeScript (ESM, NodeNext, `.js` import specifiers), Zod, `@supabase/supabase-js` (service_role), Vitest + supertest, React 18 + Vite (apps/web), `import.meta.env`.

**Spec:** `docs/superpowers/specs/2026-05-17-catalogo-estabelecimentos-design.md`

**Branch:** continue on `feat/backend-foundation` (current working branch; #0 + #1 live here).

---

## File Structure

| File | Responsibility |
|---|---|
| `supabase/migrations/0003_catalog.sql` | Schema extension: `users.role`, `establishments`/`products` columns, `establishment_boost` table. Idempotent. User applies in SQL Editor. |
| `apps/api/src/lib/commission.ts` | Pure `commissionBpsForVolume`. |
| `apps/api/src/lib/catalogTime.ts` | Pure time helpers: `hhmm`, `isOpenNow`, `isWithinWindow`. |
| `apps/api/src/errors/AppError.ts` | Extend `AppErrorCode` union with catalog codes. |
| `packages/shared/src/catalog.ts` | Zod request schemas + inferred types. |
| `packages/shared/src/index.ts` | Re-export `./catalog.js`. |
| `apps/api/src/http/middleware/auth.ts` | Add `requireRole(role, lookupRole)`. |
| `apps/api/src/modules/catalog/catalog.repository.ts` | Supabase data access + row types + `CatalogRepo` interface. |
| `apps/api/src/modules/catalog/catalog.service.ts` | Business logic, `CatalogDeps` DI, fake-testable. |
| `apps/api/src/modules/catalog/catalog.routes.ts` | Express router; service injected for testability. |
| `apps/api/src/http/app.ts` | Register `catalogRouter`. |
| `apps/web/src/lib/catalog-api.js` | Frontend catalog API client (uses existing `api.js`/`auth-store.js`). |
| `apps/web/src/screens/PartnerExtras2.jsx`, `PartnerPlus.jsx`, `Shopping.jsx` | Wire screens to endpoints. |

**Test files:** `apps/api/test/unit/commission.test.ts`, `apps/api/test/unit/catalogTime.test.ts`, `apps/api/test/unit/catalogService.test.ts`, `apps/api/test/integration/catalogRoutes.test.ts` (runs now, fake service), `apps/api/test/integration/catalog.test.ts` (deferred, env-exit live), `packages/shared/test/catalog.test.ts`, `apps/web/src/lib/catalog-api.test.js`.

**Deferred-verification contract (unchanged from #0/#1):** build + unit/fake tests are the gate. The live-Supabase integration suite (`catalog.test.ts`) `process.exit`s on placeholder `.env` by design — it is code-complete-but-unverified until the user applies migrations and supplies creds.

---

## Task 1: Migration `0003_catalog.sql`

**Files:**
- Create: `supabase/migrations/0003_catalog.sql`

- [ ] **Step 1: Write the migration**

Create `supabase/migrations/0003_catalog.sql` with exactly:

```sql
-- 0003_catalog.sql — Subsystem #2 Catálogo & Estabelecimentos (Documento Mestre cap. 6)
-- Idempotent: safe to re-run. Apply in the Supabase SQL Editor.

-- cap. 6.1 / authz: user roles
alter table users add column if not exists role text not null default 'customer';
do $$ begin
  alter table users add constraint users_role_chk
    check (role in ('customer','merchant','courier','operator'));
exception when duplicate_object then null; end $$;

-- cap. 6.1 establishment cadastro + 6.6 pausa/horários + approval lifecycle
alter table establishments add column if not exists description text;
alter table establishments add column if not exists category text;
alter table establishments add column if not exists photo_urls text[] not null default '{}';
alter table establishments add column if not exists hours_json jsonb not null default '{}'::jsonb;
alter table establishments add column if not exists paused_until timestamptz;
alter table establishments add column if not exists rejected_reason text;
alter table establishments add column if not exists submitted_at timestamptz;
alter table establishments add column if not exists approved_at timestamptz;
alter table establishments alter column status set default 'draft';
do $$ begin
  alter table establishments add constraint establishments_status_chk
    check (status in ('draft','pending','approved','rejected'));
exception when duplicate_object then null; end $$;

-- cap. 6.2 catálogo núcleo (sem variações/adicionais nesta fatia)
alter table products add column if not exists description text;
alter table products add column if not exists category text;
alter table products add column if not exists available_from time;
alter table products add column if not exists available_to time;

-- cap. 6.4 boost de visibilidade (sem cobrança nesta fatia — cobrança = #4)
create table if not exists establishment_boost (
  id               uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references establishments(id) on delete cascade,
  plan             text not null check (plan in ('bronze','prata','ouro')),
  starts_at        timestamptz not null default now(),
  expires_at       timestamptz not null,
  status           text not null default 'active' check (status in ('active','cancelled','expired')),
  created_at       timestamptz not null default now()
);
create index if not exists establishment_boost_active_idx
  on establishment_boost (establishment_id, status, expires_at);
alter table establishment_boost enable row level security;
```

- [ ] **Step 2: Verify structure**

Run: `node -e "const s=require('fs').readFileSync('supabase/migrations/0003_catalog.sql','utf8'); ['users_role_chk','photo_urls','hours_json','establishment_boost','available_from','establishments_status_chk'].forEach(k=>{if(!s.includes(k))throw new Error('missing '+k)}); console.log('OK')"`
Expected: `OK`

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0003_catalog.sql
git commit -m "feat(#2): migration 0003 catalog schema (user applies in SQL Editor)"
```

> **Note for the controller:** this migration is **not** auto-applied. Per `[[supabase-provisioning-workflow]]` the user runs it in the Supabase SQL Editor later; live verification stays deferred.

---

## Task 2: `commission.ts` (pure)

**Files:**
- Create: `apps/api/src/lib/commission.ts`
- Test: `apps/api/test/unit/commission.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/commission.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { commissionBpsForVolume } from '../../src/lib/commission.js';

describe('commissionBpsForVolume (cap. 6.3)', () => {
  it('9% up to and including R$5.000', () => {
    expect(commissionBpsForVolume(0)).toBe(900);
    expect(commissionBpsForVolume(500_000)).toBe(900);
  });
  it('8% above R$5.000 up to and including R$15.000', () => {
    expect(commissionBpsForVolume(500_001)).toBe(800);
    expect(commissionBpsForVolume(1_500_000)).toBe(800);
  });
  it('7% above R$15.000', () => {
    expect(commissionBpsForVolume(1_500_001)).toBe(700);
    expect(commissionBpsForVolume(99_999_999)).toBe(700);
  });
  it('clamps negative volume to the 9% tier', () => {
    expect(commissionBpsForVolume(-1)).toBe(900);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/commission.test.ts`
Expected: FAIL — cannot find module `../../src/lib/commission.js`

- [ ] **Step 3: Write the implementation**

Create `apps/api/src/lib/commission.ts`:

```ts
// cap. 6.3 — comissão escalonada sobre o valor dos itens (não incide sobre frete/taxa).
// Volume mensal em centavos. Limites: até R$5.000 -> 9%, R$5k–15k -> 8%, > R$15k -> 7%.
export function commissionBpsForVolume(monthlyVolumeCents: number): 900 | 800 | 700 {
  const v = monthlyVolumeCents < 0 ? 0 : monthlyVolumeCents;
  if (v <= 500_000) return 900;
  if (v <= 1_500_000) return 800;
  return 700;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd apps/api && npx vitest run test/unit/commission.test.ts`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/lib/commission.ts apps/api/test/unit/commission.test.ts
git commit -m "feat(#2): commissionBpsForVolume pure helper (cap. 6.3)"
```

---

## Task 3: `catalogTime.ts` (pure open-now / availability)

**Files:**
- Create: `apps/api/src/lib/catalogTime.ts`
- Test: `apps/api/test/unit/catalogTime.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/catalogTime.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { hhmm, isWithinWindow, isOpenNow } from '../../src/lib/catalogTime.js';

const d = (iso: string) => new Date(iso);

describe('hhmm', () => {
  it('formats local-UTC time as HH:MM', () => {
    expect(hhmm(d('2026-05-17T09:05:00Z'))).toBe('09:05');
    expect(hhmm(d('2026-05-17T23:59:00Z'))).toBe('23:59');
  });
});

describe('isWithinWindow', () => {
  it('null/null means always available', () => {
    expect(isWithinWindow(null, null, d('2026-05-17T03:00:00Z'))).toBe(true);
  });
  it('half-open interval [from, to)', () => {
    expect(isWithinWindow('08:00', '11:00', d('2026-05-17T08:00:00Z'))).toBe(true);
    expect(isWithinWindow('08:00', '11:00', d('2026-05-17T10:59:00Z'))).toBe(true);
    expect(isWithinWindow('08:00', '11:00', d('2026-05-17T11:00:00Z'))).toBe(false);
    expect(isWithinWindow('08:00', '11:00', d('2026-05-17T07:59:00Z'))).toBe(false);
  });
  it('a single bound set is treated as always (defensive)', () => {
    expect(isWithinWindow('08:00', null, d('2026-05-17T01:00:00Z'))).toBe(true);
  });
});

describe('isOpenNow (cap. 6.6)', () => {
  // 2026-05-17 is a Sunday -> ISO weekday 7
  const sundayHours = { '7': [{ open: '09:00', close: '13:00' }] };
  it('open when now is within a configured interval for that weekday', () => {
    expect(isOpenNow(sundayHours, null, d('2026-05-17T10:00:00Z'))).toBe(true);
  });
  it('closed outside the interval', () => {
    expect(isOpenNow(sundayHours, null, d('2026-05-17T14:00:00Z'))).toBe(false);
  });
  it('closed when the weekday is absent', () => {
    expect(isOpenNow({ '1': [{ open: '00:00', close: '23:59' }] }, null, d('2026-05-17T10:00:00Z'))).toBe(false);
  });
  it('closed while paused even if within hours', () => {
    expect(isOpenNow(sundayHours, d('2026-05-17T10:30:00Z').toISOString(), d('2026-05-17T10:00:00Z'))).toBe(false);
  });
  it('open again once the pause has expired', () => {
    expect(isOpenNow(sundayHours, d('2026-05-17T09:30:00Z').toISOString(), d('2026-05-17T10:00:00Z'))).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/catalogTime.test.ts`
Expected: FAIL — cannot find module `../../src/lib/catalogTime.js`

- [ ] **Step 3: Write the implementation**

Create `apps/api/src/lib/catalogTime.ts`:

```ts
// Pure time helpers for cap. 6.2 (per-product availability) and cap. 6.6 (open/pause).
// All comparisons use UTC components so behavior is deterministic and timezone-stable in tests.
export type HoursInterval = { open: string; close: string };
export type HoursJson = Record<string, HoursInterval[]>;

export function hhmm(now: Date): string {
  const h = String(now.getUTCHours()).padStart(2, '0');
  const m = String(now.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

// Half-open [from, to). null/null (or a single bound) means "always".
export function isWithinWindow(from: string | null, to: string | null, now: Date): boolean {
  if (!from || !to) return true;
  const cur = hhmm(now);
  return cur >= from && cur < to;
}

// ISO weekday 1..7 (Mon..Sun). getUTCDay() returns 0..6 (Sun..Sat).
function isoWeekday(now: Date): string {
  const dow = now.getUTCDay();
  return String(dow === 0 ? 7 : dow);
}

export function isOpenNow(hours: HoursJson, pausedUntilIso: string | null, now: Date): boolean {
  if (pausedUntilIso && new Date(pausedUntilIso).getTime() > now.getTime()) return false;
  const intervals = hours[isoWeekday(now)];
  if (!intervals || intervals.length === 0) return false;
  const cur = hhmm(now);
  return intervals.some((i) => cur >= i.open && cur < i.close);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd apps/api && npx vitest run test/unit/catalogTime.test.ts`
Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/lib/catalogTime.ts apps/api/test/unit/catalogTime.test.ts
git commit -m "feat(#2): catalogTime pure helpers (open-now/availability, cap. 6.2/6.6)"
```

---

## Task 4: Shared catalog DTOs + AppError codes

**Files:**
- Create: `packages/shared/src/catalog.ts`
- Modify: `packages/shared/src/index.ts` (add one export line)
- Modify: `apps/api/src/errors/AppError.ts` (extend union)
- Test: `packages/shared/test/catalog.test.ts`

- [ ] **Step 1: Write the failing test**

Create `packages/shared/test/catalog.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import {
  CreateEstablishmentRequest, CreateProductRequest, PauseRequest,
  BoostRequest, SetHoursRequest, RejectRequest
} from '../src/catalog.js';

describe('catalog DTOs', () => {
  it('CreateEstablishmentRequest requires a non-empty name', () => {
    expect(CreateEstablishmentRequest.safeParse({ name: 'Loja' }).success).toBe(true);
    expect(CreateEstablishmentRequest.safeParse({ name: '' }).success).toBe(false);
  });
  it('CreateProductRequest requires non-negative integer priceCents', () => {
    expect(CreateProductRequest.safeParse({ name: 'X', priceCents: 1000 }).success).toBe(true);
    expect(CreateProductRequest.safeParse({ name: 'X', priceCents: -1 }).success).toBe(false);
    expect(CreateProductRequest.safeParse({ name: 'X', priceCents: 1.5 }).success).toBe(false);
  });
  it('PauseRequest only accepts 15/30/60', () => {
    expect(PauseRequest.safeParse({ minutes: 30 }).success).toBe(true);
    expect(PauseRequest.safeParse({ minutes: 45 }).success).toBe(false);
  });
  it('BoostRequest only accepts bronze/prata/ouro', () => {
    expect(BoostRequest.safeParse({ plan: 'ouro' }).success).toBe(true);
    expect(BoostRequest.safeParse({ plan: 'diamond' }).success).toBe(false);
  });
  it('SetHoursRequest validates weekday keys and HH:MM', () => {
    expect(SetHoursRequest.safeParse({ hours: { '7': [{ open: '09:00', close: '13:00' }] } }).success).toBe(true);
    expect(SetHoursRequest.safeParse({ hours: { '7': [{ open: '9:0', close: '13:00' }] } }).success).toBe(false);
  });
  it('RejectRequest requires a reason', () => {
    expect(RejectRequest.safeParse({ reason: 'incompleto' }).success).toBe(true);
    expect(RejectRequest.safeParse({ reason: '' }).success).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd packages/shared && npx vitest run test/catalog.test.ts`
Expected: FAIL — cannot find module `../src/catalog.js`

- [ ] **Step 3: Write the shared DTOs**

Create `packages/shared/src/catalog.ts`:

```ts
import { z } from 'zod';

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'expected HH:MM');
const weekday = z.enum(['1', '2', '3', '4', '5', '6', '7']);

export const HoursInterval = z.object({ open: hhmm, close: hhmm });
export type HoursInterval = z.infer<typeof HoursInterval>;

export const CreateEstablishmentRequest = z.object({
  name: z.string().min(1),
  cnpj: z.string().optional(),
  pixKey: z.string().optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  photoUrls: z.array(z.string().url()).optional()
});
export type CreateEstablishmentRequest = z.infer<typeof CreateEstablishmentRequest>;

export const UpdateEstablishmentRequest = z.object({
  name: z.string().min(1).optional(),
  cnpj: z.string().optional(),
  pixKey: z.string().optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  photoUrls: z.array(z.string().url()).optional()
});
export type UpdateEstablishmentRequest = z.infer<typeof UpdateEstablishmentRequest>;

export const SetHoursRequest = z.object({
  hours: z.record(weekday, z.array(HoursInterval))
});
export type SetHoursRequest = z.infer<typeof SetHoursRequest>;

export const PauseRequest = z.object({
  minutes: z.union([z.literal(15), z.literal(30), z.literal(60)])
});
export type PauseRequest = z.infer<typeof PauseRequest>;

export const BoostRequest = z.object({ plan: z.enum(['bronze', 'prata', 'ouro']) });
export type BoostRequest = z.infer<typeof BoostRequest>;

export const CreateProductRequest = z.object({
  name: z.string().min(1),
  priceCents: z.number().int().nonnegative(),
  description: z.string().optional(),
  category: z.string().optional(),
  photoUrl: z.string().url().optional(),
  availableFrom: hhmm.optional(),
  availableTo: hhmm.optional()
});
export type CreateProductRequest = z.infer<typeof CreateProductRequest>;

export const UpdateProductRequest = z.object({
  name: z.string().min(1).optional(),
  priceCents: z.number().int().nonnegative().optional(),
  description: z.string().optional(),
  category: z.string().optional(),
  photoUrl: z.string().url().optional(),
  active: z.boolean().optional(),
  availableFrom: hhmm.optional(),
  availableTo: hhmm.optional()
});
export type UpdateProductRequest = z.infer<typeof UpdateProductRequest>;

export const RejectRequest = z.object({ reason: z.string().min(1) });
export type RejectRequest = z.infer<typeof RejectRequest>;
```

- [ ] **Step 4: Re-export from the shared index**

Modify `packages/shared/src/index.ts` — append:

```ts
export * from './catalog.js';
```

(Resulting file is two lines: `export * from './auth.js';` then `export * from './catalog.js';`.)

- [ ] **Step 5: Extend the AppError union**

Modify `apps/api/src/errors/AppError.ts` — replace the `RESET_TOKEN_INVALID` terminal line of the union so it reads:

```ts
  | 'RESET_TOKEN_INVALID'
  | 'ESTABLISHMENT_NOT_FOUND'
  | 'NOT_ESTABLISHMENT_OWNER'
  | 'ESTABLISHMENT_NOT_READY'
  | 'FORBIDDEN_ROLE'
  | 'BOOST_PLAN_INVALID'
  | 'PRODUCT_NOT_FOUND'
  | 'INVALID_STATE';
```

(Only the final union member changes from `'RESET_TOKEN_INVALID';` to the block above; nothing else in the file changes.)

- [ ] **Step 6: Run tests to verify they pass**

Run: `cd packages/shared && npx vitest run test/catalog.test.ts`
Expected: PASS (6 tests)
Run: `cd apps/api && npx tsc -p tsconfig.json --noEmit`
Expected: exit 0 (union compiles)

- [ ] **Step 7: Commit**

```bash
git add packages/shared/src/catalog.ts packages/shared/src/index.ts packages/shared/test/catalog.test.ts apps/api/src/errors/AppError.ts
git commit -m "feat(#2): shared catalog DTOs + AppError catalog codes"
```

---

## Task 5: `requireRole` middleware

**Files:**
- Modify: `apps/api/src/http/middleware/auth.ts` (add `requireRole`)
- Test: `apps/api/test/integration/requireRole.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/integration/requireRole.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { requireRole } from '../../src/http/middleware/auth.js';
import { errorMiddleware } from '../../src/http/middleware/error.js';

function appWith(userId: string | null, role: string | null) {
  const app = express();
  app.use((req, _res, next) => { (req as unknown as { userId: string | null }).userId = userId; next(); });
  app.get('/op', requireRole('operator', async () => role), (_req, res) => { res.json({ ok: true }); });
  app.use(errorMiddleware);
  return app;
}

describe('requireRole', () => {
  it('passes when role matches', async () => {
    const res = await request(appWith('u1', 'operator')).get('/op');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
  it('403 FORBIDDEN_ROLE when role differs', async () => {
    const res = await request(appWith('u1', 'merchant')).get('/op');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN_ROLE');
  });
  it('401 AUTH_REQUIRED when no authenticated user', async () => {
    const res = await request(appWith(null, null)).get('/op');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/integration/requireRole.test.ts`
Expected: FAIL — `requireRole` is not exported

- [ ] **Step 3: Add `requireRole` to the auth middleware**

Modify `apps/api/src/http/middleware/auth.ts` — append (keep the existing `requireAuth` unchanged):

```ts
export function requireRole(
  role: string,
  lookupRole: (userId: string) => Promise<string | null>
): RequestHandler {
  return async (req, _res, next) => {
    const userId = (req as unknown as { userId?: string }).userId;
    if (!userId) return next(new AppError('AUTH_REQUIRED', 401, 'Not authenticated'));
    try {
      const actual = await lookupRole(userId);
      if (actual !== role) return next(new AppError('FORBIDDEN_ROLE', 403, 'Forbidden'));
      next();
    } catch {
      next(new AppError('FORBIDDEN_ROLE', 403, 'Forbidden'));
    }
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd apps/api && npx vitest run test/integration/requireRole.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/http/middleware/auth.ts apps/api/test/integration/requireRole.test.ts
git commit -m "feat(#2): requireRole middleware (operator gate)"
```

---

## Task 6: `catalog.repository.ts` (Supabase data access + types)

**Files:**
- Create: `apps/api/src/modules/catalog/catalog.repository.ts`

> Like `auth.repository.ts`, this thin Supabase layer is exercised by the **deferred** live integration suite (Task 13), not by unit tests. `npx tsc --noEmit` is the gate here.

- [ ] **Step 1: Write the repository + interface + row types**

Create `apps/api/src/modules/catalog/catalog.repository.ts`:

```ts
import { db } from '../../db/supabase.js';

export interface EstablishmentRow {
  id: string;
  owner_user_id: string;
  cnpj: string | null;
  name: string;
  pix_key: string | null;
  status: string;
  commission_bps: number;
  description: string | null;
  category: string | null;
  photo_urls: string[];
  hours_json: Record<string, { open: string; close: string }[]>;
  paused_until: string | null;
  rejected_reason: string | null;
  submitted_at: string | null;
  approved_at: string | null;
  created_at: string;
}

export interface ProductRow {
  id: string;
  establishment_id: string;
  name: string;
  price_cents: number;
  photo_url: string | null;
  active: boolean;
  description: string | null;
  category: string | null;
  available_from: string | null;
  available_to: string | null;
  created_at: string;
}

export interface BoostRow {
  id: string;
  establishment_id: string;
  plan: 'bronze' | 'prata' | 'ouro';
  starts_at: string;
  expires_at: string;
  status: 'active' | 'cancelled' | 'expired';
  created_at: string;
}

const EST_COLS =
  'id,owner_user_id,cnpj,name,pix_key,status,commission_bps,description,category,photo_urls,hours_json,paused_until,rejected_reason,submitted_at,approved_at,created_at';
const PROD_COLS =
  'id,establishment_id,name,price_cents,photo_url,active,description,category,available_from,available_to,created_at';

export interface CatalogRepo {
  createEstablishment(ownerUserId: string, f: {
    name: string; cnpj: string | null; pix_key: string | null;
    description: string | null; category: string | null; photo_urls: string[];
  }): Promise<EstablishmentRow>;
  getEstablishmentById(id: string): Promise<EstablishmentRow | null>;
  updateEstablishment(id: string, patch: Record<string, unknown>): Promise<void>;
  listEstablishmentsByOwner(ownerUserId: string): Promise<EstablishmentRow[]>;
  listEstablishmentsByStatus(status: string): Promise<EstablishmentRow[]>;
  listApprovedEstablishments(): Promise<EstablishmentRow[]>;
  countActiveProducts(estId: string): Promise<number>;
  listActiveProducts(estId: string): Promise<ProductRow[]>;
  createProduct(estId: string, f: {
    name: string; price_cents: number; description: string | null;
    category: string | null; photo_url: string | null;
    available_from: string | null; available_to: string | null;
  }): Promise<ProductRow>;
  getProduct(pid: string): Promise<ProductRow | null>;
  updateProduct(pid: string, patch: Record<string, unknown>): Promise<void>;
  createBoost(estId: string, plan: string, startsAt: Date, expiresAt: Date): Promise<void>;
  getActiveBoost(estId: string, now: Date): Promise<BoostRow | null>;
  cancelActiveBoost(estId: string): Promise<void>;
  listActiveBoosts(now: Date): Promise<BoostRow[]>;
  setUserRoleIfCustomer(userId: string): Promise<void>;
  getUserRole(userId: string): Promise<string | null>;
}

export const catalogRepo: CatalogRepo = {
  async createEstablishment(ownerUserId, f) {
    const { data, error } = await db.from('establishments')
      .insert({
        owner_user_id: ownerUserId, name: f.name, cnpj: f.cnpj, pix_key: f.pix_key,
        description: f.description, category: f.category, photo_urls: f.photo_urls,
        status: 'draft'
      })
      .select(EST_COLS).single();
    if (error) throw error;
    return data as EstablishmentRow;
  },

  async getEstablishmentById(id) {
    const { data } = await db.from('establishments').select(EST_COLS).eq('id', id).maybeSingle();
    return (data as EstablishmentRow) ?? null;
  },

  async updateEstablishment(id, patch) {
    const { error } = await db.from('establishments').update(patch).eq('id', id);
    if (error) throw error;
  },

  async listEstablishmentsByOwner(ownerUserId) {
    const { data } = await db.from('establishments').select(EST_COLS)
      .eq('owner_user_id', ownerUserId).order('created_at', { ascending: false });
    return (data as EstablishmentRow[]) ?? [];
  },

  async listEstablishmentsByStatus(status) {
    const { data } = await db.from('establishments').select(EST_COLS)
      .eq('status', status).order('submitted_at', { ascending: true });
    return (data as EstablishmentRow[]) ?? [];
  },

  async listApprovedEstablishments() {
    const { data } = await db.from('establishments').select(EST_COLS)
      .eq('status', 'approved').order('name', { ascending: true });
    return (data as EstablishmentRow[]) ?? [];
  },

  async countActiveProducts(estId) {
    const { count } = await db.from('products')
      .select('id', { count: 'exact', head: true })
      .eq('establishment_id', estId).eq('active', true);
    return count ?? 0;
  },

  async listActiveProducts(estId) {
    const { data } = await db.from('products').select(PROD_COLS)
      .eq('establishment_id', estId).eq('active', true)
      .order('created_at', { ascending: true });
    return (data as ProductRow[]) ?? [];
  },

  async createProduct(estId, f) {
    const { data, error } = await db.from('products')
      .insert({
        establishment_id: estId, name: f.name, price_cents: f.price_cents,
        description: f.description, category: f.category, photo_url: f.photo_url,
        available_from: f.available_from, available_to: f.available_to, active: true
      })
      .select(PROD_COLS).single();
    if (error) throw error;
    return data as ProductRow;
  },

  async getProduct(pid) {
    const { data } = await db.from('products').select(PROD_COLS).eq('id', pid).maybeSingle();
    return (data as ProductRow) ?? null;
  },

  async updateProduct(pid, patch) {
    const { error } = await db.from('products').update(patch).eq('id', pid);
    if (error) throw error;
  },

  async createBoost(estId, plan, startsAt, expiresAt) {
    const { error } = await db.from('establishment_boost')
      .insert({
        establishment_id: estId, plan,
        starts_at: startsAt.toISOString(), expires_at: expiresAt.toISOString(),
        status: 'active'
      });
    if (error) throw error;
  },

  async getActiveBoost(estId, now) {
    const { data } = await db.from('establishment_boost').select('*')
      .eq('establishment_id', estId).eq('status', 'active')
      .gt('expires_at', now.toISOString())
      .order('expires_at', { ascending: false }).limit(1).maybeSingle();
    return (data as BoostRow) ?? null;
  },

  async cancelActiveBoost(estId) {
    const { error } = await db.from('establishment_boost')
      .update({ status: 'cancelled' })
      .eq('establishment_id', estId).eq('status', 'active');
    if (error) throw error;
  },

  async listActiveBoosts(now) {
    const { data } = await db.from('establishment_boost').select('*')
      .eq('status', 'active').gt('expires_at', now.toISOString());
    return (data as BoostRow[]) ?? [];
  },

  async setUserRoleIfCustomer(userId) {
    const { error } = await db.from('users')
      .update({ role: 'merchant' }).eq('id', userId).eq('role', 'customer');
    if (error) throw error;
  },

  async getUserRole(userId) {
    const { data } = await db.from('users').select('role').eq('id', userId).maybeSingle();
    return (data as { role: string } | null)?.role ?? null;
  }
};
```

- [ ] **Step 2: Verify it compiles**

Run: `cd apps/api && npx tsc -p tsconfig.json --noEmit`
Expected: exit 0

- [ ] **Step 3: Commit**

```bash
git add apps/api/src/modules/catalog/catalog.repository.ts
git commit -m "feat(#2): catalog.repository (Supabase data access + CatalogRepo interface)"
```

---

## Task 7: `catalog.service.ts` — establishment lifecycle

**Files:**
- Create: `apps/api/src/modules/catalog/catalog.service.ts`
- Test: `apps/api/test/unit/catalogService.test.ts`

This task creates the service file and the establishment-lifecycle methods (`createEstablishment`, `updateEstablishment`, `submitEstablishment`, `listMine`). Tasks 8–11 extend the **same** `makeCatalogService` return object and the **same** test file.

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/catalogService.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { makeCatalogService, type CatalogDeps } from '../../src/modules/catalog/catalog.service.js';
import type {
  EstablishmentRow, ProductRow, BoostRow, CatalogRepo
} from '../../src/modules/catalog/catalog.repository.js';

export function fakeCatalogDeps(nowIso = '2026-05-17T10:00:00Z'): CatalogDeps & {
  _est: EstablishmentRow[]; _prod: ProductRow[]; _boost: BoostRow[]; _roles: Record<string, string>;
} {
  const est: EstablishmentRow[] = [];
  const prod: ProductRow[] = [];
  const boost: BoostRow[] = [];
  const roles: Record<string, string> = {};
  let n = 0;
  const repo: CatalogRepo = {
    createEstablishment: async (owner, f) => {
      const row: EstablishmentRow = {
        id: 'e' + ++n, owner_user_id: owner, cnpj: f.cnpj, name: f.name, pix_key: f.pix_key,
        status: 'draft', commission_bps: 900, description: f.description, category: f.category,
        photo_urls: f.photo_urls, hours_json: {}, paused_until: null, rejected_reason: null,
        submitted_at: null, approved_at: null, created_at: nowIso
      };
      est.push(row); return row;
    },
    getEstablishmentById: async (id) => est.find(e => e.id === id) ?? null,
    updateEstablishment: async (id, patch) => {
      const e = est.find(x => x.id === id); if (e) Object.assign(e, patch);
    },
    listEstablishmentsByOwner: async (owner) => est.filter(e => e.owner_user_id === owner),
    listEstablishmentsByStatus: async (s) => est.filter(e => e.status === s),
    listApprovedEstablishments: async () => est.filter(e => e.status === 'approved'),
    countActiveProducts: async (eid) => prod.filter(p => p.establishment_id === eid && p.active).length,
    listActiveProducts: async (eid) => prod.filter(p => p.establishment_id === eid && p.active),
    createProduct: async (eid, f) => {
      const row: ProductRow = {
        id: 'p' + ++n, establishment_id: eid, name: f.name, price_cents: f.price_cents,
        photo_url: f.photo_url, active: true, description: f.description, category: f.category,
        available_from: f.available_from, available_to: f.available_to, created_at: nowIso
      };
      prod.push(row); return row;
    },
    getProduct: async (pid) => prod.find(p => p.id === pid) ?? null,
    updateProduct: async (pid, patch) => {
      const p = prod.find(x => x.id === pid); if (p) Object.assign(p, patch);
    },
    createBoost: async (eid, plan, s, e) => {
      boost.push({
        id: 'b' + ++n, establishment_id: eid, plan: plan as BoostRow['plan'],
        starts_at: s.toISOString(), expires_at: e.toISOString(), status: 'active', created_at: nowIso
      });
    },
    getActiveBoost: async (eid, now) =>
      boost.find(b => b.establishment_id === eid && b.status === 'active'
        && new Date(b.expires_at).getTime() > now.getTime()) ?? null,
    cancelActiveBoost: async (eid) => {
      boost.filter(b => b.establishment_id === eid && b.status === 'active')
        .forEach(b => { b.status = 'cancelled'; });
    },
    listActiveBoosts: async (now) =>
      boost.filter(b => b.status === 'active' && new Date(b.expires_at).getTime() > now.getTime()),
    setUserRoleIfCustomer: async (uid) => { if (!roles[uid] || roles[uid] === 'customer') roles[uid] = 'merchant'; },
    getUserRole: async (uid) => roles[uid] ?? 'customer'
  };
  return { repo, now: () => new Date(nowIso), _est: est, _prod: prod, _boost: boost, _roles: roles };
}

describe('catalogService — establishment lifecycle', () => {
  let deps: ReturnType<typeof fakeCatalogDeps>;
  beforeEach(() => { deps = fakeCatalogDeps(); });

  it('creates an establishment in draft and promotes the owner to merchant', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Pizzaria do Mar' });
    expect(est.status).toBe('draft');
    expect(deps._roles['owner1']).toBe('merchant');
  });

  it('updateEstablishment enforces ownership', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.updateEstablishment('intruder', est.id, { name: 'Hack' }))
      .rejects.toMatchObject({ code: 'NOT_ESTABLISHMENT_OWNER' });
  });

  it('editing a rejected establishment clears the reason and returns it to draft', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await deps.repo.updateEstablishment(est.id, { status: 'rejected', rejected_reason: 'fotos' });
    await svc.updateEstablishment('owner1', est.id, { description: 'nova' });
    const after = await deps.repo.getEstablishmentById(est.id);
    expect(after!.status).toBe('draft');
    expect(after!.rejected_reason).toBeNull();
  });

  it('submit requires >=5 active products, >=3 photos, cnpj and pix', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.submitEstablishment('owner1', est.id))
      .rejects.toMatchObject({ code: 'ESTABLISHMENT_NOT_READY' });
    await svc.updateEstablishment('owner1', est.id, {
      cnpj: '12.345.678/0001-90', pixKey: 'loja@pix',
      photoUrls: ['https://x/a.jpg', 'https://x/b.jpg', 'https://x/c.jpg']
    });
    for (let i = 0; i < 5; i++) await svc.addProduct('owner1', est.id, { name: 'P' + i, priceCents: 1000 });
    await svc.submitEstablishment('owner1', est.id);
    const after = await deps.repo.getEstablishmentById(est.id);
    expect(after!.status).toBe('pending');
    expect(after!.submitted_at).not.toBeNull();
  });

  it('listMine returns only the caller establishments', async () => {
    const svc = makeCatalogService(deps);
    await svc.createEstablishment('owner1', { name: 'A' });
    await svc.createEstablishment('owner2', { name: 'B' });
    const mine = await svc.listMine('owner1');
    expect(mine.map(e => e.name)).toEqual(['A']);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/catalogService.test.ts`
Expected: FAIL — cannot find module `catalog.service.js`

- [ ] **Step 3: Write the service (lifecycle slice)**

Create `apps/api/src/modules/catalog/catalog.service.ts`:

```ts
import type {
  CatalogRepo, EstablishmentRow, ProductRow
} from './catalog.repository.js';
import { AppError } from '../../errors/AppError.js';
import { commissionBpsForVolume } from '../../lib/commission.js';
import { isOpenNow, isWithinWindow, type HoursJson } from '../../lib/catalogTime.js';
import type {
  CreateEstablishmentRequest, UpdateEstablishmentRequest,
  CreateProductRequest, UpdateProductRequest
} from '@levo/shared';

export interface CatalogDeps {
  repo: CatalogRepo;
  now: () => Date;
}

const BOOST_DAYS = 30;
const BOOST_RANK: Record<string, number> = { ouro: 3, prata: 2, bronze: 1 };

export function makeCatalogService(deps: CatalogDeps) {
  const { repo, now } = deps;

  async function ownedOrThrow(ownerUserId: string, id: string): Promise<EstablishmentRow> {
    const est = await repo.getEstablishmentById(id);
    if (!est) throw new AppError('ESTABLISHMENT_NOT_FOUND', 404, 'Establishment not found');
    if (est.owner_user_id !== ownerUserId) {
      throw new AppError('NOT_ESTABLISHMENT_OWNER', 403, 'Not the establishment owner');
    }
    return est;
  }

  return {
    async createEstablishment(ownerUserId: string, req: CreateEstablishmentRequest): Promise<EstablishmentRow> {
      const est = await repo.createEstablishment(ownerUserId, {
        name: req.name,
        cnpj: req.cnpj ?? null,
        pix_key: req.pixKey ?? null,
        description: req.description ?? null,
        category: req.category ?? null,
        photo_urls: req.photoUrls ?? []
      });
      await repo.setUserRoleIfCustomer(ownerUserId);
      return est;
    },

    async updateEstablishment(
      ownerUserId: string, id: string, req: UpdateEstablishmentRequest
    ): Promise<void> {
      const est = await ownedOrThrow(ownerUserId, id);
      const patch: Record<string, unknown> = {};
      if (req.name !== undefined) patch.name = req.name;
      if (req.cnpj !== undefined) patch.cnpj = req.cnpj;
      if (req.pixKey !== undefined) patch.pix_key = req.pixKey;
      if (req.description !== undefined) patch.description = req.description;
      if (req.category !== undefined) patch.category = req.category;
      if (req.photoUrls !== undefined) patch.photo_urls = req.photoUrls;
      if (est.status === 'rejected') {
        patch.status = 'draft';
        patch.rejected_reason = null;
      }
      await repo.updateEstablishment(id, patch);
    },

    async submitEstablishment(ownerUserId: string, id: string): Promise<void> {
      const est = await ownedOrThrow(ownerUserId, id);
      const activeProducts = await repo.countActiveProducts(id);
      const ready =
        activeProducts >= 5 &&
        est.photo_urls.length >= 3 &&
        !!est.cnpj && est.cnpj.trim() !== '' &&
        !!est.pix_key && est.pix_key.trim() !== '';
      if (!ready) {
        throw new AppError(
          'ESTABLISHMENT_NOT_READY', 422,
          'Need >=5 active products, 3 photos, CNPJ and PIX before submitting'
        );
      }
      await repo.updateEstablishment(id, {
        status: 'pending',
        submitted_at: now().toISOString()
      });
    },

    async listMine(ownerUserId: string): Promise<EstablishmentRow[]> {
      return repo.listEstablishmentsByOwner(ownerUserId);
    }
  };
}
```

> Note: `submitEstablishment`'s test depends on `addProduct` (Task 8). The test in Step 1 already calls `svc.addProduct`; that test case will fail until Task 8 adds the method. Run only the lifecycle-named cases in this task:

- [ ] **Step 4: Run the lifecycle tests**

Run: `cd apps/api && npx vitest run test/unit/catalogService.test.ts -t "establishment lifecycle"`
Expected: PASS for `creates an establishment...`, `updateEstablishment enforces ownership`, `editing a rejected...`, `listMine...`. The `submit requires...` case will FAIL here (depends on `addProduct`) — that is expected and is closed in Task 8.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/catalog/catalog.service.ts apps/api/test/unit/catalogService.test.ts
git commit -m "feat(#2): catalog.service establishment lifecycle (create/update/submit/listMine)"
```

---

## Task 8: `catalog.service.ts` — product CRUD

**Files:**
- Modify: `apps/api/src/modules/catalog/catalog.service.ts` (add product methods to the returned object)
- Modify: `apps/api/test/unit/catalogService.test.ts` (add a product describe block)

- [ ] **Step 1: Add the failing test**

Append to `apps/api/test/unit/catalogService.test.ts`:

```ts
describe('catalogService — products', () => {
  let deps: ReturnType<typeof fakeCatalogDeps>;
  beforeEach(() => { deps = fakeCatalogDeps(); });

  it('adds a product owned through its establishment', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    const p = await svc.addProduct('owner1', est.id, { name: 'Pizza', priceCents: 4500 });
    expect(p.establishment_id).toBe(est.id);
    expect(p.active).toBe(true);
  });

  it('rejects a product add from a non-owner', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.addProduct('intruder', est.id, { name: 'X', priceCents: 1 }))
      .rejects.toMatchObject({ code: 'NOT_ESTABLISHMENT_OWNER' });
  });

  it('rejects an availability window with only one bound set', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.addProduct('owner1', est.id, {
      name: 'Café', priceCents: 800, availableFrom: '06:00'
    })).rejects.toMatchObject({ code: 'VALIDATION' });
  });

  it('updates a product and can deactivate it', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    const p = await svc.addProduct('owner1', est.id, { name: 'Pizza', priceCents: 4500 });
    await svc.updateProduct('owner1', est.id, p.id, { priceCents: 5000 });
    await svc.removeProduct('owner1', est.id, p.id);
    const after = await deps.repo.getProduct(p.id);
    expect(after!.price_cents).toBe(5000);
    expect(after!.active).toBe(false);
  });

  it('rejects updating a product that does not belong to the establishment', async () => {
    const svc = makeCatalogService(deps);
    const a = await svc.createEstablishment('owner1', { name: 'A' });
    const b = await svc.createEstablishment('owner1', { name: 'B' });
    const p = await svc.addProduct('owner1', a.id, { name: 'Pizza', priceCents: 4500 });
    await expect(svc.updateProduct('owner1', b.id, p.id, { priceCents: 1 }))
      .rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/catalogService.test.ts -t "products"`
Expected: FAIL — `svc.addProduct is not a function`

- [ ] **Step 3: Add the product methods**

In `apps/api/src/modules/catalog/catalog.service.ts`, add a private helper above the `return {` block (next to `ownedOrThrow`):

```ts
  function availabilityPatch(
    from: string | undefined, to: string | undefined
  ): { available_from: string | null; available_to: string | null } {
    const hasFrom = from !== undefined;
    const hasTo = to !== undefined;
    if (hasFrom !== hasTo) {
      throw new AppError('VALIDATION', 400, 'availableFrom and availableTo must be set together');
    }
    return { available_from: from ?? null, available_to: to ?? null };
  }
```

Then add these methods inside the returned object (after `listMine`):

```ts
    async addProduct(
      ownerUserId: string, estId: string, req: CreateProductRequest
    ): Promise<ProductRow> {
      await ownedOrThrow(ownerUserId, estId);
      const av = availabilityPatch(req.availableFrom, req.availableTo);
      return repo.createProduct(estId, {
        name: req.name,
        price_cents: req.priceCents,
        description: req.description ?? null,
        category: req.category ?? null,
        photo_url: req.photoUrl ?? null,
        available_from: av.available_from,
        available_to: av.available_to
      });
    },

    async updateProduct(
      ownerUserId: string, estId: string, pid: string, req: UpdateProductRequest
    ): Promise<void> {
      await ownedOrThrow(ownerUserId, estId);
      const product = await repo.getProduct(pid);
      if (!product || product.establishment_id !== estId) {
        throw new AppError('PRODUCT_NOT_FOUND', 404, 'Product not found');
      }
      const patch: Record<string, unknown> = {};
      if (req.name !== undefined) patch.name = req.name;
      if (req.priceCents !== undefined) patch.price_cents = req.priceCents;
      if (req.description !== undefined) patch.description = req.description;
      if (req.category !== undefined) patch.category = req.category;
      if (req.photoUrl !== undefined) patch.photo_url = req.photoUrl;
      if (req.active !== undefined) patch.active = req.active;
      if (req.availableFrom !== undefined || req.availableTo !== undefined) {
        const av = availabilityPatch(req.availableFrom, req.availableTo);
        patch.available_from = av.available_from;
        patch.available_to = av.available_to;
      }
      await repo.updateProduct(pid, patch);
    },

    async removeProduct(ownerUserId: string, estId: string, pid: string): Promise<void> {
      await ownedOrThrow(ownerUserId, estId);
      const product = await repo.getProduct(pid);
      if (!product || product.establishment_id !== estId) {
        throw new AppError('PRODUCT_NOT_FOUND', 404, 'Product not found');
      }
      await repo.updateProduct(pid, { active: false });
    },
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd apps/api && npx vitest run test/unit/catalogService.test.ts -t "products"`
Expected: PASS (5 tests)
Run: `cd apps/api && npx vitest run test/unit/catalogService.test.ts -t "establishment lifecycle"`
Expected: PASS (5 tests — including `submit requires...`, now that `addProduct` exists)

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/catalog/catalog.service.ts apps/api/test/unit/catalogService.test.ts
git commit -m "feat(#2): catalog.service product CRUD (add/update/remove, availability rule)"
```

---

## Task 9: `catalog.service.ts` — operator approval + commission

**Files:**
- Modify: `apps/api/src/modules/catalog/catalog.service.ts`
- Modify: `apps/api/test/unit/catalogService.test.ts`

- [ ] **Step 1: Add the failing test**

Append to `apps/api/test/unit/catalogService.test.ts`:

```ts
describe('catalogService — operator + commission', () => {
  let deps: ReturnType<typeof fakeCatalogDeps>;
  beforeEach(() => { deps = fakeCatalogDeps(); });

  async function pendingEst(svc: ReturnType<typeof makeCatalogService>) {
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await svc.updateEstablishment('owner1', est.id, {
      cnpj: '1', pixKey: 'p', photoUrls: ['a', 'b', 'c'] as unknown as string[]
    });
    for (let i = 0; i < 5; i++) await svc.addProduct('owner1', est.id, { name: 'P' + i, priceCents: 1 });
    await svc.submitEstablishment('owner1', est.id);
    return est;
  }

  it('approve moves pending -> approved and stamps approved_at', async () => {
    const svc = makeCatalogService(deps);
    const est = await pendingEst(svc);
    await svc.approve(est.id);
    const after = await deps.repo.getEstablishmentById(est.id);
    expect(after!.status).toBe('approved');
    expect(after!.approved_at).not.toBeNull();
  });

  it('approve on a non-pending establishment throws INVALID_STATE', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.approve(est.id)).rejects.toMatchObject({ code: 'INVALID_STATE' });
  });

  it('reject moves pending -> rejected with a reason', async () => {
    const svc = makeCatalogService(deps);
    const est = await pendingEst(svc);
    await svc.reject(est.id, 'fotos ilegíveis');
    const after = await deps.repo.getEstablishmentById(est.id);
    expect(after!.status).toBe('rejected');
    expect(after!.rejected_reason).toBe('fotos ilegíveis');
  });

  it('listPending returns establishments awaiting review', async () => {
    const svc = makeCatalogService(deps);
    await pendingEst(svc);
    const pending = await svc.listPending('pending');
    expect(pending.length).toBe(1);
  });

  it('recomputeCommission persists the tier from monthly volume', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await svc.recomputeCommission(est.id, 2_000_000); // > R$15k -> 7%
    const after = await deps.repo.getEstablishmentById(est.id);
    expect(after!.commission_bps).toBe(700);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/catalogService.test.ts -t "operator + commission"`
Expected: FAIL — `svc.approve is not a function`

- [ ] **Step 3: Add the methods**

Add inside the returned object of `makeCatalogService` (after `removeProduct`):

```ts
    async listPending(status = 'pending'): Promise<EstablishmentRow[]> {
      return repo.listEstablishmentsByStatus(status);
    },

    async approve(id: string): Promise<void> {
      const est = await repo.getEstablishmentById(id);
      if (!est) throw new AppError('ESTABLISHMENT_NOT_FOUND', 404, 'Establishment not found');
      if (est.status !== 'pending') {
        throw new AppError('INVALID_STATE', 409, 'Only pending establishments can be approved');
      }
      await repo.updateEstablishment(id, { status: 'approved', approved_at: now().toISOString() });
    },

    async reject(id: string, reason: string): Promise<void> {
      const est = await repo.getEstablishmentById(id);
      if (!est) throw new AppError('ESTABLISHMENT_NOT_FOUND', 404, 'Establishment not found');
      if (est.status !== 'pending') {
        throw new AppError('INVALID_STATE', 409, 'Only pending establishments can be rejected');
      }
      await repo.updateEstablishment(id, { status: 'rejected', rejected_reason: reason });
    },

    // cap. 6.3 — volume input comes from #3 Pedidos / #4 Pagamentos later;
    // here it is a parameter so the tier logic is testable now.
    async recomputeCommission(id: string, monthlyVolumeCents: number): Promise<void> {
      const est = await repo.getEstablishmentById(id);
      if (!est) throw new AppError('ESTABLISHMENT_NOT_FOUND', 404, 'Establishment not found');
      await repo.updateEstablishment(id, { commission_bps: commissionBpsForVolume(monthlyVolumeCents) });
    },
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd apps/api && npx vitest run test/unit/catalogService.test.ts -t "operator + commission"`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/catalog/catalog.service.ts apps/api/test/unit/catalogService.test.ts
git commit -m "feat(#2): catalog.service operator approve/reject + recomputeCommission"
```

---

## Task 10: `catalog.service.ts` — boost / pause / hours

**Files:**
- Modify: `apps/api/src/modules/catalog/catalog.service.ts`
- Modify: `apps/api/test/unit/catalogService.test.ts`

- [ ] **Step 1: Add the failing test**

Append to `apps/api/test/unit/catalogService.test.ts`:

```ts
describe('catalogService — boost/pause/hours', () => {
  let deps: ReturnType<typeof fakeCatalogDeps>;
  beforeEach(() => { deps = fakeCatalogDeps(); });

  it('requestBoost creates an active boost (no charge in #2)', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await svc.requestBoost('owner1', est.id, 'ouro');
    const b = await deps.repo.getActiveBoost(est.id, deps.now());
    expect(b!.plan).toBe('ouro');
    expect(b!.status).toBe('active');
  });

  it('requestBoost rejects an unknown plan', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.requestBoost('owner1', est.id, 'diamante'))
      .rejects.toMatchObject({ code: 'BOOST_PLAN_INVALID' });
  });

  it('cancelBoost deactivates the active boost', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await svc.requestBoost('owner1', est.id, 'bronze');
    await svc.cancelBoost('owner1', est.id);
    expect(await deps.repo.getActiveBoost(est.id, deps.now())).toBeNull();
  });

  it('pause sets paused_until in the future by the chosen minutes', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await svc.pause('owner1', est.id, 30);
    const after = await deps.repo.getEstablishmentById(est.id);
    const expected = new Date(deps.now().getTime() + 30 * 60 * 1000).toISOString();
    expect(after!.paused_until).toBe(expected);
  });

  it('setHours stores the weekly schedule', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await svc.setHours('owner1', est.id, { '7': [{ open: '09:00', close: '13:00' }] });
    const after = await deps.repo.getEstablishmentById(est.id);
    expect(after!.hours_json['7'][0].close).toBe('13:00');
  });

  it('all of boost/pause/hours enforce ownership', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('owner1', { name: 'Loja' });
    await expect(svc.pause('intruder', est.id, 15))
      .rejects.toMatchObject({ code: 'NOT_ESTABLISHMENT_OWNER' });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/catalogService.test.ts -t "boost/pause/hours"`
Expected: FAIL — `svc.requestBoost is not a function`

- [ ] **Step 3: Add the methods**

Add inside the returned object of `makeCatalogService` (after `recomputeCommission`):

```ts
    async requestBoost(ownerUserId: string, id: string, plan: string): Promise<void> {
      await ownedOrThrow(ownerUserId, id);
      if (!(plan in BOOST_RANK)) {
        throw new AppError('BOOST_PLAN_INVALID', 400, 'Unknown boost plan');
      }
      const startsAt = now();
      const expiresAt = new Date(startsAt.getTime() + BOOST_DAYS * 24 * 60 * 60 * 1000);
      // TODO(#4): charge the monthly boost price (Bronze R$79 / Prata R$129 / Ouro R$199) via Payments.
      await repo.createBoost(id, plan, startsAt, expiresAt);
    },

    async cancelBoost(ownerUserId: string, id: string): Promise<void> {
      await ownedOrThrow(ownerUserId, id);
      await repo.cancelActiveBoost(id);
    },

    async pause(ownerUserId: string, id: string, minutes: number): Promise<void> {
      await ownedOrThrow(ownerUserId, id);
      const until = new Date(now().getTime() + minutes * 60 * 1000);
      await repo.updateEstablishment(id, { paused_until: until.toISOString() });
    },

    async setHours(ownerUserId: string, id: string, hours: HoursJson): Promise<void> {
      await ownedOrThrow(ownerUserId, id);
      await repo.updateEstablishment(id, { hours_json: hours });
    },
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd apps/api && npx vitest run test/unit/catalogService.test.ts -t "boost/pause/hours"`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/catalog/catalog.service.ts apps/api/test/unit/catalogService.test.ts
git commit -m "feat(#2): catalog.service boost/pause/hours (boost charge deferred to #4)"
```

---

## Task 11: `catalog.service.ts` — public catalog (list/detail/product, ranking)

**Files:**
- Modify: `apps/api/src/modules/catalog/catalog.service.ts`
- Modify: `apps/api/test/unit/catalogService.test.ts`

- [ ] **Step 1: Add the failing test**

Append to `apps/api/test/unit/catalogService.test.ts`:

```ts
describe('catalogService — public catalog', () => {
  let deps: ReturnType<typeof fakeCatalogDeps>;
  beforeEach(() => { deps = fakeCatalogDeps('2026-05-17T10:00:00Z'); }); // Sunday 10:00 UTC

  async function approved(svc: ReturnType<typeof makeCatalogService>, name: string, category: string) {
    const est = await svc.createEstablishment('o_' + name, { name, category });
    await svc.updateEstablishment('o_' + name, est.id, {
      cnpj: '1', pixKey: 'p', photoUrls: ['a', 'b', 'c'] as unknown as string[]
    });
    await svc.setHours('o_' + name, est.id, { '7': [{ open: '09:00', close: '13:00' }] });
    for (let i = 0; i < 5; i++) await svc.addProduct('o_' + name, est.id, { name: 'P' + i, priceCents: 1 });
    await svc.submitEstablishment('o_' + name, est.id);
    await svc.approve(est.id);
    return est;
  }

  it('lists only approved establishments and ranks active boost first (ouro>prata>bronze)', async () => {
    const svc = makeCatalogService(deps);
    const plain = await approved(svc, 'Aaa', 'comida');
    const bronze = await approved(svc, 'Bbb', 'comida');
    const ouro = await approved(svc, 'Ccc', 'comida');
    await svc.requestBoost('o_Bbb', bronze.id, 'bronze');
    await svc.requestBoost('o_Ccc', ouro.id, 'ouro');
    const draft = await svc.createEstablishment('o_draft', { name: 'Ddd', category: 'comida' });
    void draft;
    const list = await svc.listCatalog({});
    expect(list.map(e => e.name)).toEqual(['Ccc', 'Bbb', 'Aaa']); // boosted first by rank, then name
    expect(list.find(e => e.name === 'Ccc')!.boostPlan).toBe('ouro');
  });

  it('filters by category and openNow', async () => {
    const svc = makeCatalogService(deps);
    await approved(svc, 'Aaa', 'comida');
    await approved(svc, 'Bbb', 'farmacia');
    const onlyComida = await svc.listCatalog({ category: 'comida' });
    expect(onlyComida.map(e => e.name)).toEqual(['Aaa']);
    const openNow = await svc.listCatalog({ openNow: true });
    expect(openNow.length).toBe(2); // both open Sunday 10:00 within 09–13
  });

  it('getCatalogEstablishment returns detail + active menu with availableNow flags', async () => {
    const svc = makeCatalogService(deps);
    const est = await approved(svc, 'Aaa', 'comida');
    await svc.addProduct('o_Aaa', est.id, { name: 'Café', priceCents: 800, availableFrom: '06:00', availableTo: '11:00' });
    await svc.addProduct('o_Aaa', est.id, { name: 'Jantar', priceCents: 2000, availableFrom: '18:00', availableTo: '23:00' });
    const detail = await svc.getCatalogEstablishment(est.id);
    expect(detail.establishment.open).toBe(true);
    const cafe = detail.products.find(p => p.name === 'Café')!;
    const jantar = detail.products.find(p => p.name === 'Jantar')!;
    expect(cafe.availableNow).toBe(true);   // 10:00 within 06–11
    expect(jantar.availableNow).toBe(false); // 10:00 not within 18–23
  });

  it('getCatalogEstablishment 404s when not approved', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('o1', { name: 'Draft' });
    await expect(svc.getCatalogEstablishment(est.id))
      .rejects.toMatchObject({ code: 'ESTABLISHMENT_NOT_FOUND' });
  });

  it('getCatalogProduct 404s when its establishment is not approved', async () => {
    const svc = makeCatalogService(deps);
    const est = await svc.createEstablishment('o1', { name: 'Draft' });
    const p = await svc.addProduct('o1', est.id, { name: 'X', priceCents: 1 });
    await expect(svc.getCatalogProduct(p.id))
      .rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/catalogService.test.ts -t "public catalog"`
Expected: FAIL — `svc.listCatalog is not a function`

- [ ] **Step 3: Add the public-catalog methods + view types**

In `apps/api/src/modules/catalog/catalog.service.ts`, add these exported view types just below the `BOOST_RANK` constant:

```ts
export interface CatalogListItem {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  photoUrls: string[];
  open: boolean;
  boostPlan: 'bronze' | 'prata' | 'ouro' | null;
}

export interface CatalogProductView {
  id: string;
  name: string;
  priceCents: number;
  description: string | null;
  category: string | null;
  photoUrl: string | null;
  availableNow: boolean;
}

export interface CatalogEstablishmentDetail {
  establishment: CatalogListItem & { commissionBps: number };
  products: CatalogProductView[];
}
```

Add inside the returned object of `makeCatalogService` (after `setHours`):

```ts
    async listCatalog(
      filter: { category?: string; openNow?: boolean }
    ): Promise<CatalogListItem[]> {
      const clock = now();
      const ests = await repo.listApprovedEstablishments();
      const boosts = await repo.listActiveBoosts(clock);
      const boostByEst = new Map<string, string>();
      for (const b of boosts) {
        const existing = boostByEst.get(b.establishment_id);
        if (!existing || BOOST_RANK[b.plan] > BOOST_RANK[existing]) {
          boostByEst.set(b.establishment_id, b.plan);
        }
      }
      let items = ests.map((e) => ({
        id: e.id,
        name: e.name,
        category: e.category,
        description: e.description,
        photoUrls: e.photo_urls,
        open: isOpenNow(e.hours_json as HoursJson, e.paused_until, clock),
        boostPlan: (boostByEst.get(e.id) ?? null) as CatalogListItem['boostPlan']
      }));
      if (filter.category) items = items.filter((e) => e.category === filter.category);
      if (filter.openNow) items = items.filter((e) => e.open);
      items.sort((a, b) => {
        const ra = a.boostPlan ? BOOST_RANK[a.boostPlan] : 0;
        const rb = b.boostPlan ? BOOST_RANK[b.boostPlan] : 0;
        if (ra !== rb) return rb - ra;
        return a.name.localeCompare(b.name);
      });
      return items;
    },

    async getCatalogEstablishment(id: string): Promise<CatalogEstablishmentDetail> {
      const clock = now();
      const e = await repo.getEstablishmentById(id);
      if (!e || e.status !== 'approved') {
        throw new AppError('ESTABLISHMENT_NOT_FOUND', 404, 'Establishment not found');
      }
      const boost = await repo.getActiveBoost(id, clock);
      const products = await repo.listActiveProducts(id);
      return {
        establishment: {
          id: e.id,
          name: e.name,
          category: e.category,
          description: e.description,
          photoUrls: e.photo_urls,
          open: isOpenNow(e.hours_json as HoursJson, e.paused_until, clock),
          boostPlan: (boost?.plan ?? null) as CatalogListItem['boostPlan'],
          commissionBps: e.commission_bps
        },
        products: products.map((p) => ({
          id: p.id,
          name: p.name,
          priceCents: p.price_cents,
          description: p.description,
          category: p.category,
          photoUrl: p.photo_url,
          availableNow: isWithinWindow(p.available_from, p.available_to, clock)
        }))
      };
    },

    async getCatalogProduct(pid: string): Promise<CatalogProductView> {
      const clock = now();
      const p = await repo.getProduct(pid);
      if (!p || !p.active) throw new AppError('PRODUCT_NOT_FOUND', 404, 'Product not found');
      const e = await repo.getEstablishmentById(p.establishment_id);
      if (!e || e.status !== 'approved') {
        throw new AppError('PRODUCT_NOT_FOUND', 404, 'Product not found');
      }
      return {
        id: p.id,
        name: p.name,
        priceCents: p.price_cents,
        description: p.description,
        category: p.category,
        photoUrl: p.photo_url,
        availableNow: isWithinWindow(p.available_from, p.available_to, clock)
      };
    }
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd apps/api && npx vitest run test/unit/catalogService.test.ts`
Expected: PASS (entire file — all describe blocks green)
Run: `cd apps/api && npx tsc -p tsconfig.json --noEmit`
Expected: exit 0

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/catalog/catalog.service.ts apps/api/test/unit/catalogService.test.ts
git commit -m "feat(#2): catalog.service public catalog list/detail/product + boost ranking"
```

---

## Task 12: `catalog.routes.ts` + register in `app.ts`

**Files:**
- Create: `apps/api/src/modules/catalog/catalog.routes.ts`
- Modify: `apps/api/src/http/app.ts`
- Test: `apps/api/test/integration/catalogRoutes.test.ts` (runs now — injected fake service)

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/integration/catalogRoutes.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { catalogRouter } from '../../src/modules/catalog/catalog.routes.js';
import { errorMiddleware } from '../../src/http/middleware/error.js';
import { AppError } from '../../src/errors/AppError.js';

function makeApp(over: Partial<Record<string, unknown>> = {}) {
  const svc = {
    createEstablishment: async () => ({ id: 'e1', name: 'Loja' }),
    listMine: async () => [{ id: 'e1' }],
    submitEstablishment: async () => { throw new AppError('ESTABLISHMENT_NOT_READY', 422, 'not ready'); },
    listCatalog: async () => [{ id: 'e1', name: 'Loja', boostPlan: null }],
    getCatalogEstablishment: async () => ({ establishment: { id: 'e1' }, products: [] }),
    getCatalogProduct: async () => ({ id: 'p1', name: 'Pizza' }),
    listPending: async () => [{ id: 'e1' }],
    approve: async () => {},
    ...over
  } as never;
  const app = express();
  app.use(express.json());
  app.use('/catalog-api', catalogRouter({
    service: svc,
    accessSecret: 'x'.repeat(20),
    lookupRole: async () => 'operator',
    authedUserId: 'owner1'
  }));
  app.use(errorMiddleware);
  return app;
}

describe('catalog routes', () => {
  it('public catalog list needs no token', async () => {
    const res = await request(makeApp()).get('/catalog-api/catalog/establishments');
    expect(res.status).toBe(200);
    expect(res.body[0].name).toBe('Loja');
  });

  it('public product detail needs no token', async () => {
    const res = await request(makeApp()).get('/catalog-api/catalog/products/p1');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Pizza');
  });

  it('creating an establishment validates the body', async () => {
    const res = await request(makeApp()).post('/catalog-api/establishments').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });

  it('creating an establishment with a valid body returns 201', async () => {
    const res = await request(makeApp())
      .post('/catalog-api/establishments').send({ name: 'Loja' });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe('e1');
  });

  it('submit surfaces ESTABLISHMENT_NOT_READY as 422', async () => {
    const res = await request(makeApp())
      .post('/catalog-api/establishments/e1/submit').send({});
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('ESTABLISHMENT_NOT_READY');
  });

  it('operator approve passes through the operator gate', async () => {
    const res = await request(makeApp())
      .post('/catalog-api/establishments/e1/approve').send({});
    expect(res.status).toBe(200);
  });

  it('operator approve is blocked for non-operators', async () => {
    const res = await request(makeApp({ }))
      .post('/catalog-api/establishments/e1/approve')
      .set('x-test-role', 'merchant').send({});
    // lookupRole is fixed to 'operator' in makeApp; assert the wired gate exists by
    // re-mounting with a merchant lookup:
    const app2 = express();
    app2.use(express.json());
    app2.use('/c', catalogRouter({
      service: { approve: async () => {} } as never,
      accessSecret: 'x'.repeat(20),
      lookupRole: async () => 'merchant',
      authedUserId: 'u1'
    }));
    app2.use(errorMiddleware);
    const blocked = await request(app2).post('/c/establishments/e1/approve').send({});
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('FORBIDDEN_ROLE');
    void res;
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/integration/catalogRoutes.test.ts`
Expected: FAIL — cannot find module `catalog.routes.js`

- [ ] **Step 3: Write the router**

Create `apps/api/src/modules/catalog/catalog.routes.ts`:

```ts
import { Router, type RequestHandler } from 'express';
import {
  CreateEstablishmentRequest, UpdateEstablishmentRequest, CreateProductRequest,
  UpdateProductRequest, SetHoursRequest, PauseRequest, BoostRequest, RejectRequest
} from '@levo/shared';
import { AppError } from '../../errors/AppError.js';
import { makeCatalogService } from './catalog.service.js';
import { catalogRepo } from './catalog.repository.js';
import { requireAuth, requireRole } from '../../http/middleware/auth.js';
import { env } from '../../config/env.js';

const validate = (
  schema: { safeParse: (v: unknown) => { success: boolean; data?: unknown; error?: unknown } }
): RequestHandler => (req, _res, next) => {
  const r = schema.safeParse(req.body);
  if (!r.success) return next(new AppError('VALIDATION', 400, 'Invalid request body', r.error));
  req.body = r.data;
  next();
};

const uid = (req: unknown): string => (req as { userId: string }).userId;

export interface CatalogRouterOpts {
  service: ReturnType<typeof makeCatalogService>;
  accessSecret: string;
  lookupRole: (userId: string) => Promise<string | null>;
  /** Test-only: when set, replaces requireAuth so a fake userId is injected. */
  authedUserId?: string;
}

export function catalogRouter(opts?: Partial<CatalogRouterOpts>): Router {
  const service = opts?.service ?? makeCatalogService({ repo: catalogRepo, now: () => new Date() });
  const accessSecret = opts?.accessSecret ?? env.JWT_ACCESS_SECRET;
  const lookupRole = opts?.lookupRole ?? ((id: string) => catalogRepo.getUserRole(id));
  const auth: RequestHandler = opts?.authedUserId
    ? (req, _res, next) => { (req as unknown as { userId: string }).userId = opts.authedUserId!; next(); }
    : requireAuth(accessSecret);
  const operator = requireRole('operator', lookupRole);

  const r = Router();

  // ---- Public catalog (no auth) ----
  r.get('/catalog/establishments', async (req, res, next) => {
    try {
      res.json(await service.listCatalog({
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        openNow: req.query.openNow === 'true'
      }));
    } catch (e) { next(e); }
  });
  r.get('/catalog/establishments/:id', async (req, res, next) => {
    try { res.json(await service.getCatalogEstablishment(req.params.id)); }
    catch (e) { next(e); }
  });
  r.get('/catalog/products/:pid', async (req, res, next) => {
    try { res.json(await service.getCatalogProduct(req.params.pid)); }
    catch (e) { next(e); }
  });

  // ---- Merchant (auth + ownership in service) ----
  r.post('/establishments', auth, validate(CreateEstablishmentRequest), async (req, res, next) => {
    try { res.status(201).json(await service.createEstablishment(uid(req), req.body)); }
    catch (e) { next(e); }
  });
  r.get('/establishments/mine', auth, async (req, res, next) => {
    try { res.json(await service.listMine(uid(req))); }
    catch (e) { next(e); }
  });
  r.patch('/establishments/:id', auth, validate(UpdateEstablishmentRequest), async (req, res, next) => {
    try { await service.updateEstablishment(uid(req), req.params.id, req.body); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/establishments/:id/submit', auth, async (req, res, next) => {
    try { await service.submitEstablishment(uid(req), req.params.id); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/establishments/:id/pause', auth, validate(PauseRequest), async (req, res, next) => {
    try { await service.pause(uid(req), req.params.id, req.body.minutes); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.put('/establishments/:id/hours', auth, validate(SetHoursRequest), async (req, res, next) => {
    try { await service.setHours(uid(req), req.params.id, req.body.hours); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/establishments/:id/boost', auth, validate(BoostRequest), async (req, res, next) => {
    try { await service.requestBoost(uid(req), req.params.id, req.body.plan); res.status(201).json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.delete('/establishments/:id/boost', auth, async (req, res, next) => {
    try { await service.cancelBoost(uid(req), req.params.id); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/establishments/:id/products', auth, validate(CreateProductRequest), async (req, res, next) => {
    try { res.status(201).json(await service.addProduct(uid(req), req.params.id, req.body)); }
    catch (e) { next(e); }
  });
  r.patch('/establishments/:id/products/:pid', auth, validate(UpdateProductRequest), async (req, res, next) => {
    try { await service.updateProduct(uid(req), req.params.id, req.params.pid, req.body); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.delete('/establishments/:id/products/:pid', auth, async (req, res, next) => {
    try { await service.removeProduct(uid(req), req.params.id, req.params.pid); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });

  // ---- Operator (auth + role) ----
  r.get('/operator/establishments', auth, operator, async (req, res, next) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status : 'pending';
      res.json(await service.listPending(status));
    } catch (e) { next(e); }
  });
  r.post('/establishments/:id/approve', auth, operator, async (req, res, next) => {
    try { await service.approve(req.params.id); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/establishments/:id/reject', auth, operator, validate(RejectRequest), async (req, res, next) => {
    try { await service.reject(req.params.id, req.body.reason); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });

  return r;
}
```

- [ ] **Step 4: Register the router in `app.ts`**

Modify `apps/api/src/http/app.ts`:

Add the import after the `authRouter` import:

```ts
import { catalogRouter } from '../modules/catalog/catalog.routes.js';
```

Add the mount line directly after `app.use('/auth', authRouter());`:

```ts
  app.use('/catalog-api', catalogRouter());
```

(Also update the CORS `Access-Control-Allow-Methods` line to include the new verbs:)

```ts
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `cd apps/api && npx vitest run test/integration/catalogRoutes.test.ts`
Expected: PASS (7 tests)
Run: `cd apps/api && npx tsc -p tsconfig.json --noEmit`
Expected: exit 0

- [ ] **Step 6: Commit**

```bash
git add apps/api/src/modules/catalog/catalog.routes.ts apps/api/src/http/app.ts apps/api/test/integration/catalogRoutes.test.ts
git commit -m "feat(#2): catalog.routes + app.ts registration (injectable service, fake-tested)"
```

---

## Task 13: Deferred live integration suite

**Files:**
- Create: `apps/api/test/integration/catalog.test.ts`

> This suite exercises the real `catalogRepo` against hosted Supabase. Like `auth.test.ts` it `process.exit`s on a placeholder `.env` (via `db/supabase.ts`/`env.ts`) — it is **deferred** and run in batch once the user applies `0003` and supplies creds. It must still compile.

- [ ] **Step 1: Write the deferred suite**

Create `apps/api/test/integration/catalog.test.ts`:

```ts
import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/http/app.js';
import { db } from '../../src/db/supabase.js';

const app = createApp();
const ownerEmail = `cat_${crypto.randomUUID()}@levo.test`;
let createdEstId: string | null = null;

afterAll(async () => {
  if (createdEstId) await db.from('establishments').delete().eq('id', createdEstId);
  await db.from('users').delete().eq('email', ownerEmail);
});

describe('catalog flow (e2e against hosted Supabase) — deferred', () => {
  it('register owner -> create establishment -> add 5 products -> submit -> operator approve -> public catalog', async () => {
    const reg = await request(app).post('/auth/register')
      .send({ email: ownerEmail, password: 'password1', fullName: 'Owner' });
    expect(reg.status).toBe(201);

    const { data: user } = await db.from('users').select('id').eq('email', ownerEmail).single();
    const { data: codeRow } = await db.from('email_verification_codes')
      .select('code').eq('user_id', user!.id).single();
    await request(app).post('/auth/verify-email').send({ email: ownerEmail, code: codeRow!.code });
    const login = await request(app).post('/auth/login')
      .send({ email: ownerEmail, password: 'password1' });
    const token = login.body.accessToken as string;

    const create = await request(app).post('/catalog-api/establishments')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'E2E Loja', cnpj: '12.345.678/0001-90', pixKey: 'e2e@pix' });
    expect(create.status).toBe(201);
    createdEstId = create.body.id;

    await request(app).patch(`/catalog-api/establishments/${createdEstId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ photoUrls: ['https://x/a.jpg', 'https://x/b.jpg', 'https://x/c.jpg'] });

    for (let i = 0; i < 5; i++) {
      await request(app).post(`/catalog-api/establishments/${createdEstId}/products`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: `Prod ${i}`, priceCents: 1500 + i });
    }

    const submit = await request(app).post(`/catalog-api/establishments/${createdEstId}/submit`)
      .set('Authorization', `Bearer ${token}`).send({});
    expect(submit.status).toBe(200);

    await db.from('users').update({ role: 'operator' }).eq('id', user!.id);
    const approve = await request(app).post(`/catalog-api/establishments/${createdEstId}/approve`)
      .set('Authorization', `Bearer ${token}`).send({});
    expect(approve.status).toBe(200);

    const list = await request(app).get('/catalog-api/catalog/establishments');
    expect(list.status).toBe(200);
    expect(list.body.some((e: { id: string }) => e.id === createdEstId)).toBe(true);
  });
});
```

- [ ] **Step 2: Verify it compiles (does not run live)**

Run: `cd apps/api && npx tsc -p tsconfig.json --noEmit`
Expected: exit 0
Run: `cd apps/api && npx vitest run test/integration/catalog.test.ts`
Expected: the process exits via `env.ts` placeholder guard (same deferred behavior as `auth.test.ts`) — **not** a code failure. Note this in the task report as deferred-verification.

- [ ] **Step 3: Commit**

```bash
git add apps/api/test/integration/catalog.test.ts
git commit -m "test(#2): deferred live catalog e2e suite (env-exit by design)"
```

---

## Task 14: Frontend `catalog-api.js`

**Files:**
- Create: `apps/web/src/lib/catalog-api.js`
- Test: `apps/web/src/lib/catalog-api.test.js`

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/lib/catalog-api.test.js`:

```js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as api from './api.js';
import * as store from './auth-store.js';
import { listCatalog, getEstablishment, createEstablishment, addProduct } from './catalog-api.js';

describe('catalog-api', () => {
  beforeEach(() => { vi.restoreAllMocks(); });

  it('listCatalog builds the query string and calls apiGet without auth', async () => {
    const spy = vi.spyOn(api, 'apiGet').mockResolvedValue([{ id: 'e1' }]);
    const res = await listCatalog({ category: 'comida', openNow: true });
    expect(spy).toHaveBeenCalledWith('/catalog-api/catalog/establishments?category=comida&openNow=true');
    expect(res[0].id).toBe('e1');
  });

  it('getEstablishment hits the detail endpoint', async () => {
    const spy = vi.spyOn(api, 'apiGet').mockResolvedValue({ establishment: { id: 'e1' }, products: [] });
    await getEstablishment('e1');
    expect(spy).toHaveBeenCalledWith('/catalog-api/catalog/establishments/e1');
  });

  it('createEstablishment posts through withAuthRetry with the access token', async () => {
    vi.spyOn(store, 'getAccess').mockReturnValue('AT');
    const spy = vi.spyOn(api, 'apiPost').mockResolvedValue({ id: 'e1' });
    const res = await createEstablishment({ name: 'Loja' });
    expect(spy).toHaveBeenCalledWith('/catalog-api/establishments', { name: 'Loja' }, { accessToken: 'AT' });
    expect(res.id).toBe('e1');
  });

  it('addProduct posts to the nested products path', async () => {
    vi.spyOn(store, 'getAccess').mockReturnValue('AT');
    const spy = vi.spyOn(api, 'apiPost').mockResolvedValue({ id: 'p1' });
    await addProduct('e1', { name: 'Pizza', priceCents: 4500 });
    expect(spy).toHaveBeenCalledWith('/catalog-api/establishments/e1/products', { name: 'Pizza', priceCents: 4500 }, { accessToken: 'AT' });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/web && npx vitest run src/lib/catalog-api.test.js`
Expected: FAIL — cannot resolve `./catalog-api.js`

- [ ] **Step 3: Write the client**

Create `apps/web/src/lib/catalog-api.js`:

```js
import { apiGet, apiPost } from './api.js';
import { withAuthRetry } from './auth-store.js';

// ---- Public catalog (no auth) ----
export function listCatalog({ category, openNow } = {}) {
  const qs = new URLSearchParams();
  if (category) qs.set('category', category);
  if (openNow) qs.set('openNow', 'true');
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiGet(`/catalog-api/catalog/establishments${suffix}`);
}
export function getEstablishment(id) {
  return apiGet(`/catalog-api/catalog/establishments/${id}`);
}
export function getProduct(pid) {
  return apiGet(`/catalog-api/catalog/products/${pid}`);
}

// ---- Merchant (authenticated, refresh-on-401) ----
export function createEstablishment(body) {
  return withAuthRetry((at) => apiPost('/catalog-api/establishments', body, { accessToken: at }));
}
export function listMine() {
  return withAuthRetry((at) => apiGet('/catalog-api/establishments/mine', { accessToken: at }));
}
export function submitEstablishment(id) {
  return withAuthRetry((at) => apiPost(`/catalog-api/establishments/${id}/submit`, {}, { accessToken: at }));
}
export function addProduct(estId, body) {
  return withAuthRetry((at) => apiPost(`/catalog-api/establishments/${estId}/products`, body, { accessToken: at }));
}
export function setHours(estId, hours) {
  return withAuthRetry((at) => apiPost(`/catalog-api/establishments/${estId}/hours-put`, { hours }, { accessToken: at }));
}
export function pauseEstablishment(estId, minutes) {
  return withAuthRetry((at) => apiPost(`/catalog-api/establishments/${estId}/pause`, { minutes }, { accessToken: at }));
}
export function requestBoost(estId, plan) {
  return withAuthRetry((at) => apiPost(`/catalog-api/establishments/${estId}/boost`, { plan }, { accessToken: at }));
}
```

> Note: `api.js` only exposes `apiGet`/`apiPost` (no PUT/PATCH/DELETE). `setHours` therefore posts to `/hours-put`. Add the matching alias route in Step 4 so the contract holds without expanding the generic client.

- [ ] **Step 4: Add the POST alias for hours in the router**

In `apps/api/src/modules/catalog/catalog.routes.ts`, directly below the existing `r.put('/establishments/:id/hours', ...)` handler, add an identical-bodied POST alias so the URL-only frontend client can reach it:

```ts
  r.post('/establishments/:id/hours-put', auth, validate(SetHoursRequest), async (req, res, next) => {
    try { await service.setHours(uid(req), req.params.id, req.body.hours); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `cd apps/web && npx vitest run src/lib/catalog-api.test.js`
Expected: PASS (4 tests)
Run: `cd apps/api && npx vitest run test/integration/catalogRoutes.test.ts`
Expected: PASS (still 7 — alias route addition is non-breaking)

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/lib/catalog-api.js apps/web/src/lib/catalog-api.test.js apps/api/src/modules/catalog/catalog.routes.ts
git commit -m "feat(#2): frontend catalog-api client + hours POST alias route"
```

---

## Task 15: Wire Partner (merchant panel) screens

**Files:**
- Modify: `apps/web/src/screens/PartnerExtras2.jsx` (`ScreenPartnerOnboarding`, `ScreenPartnerMenu`, `ScreenPartnerNewProduct`)
- Modify: `apps/web/src/screens/PartnerPlus.jsx` (`ScreenPartnerProduct`, `ScreenPartnerSettings`)
- Test: `apps/web/src/screens/partner-wiring.test.jsx`

The screens keep their existing layout/PT copy and `onContinue`/`onBack` props. Wiring follows the exact pattern already used in `AuthExtras.jsx` (local `busy`/`error` state + an async handler calling the API client; on success call `onContinue()`; on failure show `e.message`). A fetch failure must never crash the screen.

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/screens/partner-wiring.test.jsx`:

```jsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import * as catalog from '../lib/catalog-api.js';
import { ScreenPartnerOnboarding } from './PartnerExtras2.jsx';

describe('ScreenPartnerOnboarding wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); });

  it('creates + submits the establishment then calls onContinue', async () => {
    vi.spyOn(catalog, 'createEstablishment').mockResolvedValue({ id: 'e1' });
    vi.spyOn(catalog, 'submitEstablishment').mockResolvedValue({ status: 'ok' });
    const onContinue = vi.fn();
    render(<ScreenPartnerOnboarding onContinue={onContinue} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('partner-onboarding-submit'));
    await waitFor(() => expect(onContinue).toHaveBeenCalled());
    expect(catalog.createEstablishment).toHaveBeenCalled();
  });

  it('shows the API error message when submit is not ready', async () => {
    vi.spyOn(catalog, 'createEstablishment').mockResolvedValue({ id: 'e1' });
    vi.spyOn(catalog, 'submitEstablishment').mockRejectedValue(
      Object.assign(new Error('Need >=5 active products'), { code: 'ESTABLISHMENT_NOT_READY' })
    );
    render(<ScreenPartnerOnboarding onContinue={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('partner-onboarding-submit'));
    await waitFor(() =>
      expect(screen.getByTestId('partner-onboarding-error').textContent).toContain('Need >=5'));
  });
});
```

This needs `@testing-library/react`. Add it (devDependency) and ensure the web vitest env is `jsdom`.

- [ ] **Step 2: Install test deps + jsdom env, run to verify it fails**

Run: `cd apps/web && npm i -D @testing-library/react@^16 @testing-library/dom@^10 jsdom@^25`
Modify `apps/web/vitest.config.js` so `test.environment` is `'jsdom'` (set/replace the `environment` field; keep the rest).
Run: `cd apps/web && npx vitest run src/screens/partner-wiring.test.jsx`
Expected: FAIL — `ScreenPartnerOnboarding` is not exported / no submit testid

- [ ] **Step 3: Export and wire `ScreenPartnerOnboarding`**

In `apps/web/src/screens/PartnerExtras2.jsx`:

1. Add the import after the existing imports:

```jsx
import { useState as useCatState } from 'react';
import { createEstablishment, submitEstablishment } from '../lib/catalog-api.js';
```

2. Change `function ScreenPartnerOnboarding({ onContinue, onBack }) {` to add wiring state and a handler at the top of the function body (immediately after the `{`):

```jsx
  const [name, setName] = useCatState('Pizzaria do Mar');
  const [cnpj, setCnpj] = useCatState('');
  const [pixKey, setPixKey] = useCatState('');
  const [busy, setBusy] = useCatState(false);
  const [error, setError] = useCatState('');

  async function handleSubmit() {
    setBusy(true); setError('');
    try {
      const est = await createEstablishment({ name, cnpj, pixKey });
      await submitEstablishment(est.id);
      onContinue();
    } catch (e) {
      // never crash the catalog screen on a backend/connectivity failure
      setError(e && e.message ? e.message : 'Falha de conexão');
    } finally {
      setBusy(false);
    }
  }
```

3. Find the screen's primary advance control (the final `<Button ...>` / `IconButton` that currently calls `onClick={onContinue}`) and replace its handler and add a testid:

```jsx
        <Button data-testid="partner-onboarding-submit" disabled={busy} onClick={handleSubmit}>
          {busy ? 'Enviando…' : 'Continuar'}
        </Button>
```

4. Directly above that button, add the error slot:

```jsx
        {error ? (
          <p data-testid="partner-onboarding-error" style={{ color: 'var(--danger)', fontSize: 13, margin: '0 0 12px' }}>
            {error}
          </p>
        ) : null}
```

5. Change the declaration to a named export: `export function ScreenPartnerOnboarding({ onContinue, onBack }) {`. If the file ends with an aggregate export list, ensure `ScreenPartnerOnboarding` remains exported there too (no duplicate default).

- [ ] **Step 4: Wire `ScreenPartnerMenu` and `ScreenPartnerNewProduct`**

In `apps/web/src/screens/PartnerExtras2.jsx`:

`ScreenPartnerMenu` — load the owner's products on mount:

```jsx
import { useEffect as useCatEffect } from 'react';
import { listMine, getEstablishment } from '../lib/catalog-api.js';
```

At the top of `ScreenPartnerMenu`'s body:

```jsx
  const [items, setItems] = useCatState([]);
  const [loadErr, setLoadErr] = useCatState('');
  useCatEffect(() => {
    let alive = true;
    (async () => {
      try {
        const mine = await listMine();
        if (!alive || !mine[0]) return;
        const detail = await getEstablishment(mine[0].id);
        if (alive) setItems(detail.products || []);
      } catch (e) {
        if (alive) setLoadErr(e && e.message ? e.message : 'Falha de conexão');
      }
    })();
    return () => { alive = false; };
  }, []);
```

Render `items` where the screen lists products (map each to its existing card markup using `item.name` / `item.priceCents`); if `items` is empty keep the existing static placeholder list so the screen still renders offline. Add `data-testid="partner-menu-error"` to a small error line bound to `loadErr`.

`ScreenPartnerNewProduct` — create a product:

```jsx
import { addProduct } from '../lib/catalog-api.js';
```

At the top of its body:

```jsx
  const [pName, setPName] = useCatState('');
  const [priceReais, setPriceReais] = useCatState('');
  const [estId, setEstId] = useCatState(null);
  const [npBusy, setNpBusy] = useCatState(false);
  const [npErr, setNpErr] = useCatState('');
  useCatEffect(() => {
    listMine().then((m) => { if (m[0]) setEstId(m[0].id); }).catch(() => {});
  }, []);

  async function handleCreateProduct() {
    setNpBusy(true); setNpErr('');
    try {
      if (!estId) throw new Error('Cadastre o estabelecimento primeiro');
      await addProduct(estId, { name: pName, priceCents: Math.round(Number(priceReais) * 100) });
      onContinue();
    } catch (e) {
      setNpErr(e && e.message ? e.message : 'Falha de conexão');
    } finally {
      setNpBusy(false);
    }
  }
```

Bind the name `<Input>` to `pName/setPName`, the price `<Input>` to `priceReais/setPriceReais`, point the save button at `handleCreateProduct` with `data-testid="partner-newproduct-save"` and `disabled={npBusy}`, and add `<p data-testid="partner-newproduct-error">{npErr}</p>` when `npErr` is set. Make `ScreenPartnerMenu` and `ScreenPartnerNewProduct` named exports.

- [ ] **Step 5: Wire `ScreenPartnerProduct` and `ScreenPartnerSettings`**

In `apps/web/src/screens/PartnerPlus.jsx` add:

```jsx
import { useState as useCatState2, useEffect as useCatEffect2 } from 'react';
import { listMine, setHours, pauseEstablishment, requestBoost } from '../lib/catalog-api.js';
```

`ScreenPartnerSettings` — at the top of its body:

```jsx
  const [estId, setEstId] = useCatState2(null);
  const [stBusy, setStBusy] = useCatState2(false);
  const [stMsg, setStMsg] = useCatState2('');
  useCatEffect2(() => {
    listMine().then((m) => { if (m[0]) setEstId(m[0].id); }).catch(() => {});
  }, []);

  async function doPause(minutes) {
    setStBusy(true); setStMsg('');
    try { await pauseEstablishment(estId, minutes); setStMsg('Pausado por ' + minutes + ' min'); }
    catch (e) { setStMsg(e && e.message ? e.message : 'Falha de conexão'); }
    finally { setStBusy(false); }
  }
  async function doBoost(plan) {
    setStBusy(true); setStMsg('');
    try { await requestBoost(estId, plan); setStMsg('Boost ' + plan + ' solicitado'); }
    catch (e) { setStMsg(e && e.message ? e.message : 'Falha de conexão'); }
    finally { setStBusy(false); }
  }
  async function saveHours() {
    setStBusy(true); setStMsg('');
    try { await setHours(estId, { '1': [{ open: '08:00', close: '18:00' }] }); setStMsg('Horário salvo'); }
    catch (e) { setStMsg(e && e.message ? e.message : 'Falha de conexão'); }
    finally { setStBusy(false); }
  }
```

Wire the existing pause buttons (15/30/60) to `doPause(15|30|60)`, the boost plan buttons to `doBoost('bronze'|'prata'|'ouro')`, and the hours save control to `saveHours`. Add `data-testid="partner-settings-msg"` bound to `stMsg`.

`ScreenPartnerProduct` — at the top of its body add an `active` toggle handler. Since `api.js` has no PATCH, add a POST alias the same way hours was aliased:

In `apps/api/src/modules/catalog/catalog.routes.ts` add below the existing `r.patch('/establishments/:id/products/:pid', ...)`:

```ts
  r.post('/establishments/:id/products/:pid/update', auth, validate(UpdateProductRequest), async (req, res, next) => {
    try { await service.updateProduct(uid(req), req.params.id, req.params.pid, req.body); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
```

Add to `apps/web/src/lib/catalog-api.js`:

```js
export function updateProduct(estId, pid, body) {
  return withAuthRetry((at) => apiPost(`/catalog-api/establishments/${estId}/products/${pid}/update`, body, { accessToken: at }));
}
```

In `ScreenPartnerProduct`, import `updateProduct`, keep the screen's existing fields, and point its save/availability-toggle control at:

```jsx
  async function handleSaveProduct(estId, pid, patch) {
    try { await updateProduct(estId, pid, patch); onContinue(); }
    catch (e) { /* surface via existing error slot */ }
  }
```

Bind it to the existing save button with `data-testid="partner-product-save"`. Make `ScreenPartnerProduct` and `ScreenPartnerSettings` named exports.

- [ ] **Step 6: Run the tests to verify they pass**

Run: `cd apps/web && npx vitest run src/screens/partner-wiring.test.jsx`
Expected: PASS (2 tests)
Run: `cd apps/web && npx vitest run`
Expected: PASS (web suite green, incl. existing api/auth-store/catalog-api)
Run: `cd apps/api && npx vitest run test/integration/catalogRoutes.test.ts`
Expected: PASS (alias routes added are non-breaking)

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/screens/PartnerExtras2.jsx apps/web/src/screens/PartnerPlus.jsx apps/web/src/screens/partner-wiring.test.jsx apps/web/src/lib/catalog-api.js apps/web/vitest.config.js apps/web/package.json apps/web/package-lock.json apps/api/src/modules/catalog/catalog.routes.ts
git commit -m "feat(#2): wire merchant panel screens to catalog API"
```

---

## Task 16: Wire Shopping (customer browse) screens

**Files:**
- Modify: `apps/web/src/screens/Shopping.jsx` (`ScreenHome`, `ScreenMerchant`, `ScreenProduct`)
- Test: `apps/web/src/screens/shopping-wiring.test.jsx`

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/screens/shopping-wiring.test.jsx`:

```jsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import * as catalog from '../lib/catalog-api.js';
import { ScreenHome } from './Shopping.jsx';

describe('ScreenHome wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); });

  it('renders establishments returned by listCatalog', async () => {
    vi.spyOn(catalog, 'listCatalog').mockResolvedValue([
      { id: 'e1', name: 'Pizzaria do Mar', category: 'comida', boostPlan: 'ouro', open: true },
      { id: 'e2', name: 'Bar do Zé', category: 'comida', boostPlan: null, open: false }
    ]);
    render(<ScreenHome onContinue={() => {}} onBack={() => {}} />);
    await waitFor(() => expect(screen.getByText('Pizzaria do Mar')).toBeTruthy());
    expect(screen.getByText('Bar do Zé')).toBeTruthy();
  });

  it('falls back to static content when the API fails (no crash)', async () => {
    vi.spyOn(catalog, 'listCatalog').mockRejectedValue(new Error('offline'));
    render(<ScreenHome onContinue={() => {}} onBack={() => {}} />);
    await waitFor(() => expect(screen.getByTestId('home-loaded')).toBeTruthy());
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/web && npx vitest run src/screens/shopping-wiring.test.jsx`
Expected: FAIL — `ScreenHome` is not exported / no `home-loaded` testid

- [ ] **Step 3: Wire `ScreenHome`**

In `apps/web/src/screens/Shopping.jsx`:

1. Add imports after the existing imports:

```jsx
import { useState as useShopCat, useEffect as useShopEffect } from 'react';
import { listCatalog, getEstablishment, getProduct } from '../lib/catalog-api.js';
```

2. At the top of `ScreenHome`'s body (after the existing `useState` for `activeChip`):

```jsx
  const [remote, setRemote] = useShopCat(null); // null = not loaded yet
  useShopEffect(() => {
    let alive = true;
    listCatalog({ category: activeChip === 'all' ? undefined : activeChip })
      .then((list) => { if (alive) setRemote(list); })
      .catch(() => { if (alive) setRemote([]); }); // [] -> keep static fallback
    return () => { alive = false; };
  }, [activeChip]);
```

3. Where the screen maps `merchants`, prefer the remote list when present:

```jsx
  const shown = remote && remote.length > 0
    ? remote.map((e) => ({
        id: e.id, name: e.name, cuisine: e.category || '',
        tags: e.boostPlan ? ['verified'] : [], _open: e.open
      }))
    : merchants; // existing hardcoded array = offline fallback
```

Replace the existing `merchants.map(...)` render with `shown.map(...)`, keeping the existing card markup (use `m.name`, `m.cuisine`, `m.tags`). On a card click call `onContinue(m.id)` (the screen already calls `onContinue`; pass the id through). Wrap the list container with `data-testid="home-loaded"` rendered once `remote !== null`.

4. Make it a named export: `export function ScreenHome({ onContinue, onBack }) {`.

- [ ] **Step 4: Wire `ScreenMerchant` and `ScreenProduct`**

`ScreenMerchant` — at the top of its body:

```jsx
  const [detail, setDetail] = useShopCat(null);
  const [merr, setMerr] = useShopCat('');
  useShopEffect(() => {
    let alive = true;
    const id = (typeof window !== 'undefined' && window.__levoEstId) || null;
    if (!id) { return; }
    getEstablishment(id)
      .then((d) => { if (alive) setDetail(d); })
      .catch((e) => { if (alive) setMerr(e && e.message ? e.message : 'Falha de conexão'); });
    return () => { alive = false; };
  }, []);
```

Render `detail.establishment.name` and map `detail.products` to the existing product-row markup when `detail` is present; otherwise keep the static layout. Add `data-testid="merchant-error"` bound to `merr`.

> Navigation passes the selected id via `window.__levoEstId` — a deliberate minimal seam because the catalog is state-based with no router (see `[[frontend-must-be-wired]]`). In `ScreenHome`'s card click handler set `window.__levoEstId = m.id;` immediately before `onContinue(m.id)`. Same seam (`window.__levoProductId`) for `ScreenProduct`.

`ScreenProduct` — at the top of its body:

```jsx
  const [prod, setProd] = useShopCat(null);
  useShopEffect(() => {
    let alive = true;
    const pid = (typeof window !== 'undefined' && window.__levoProductId) || null;
    if (!pid) return;
    getProduct(pid).then((p) => { if (alive) setProd(p); }).catch(() => {});
    return () => { alive = false; };
  }, []);
```

When `prod` is present, render `prod.name`, `prod.priceCents` (formatted `R$ (priceCents/100)`), and `prod.description`; otherwise keep static. Make `ScreenMerchant` and `ScreenProduct` named exports.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `cd apps/web && npx vitest run src/screens/shopping-wiring.test.jsx`
Expected: PASS (2 tests)
Run: `cd apps/web && npx vitest run`
Expected: PASS (entire web suite)

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/screens/Shopping.jsx apps/web/src/screens/shopping-wiring.test.jsx
git commit -m "feat(#2): wire customer browse screens (Home/Merchant/Product) to catalog API"
```

---

## Final Verification (run by the controller after Task 16)

- [ ] `cd apps/api && npm run build` → exit 0
- [ ] `cd apps/api && npx vitest run test/unit test/integration/requireRole.test.ts test/integration/catalogRoutes.test.ts` → all green (commission, catalogTime, catalogService, requireRole, catalogRoutes + pre-existing #0/#1 unit suites)
- [ ] `cd apps/api && npx vitest run` → only red is the deferred env-exit integration suites (`auth.test.ts`, `catalog.test.ts`, `health.test.ts`) — by design, report as deferred-not-failed
- [ ] `cd packages/shared && npx vitest run` → green (auth + catalog DTOs)
- [ ] `cd apps/web && npx vitest run` → green (api, auth-store, catalog-api, partner-wiring, shopping-wiring)
- [ ] Dispatch the final code reviewer for the whole #2 implementation
- [ ] Then: superpowers:finishing-a-development-branch

**Honest status to report:** #2 is code-complete and unit/fake-verified. Live Supabase verification (apply `0003_catalog.sql`, real establishment→submit→approve→catalog round-trip, FE↔BE) remains **deferred** per `[[backend-build-cadence]]` until the user provisions Supabase and supplies creds.

---

## Self-Review

**Spec coverage:** §3 architecture → Tasks 6/7/12; §4 data model → Task 1; §5 commission → Tasks 2/9; §6.1 merchant endpoints → Tasks 7/8/10/12; §6.2 operator → Tasks 9/12; §6.3 public catalog + ranking → Tasks 11/12; §7 authz (ownership + requireRole) → Tasks 5/7/12; §8 error model → Task 4 (codes) applied across 7–12; §9 frontend wiring → Tasks 14/15/16; §10 testing matrix → every task is TDD; §11 out-of-scope (variations/addons, boost billing, real volume) → explicitly deferred with `TODO(#4)`/parameterized volume. No uncovered spec section.

**Placeholder scan:** No "TBD"/"implement later"/"handle edge cases". The two `TODO(#…)` markers are intentional deferral anchors required by the spec, not unfinished steps; every code step contains complete code.

**Type consistency:** `CatalogRepo`/`EstablishmentRow`/`ProductRow`/`BoostRow` defined once in Task 6 and reused verbatim by the fake in Task 7 and the service in Tasks 7–11. `CatalogDeps = { repo; now }` consistent across Tasks 7–12. Method names (`createEstablishment`, `updateEstablishment`, `submitEstablishment`, `listMine`, `addProduct`, `updateProduct`, `removeProduct`, `listPending`, `approve`, `reject`, `recomputeCommission`, `requestBoost`, `cancelBoost`, `pause`, `setHours`, `listCatalog`, `getCatalogEstablishment`, `getCatalogProduct`) are stable from definition through routes (Task 12) and frontend client (Task 14). Shared DTO names match between `packages/shared/src/catalog.ts` (Task 4) and their `@levo/shared` imports in service/routes. `api.js` PUT/PATCH/DELETE gap is resolved consistently via POST aliases (`/hours-put`, `/products/:pid/update`) wired in Tasks 14/15 and consumed by the matching client functions.
