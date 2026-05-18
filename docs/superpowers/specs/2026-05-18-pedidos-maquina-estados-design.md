# Subsystem #3 — Pedidos & Máquina de Estados — Design Spec

**Date:** 2026-05-18
**Documento Mestre reference:** cap. 10 (Estados canônicos, Timeouts, Recusa pós-aceite, Auditoria) + cap. 6.5 (fluxo operacional verificado)
**Depends on:** #0 Foundation (schema, AppError, middleware, Supabase client), #1 Auth (JWT, `auth` middleware, `users`), #2 Catálogo (`establishments` approved, `products`, `commission_bps`, `requireRole('operator')`)
**Independent of / deferred to:** #4 Pagamentos (PIX confirm/refund/split — hooks only), #5 Freeform (BROADCASTING…RECONCILED driving — states in graph, not driven), #6 Geo (courier matching/rounds — hook only), #8 Antifraude (10.3 post-accept refusal penalties — event logged, penalty later), #10 Workers (timeout scheduling — expire endpoint only)
**Verification:** Build + unit/fake tests are the gate. Live Supabase / FE↔BE e2e is **deferred** (env-exit-style integration suite, run in batch once the user applies migrations and supplies creds).

---

## 1. Goal

Deliver the canonical order state machine and the verified-flow order lifecycle that does not depend on unbuilt subsystems: a pure exhaustively-tested transition engine over the existing 27-value `order_state` enum, verified-flow order creation with immutable line-item and commission snapshots, append-only `order_events` audit on every transition, deadline data + pure expiry + an explicit expiration endpoint, and the customer/merchant transition endpoints plus system-trigger hooks that #4/#5/#6/#10 will call later. Wire the relevant checkout/tracking/merchant-order `apps/web` screens.

## 2. Scope decisions (locked during brainstorming)

| Decision | Choice |
|---|---|
| Boundary | **State-machine core + verified order creation + `order_events` audit + explicit transitions**. External actuators (payment, courier, timeout firing, freeform negotiation) are injectable triggers/hooks for #4/#5/#6/#10. |
| Items/money | **`order_items` with `name_snapshot` + `unit_price_cents_snapshot` + qty; `orders.commission_bps_snapshot`; `items_total_cents`; `total_cents = items_total_cents`** (frete/taxa added later by #4/#6). |
| Timeouts | **`deadline_at` + `deadline_kind` columns + pure `isExpired` + explicit `POST /orders/:id/expire` & `/orders/expire-due`**. #10 only schedules the call later. |
| System hooks | Gated by `requireRole('operator')` (from #2) as a stand-in for "internal/system" until #4/#6/#10 wire the real callers. |
| Audit consistency | State `update` then `order_events` insert; both throw on error. Supabase REST has no multi-statement transaction — documented known limitation; reconciliation/#10 can detect a state-without-event. |

## 3. Architecture

New module `apps/api/src/modules/orders/` mirroring #1/#2 exactly:

- `orders.repository.ts` — Supabase service_role data access + row types + `OrdersRepo` interface. No business logic.
- `orders.service.ts` — business logic, deps injected (`OrdersDeps = { repo; now: () => Date }`), unit-testable with in-memory fake repo.
- `orders.routes.ts` — Express 5 router + Zod validation; service injectable (same testability pattern as `catalogRouter`).

Supporting:

- `apps/api/src/lib/orderStateMachine.ts` — pure transition engine.
- `apps/api/src/lib/orderDeadline.ts` — pure deadline/expiry helpers + `deadline_kind → action` map.
- `apps/api/src/errors/AppError.ts` — extend `AppErrorCode`.
- `packages/shared/src/orders.ts` — shared DTOs; re-exported from `packages/shared/src/index.ts`.
- `supabase/migrations/0004_orders.sql` — schema extension, idempotent, handed to the user for the SQL Editor (Supabase deferred).

Router registered in `apps/api/src/http/app.ts` under `/orders-api`, alongside `/auth` and `/catalog-api`. CORS already allows the needed verbs (set in #2).

## 4. State machine — `apps/api/src/lib/orderStateMachine.ts` (pure)

Actor type: `type ActorType = 'customer' | 'merchant' | 'courier' | 'system'`.

Edge model: a constant `EDGES: Record<string, { to: OrderState; actors: ActorType[] }[]>` keyed by `from` state; each entry is an event name mapping to its target + permitted actors. Represented via an explicit list of `{ from, event, to, actors }` tuples compiled into lookup maps.

Pure functions:
- `allowedEvents(from: OrderState): string[]`
- `canApply(from: OrderState, event: string, actor: ActorType): boolean`
- `applyEvent(from: OrderState, event: string, actor: ActorType): OrderState` — throws `AppError('INVALID_STATE', 409, ...)` if the event is not valid from `from`, `AppError('FORBIDDEN_TRANSITION', 403, ...)` if the actor is not permitted for that edge.

`OrderState` is a string-literal union mirroring the `order_state` enum (single source: a `const ORDER_STATES` tuple in `packages/shared/src/orders.ts`, `as const`, with the union derived).

### 4.1 Canonical verified + common transitions (events)

| from | event | to | actors |
|---|---|---|---|
| `CREATED` | `payment_pending` | `PAYMENT_PENDING` | system |
| `PAYMENT_PENDING` | `payment_confirmed` | `AWAITING_MERCHANT_ACCEPT` | system |
| `PAYMENT_PENDING` | `payment_failed` | `PAYMENT_FAILED` | system |
| `PAYMENT_PENDING` | `cancel` | `CANCELED_BY_CUSTOMER` | customer |
| `AWAITING_MERCHANT_ACCEPT` | `merchant_accept` | `MERCHANT_ACCEPTED` | merchant |
| `AWAITING_MERCHANT_ACCEPT` | `merchant_reject` | `MERCHANT_REJECTED` | merchant |
| `AWAITING_MERCHANT_ACCEPT` | `merchant_timeout` | `MERCHANT_TIMEOUT` | system |
| `AWAITING_MERCHANT_ACCEPT` | `cancel` | `CANCELED_BY_CUSTOMER` | customer |
| `MERCHANT_ACCEPTED` | `preparing` | `PREPARING` | merchant |
| `PREPARING` | `seek_courier` | `AWAITING_COURIER` | system |
| `AWAITING_COURIER` | `courier_assigned` | `COURIER_ASSIGNED` | system |
| `AWAITING_COURIER` | `no_courier` | `NO_COURIER_AVAILABLE` | system |
| `COURIER_ASSIGNED` | `courier_at_pickup` | `COURIER_AT_PICKUP` | courier |
| `COURIER_AT_PICKUP` | `picked_up` | `PICKED_UP` | courier |
| `PICKED_UP` | `in_delivery` | `IN_DELIVERY` | courier |
| `IN_DELIVERY` | `delivered` | `DELIVERED` | courier |
| `DELIVERED` | `auto_complete` | `COMPLETED` | system |
| `DELIVERED` | `dispute` | `DISPUTED` | customer |
| `MERCHANT_REJECTED` | `refund` | `REFUNDED` | system |
| `MERCHANT_TIMEOUT` | `refund` | `REFUNDED` | system |
| `NO_COURIER_AVAILABLE` | `refund` | `REFUNDED` | system |
| `CANCELED_BY_CUSTOMER` | `refund` | `REFUNDED` | system |
| `PAYMENT_FAILED` | `cancel` | `CANCELED_BY_CUSTOMER` | system |
| `DISPUTED` | `refund` | `REFUNDED` | system |
| `DISPUTED` | `resolve_complete` | `COMPLETED` | system |

Cancel is allowed only from the pre-pickup states listed above (`PAYMENT_PENDING`, `AWAITING_MERCHANT_ACCEPT`). After `MERCHANT_ACCEPTED`/`PREPARING`, customer cancel is not modeled in #3 (post-accept cancellation policy with fee absorption is cap. 11.x / #4 — out of scope; the table above is the authoritative #3 edge set).

### 4.2 Freeform states

`BROADCASTING`, `NEGOTIATING_VALUE`, `VALUE_AGREED`, `AWAITING_PAYMENT`, `PURCHASING`, `RECEIPT_PHOTO_PENDING`, `VALUE_OVERFLOW_ALERT`, `RECONCILED` exist in `OrderState` (enum already in `0001`) and are valid values, but **no edges into/out of them are defined in #3** — the freeform graph is owned by #5. `applyEvent` simply has no verified-flow edge for them; #5 will extend `EDGES`. #3 endpoints never produce a freeform state.

## 5. Data model — `supabase/migrations/0004_orders.sql`

Idempotent (`add column if not exists`, `create table if not exists`). RLS enabled (backstop; API uses service_role).

### 5.1 `orders` (extend; existing: id, customer_id, establishment_id, flow, state, total_cents, created_at)
```
commission_bps_snapshot  int
items_total_cents         bigint not null default 0
deadline_at               timestamptz
deadline_kind             text
canceled_reason           text
delivery_code             text
updated_at                timestamptz not null default now()
```
`deadline_kind` allowed values (CHECK): `pix_initial`, `merchant_accept`, `delivery_confirm`, `post_delivery` (nullable = no active deadline).

### 5.2 `order_items` (new)
```
create table if not exists order_items (
  id                        uuid primary key default gen_random_uuid(),
  order_id                  uuid not null references orders(id) on delete cascade,
  product_id                uuid not null references products(id),
  name_snapshot             text not null,
  unit_price_cents_snapshot bigint not null,
  qty                       int not null check (qty > 0),
  created_at                timestamptz not null default now()
);
create index if not exists order_items_order_idx on order_items (order_id);
alter table order_items enable row level security;
```

### 5.3 Indexes on `orders`
```
create index if not exists orders_customer_idx on orders (customer_id);
create index if not exists orders_establishment_state_idx on orders (establishment_id, state);
create index if not exists orders_deadline_idx on orders (deadline_at) where deadline_at is not null;
```

`order_events` already exists (`0001`, cap. 10.4 shape). No change needed.

## 6. Order creation (verified flow)

`POST /orders-api/orders` body `{ establishmentId: uuid, items: [{ productId: uuid, qty: int>0 }] (min 1) }`, `auth` = customer.

Service `createVerifiedOrder(customerId, req)`:
1. Load establishment; must exist and `status === 'approved'` else `ESTABLISHMENT_NOT_FOUND` (404).
2. `items` non-empty else `EMPTY_ORDER` (422).
3. For each item: load product; must exist, `active`, `establishment_id === establishmentId` else `PRODUCT_NOT_FOUND` (404). Snapshot `name_snapshot`, `unit_price_cents_snapshot = product.price_cents`.
4. `items_total_cents = Σ(unit_price_cents_snapshot * qty)`; `total_cents = items_total_cents`; `commission_bps_snapshot = establishment.commission_bps`.
5. Create `orders` row: `flow='verified'`, `state='CREATED'`, totals, snapshot, `delivery_code` = 4-digit string (`crypto.randomInt(0,10000)` zero-padded).
6. Insert `order_items` rows.
7. Append `order_events` (`event_type='order_created'`, `from_state=null`, `to_state='CREATED'`, `actor_type='customer'`, `actor_id=customerId`, `triggered_by='api'`).
8. Apply engine event `payment_pending` (actor `system`) → `PAYMENT_PENDING`; set `deadline_at = now()+15min`, `deadline_kind='pix_initial'`; append `order_events` for that transition.
9. Return the created order (id, state, totals, items, delivery_code).

Steps are sequential Supabase calls (no multi-statement tx via REST). On any write error the service throws (consistent with #1/#2); a partially-created order is acceptable for #3 and detectable via `order_events` (documented limitation; reconciliation is #4/#10).

## 7. Transition service

`transition(orderId, event, actor, ctx)` core:
1. Load order; not found → `ORDER_NOT_FOUND` (404).
2. Authorization (caller-supplied actor must match the resource relationship — see §8).
3. `to = applyEvent(order.state, event, actor)` (pure; throws `INVALID_STATE`/`FORBIDDEN_TRANSITION`).
4. Compute deadline side-effects per the target (e.g. `payment_confirmed` → `AWAITING_MERCHANT_ACCEPT` sets `deadline_kind='merchant_accept'`, `deadline_at=now+5min`; entering `PREPARING` clears deadline; `DELIVERED` sets `deadline_kind='post_delivery'`, `deadline_at=now+24h`).
5. `repo.updateOrderState(orderId, to, deadlinePatch)`.
6. `repo.appendEvent({ order_id, event_type:event, from_state:order.state, to_state:to, actor_type:actor, actor_id:ctx.actorId ?? null, triggered_by:ctx.triggeredBy, payload_json:ctx.payload ?? null, ip_address:ctx.ip ?? null, user_agent:ctx.userAgent ?? null })`.
Both repo writes throw on error.

Named service methods wrap `transition` with the right event+actor and authorization:
- Customer: `cancelOrder(customerId, orderId, reason)` → event `cancel`, actor `customer`, persists `canceled_reason`.
- Merchant: `accept/reject/preparing(merchantUserId, orderId[, reason])` → events `merchant_accept|merchant_reject|preparing`, actor `merchant`.
- System hooks: `paymentConfirmed/paymentFailed/courierAssigned/courierPickedUp/markDelivered(orderId, ...)` → respective events, actor `system|courier` as per the edge table.
- `expire(orderId)` and `expireDue()` — see §9.

## 8. Authorization

- `auth` middleware (#1) populates `userId`.
- Customer endpoints: load order, require `order.customer_id === userId` else `NOT_ORDER_OWNER` (403).
- Merchant endpoints: load order + its establishment, require `establishment.owner_user_id === userId` else `NOT_ORDER_OWNER` (403).
- System/operator endpoints: `auth` + `requireRole('operator')` (#2 middleware) → `FORBIDDEN_ROLE` (403) otherwise. This is the stand-in for internal/system callers until #4/#6/#10.
- `GET /orders/:id`: allowed for the order's customer, the establishment owner, or an operator; else `NOT_ORDER_OWNER`.

## 9. Timeouts — `apps/api/src/lib/orderDeadline.ts` (pure)

- `isExpired(deadlineAt: string | null, now: Date): boolean` — `deadlineAt != null && new Date(deadlineAt) <= now`.
- `EXPIRY_ACTION: Record<DeadlineKind, { event: string; actor: 'system' }>`:
  - `pix_initial` → event `payment_failed` (→ `PAYMENT_FAILED`)
  - `merchant_accept` → event `merchant_timeout` (→ `MERCHANT_TIMEOUT`)
  - `delivery_confirm` → event `delivery_confirm_timeout` (no state change in #3; appends an `order_events` alert record only — modeled as a no-transition audit event). **Reserved/forward-defined:** no #3 transition sets `deadline_kind='delivery_confirm'` (courier-arrival timing is #6's hook territory); the kind is in the CHECK constraint and `EXPIRY_ACTION` now so #6 can set it without a schema/engine change, and `EXPIRY_ACTION` stays exhaustive over all four kinds.
  - `post_delivery` → event `auto_complete` (→ `COMPLETED`)

Endpoints (operator):
- `POST /orders-api/orders/:id/expire` — if the order has an expired deadline, apply `EXPIRY_ACTION[deadline_kind]` via the transition service (or append the alert event for `delivery_confirm`), clear/replace deadline; idempotent (no-op + 200 if not expired).
- `POST /orders-api/orders/expire-due` — `repo.listDueOrders(now)` then apply expiry to each; returns `{ processed: n }`. #10 Workers will schedule this; #3 only exposes it.

## 10. Endpoints summary (mounted at `/orders-api`)

| Method | Path | Auth | Behavior |
|---|---|---|---|
| POST | `/orders` | customer | create verified order (§6) |
| GET | `/orders/mine` | customer | caller's orders (newest first) |
| GET | `/orders/:id` | customer-owner \| est-owner \| operator | order detail + items + state |
| POST | `/orders/:id/cancel` | customer-owner | event `cancel` (only pre-pickup states) |
| GET | `/merchant/orders?state=` | est-owner | orders for the caller's establishment(s) |
| POST | `/orders/:id/accept` | est-owner | event `merchant_accept` |
| POST | `/orders/:id/reject` | est-owner | event `merchant_reject` (body `{ reason }`) |
| POST | `/orders/:id/preparing` | est-owner | event `preparing` |
| POST | `/orders/:id/payment-confirmed` | operator | hook → `AWAITING_MERCHANT_ACCEPT` |
| POST | `/orders/:id/payment-failed` | operator | hook → `PAYMENT_FAILED` |
| POST | `/orders/:id/seek-courier` | operator | hook → `AWAITING_COURIER` |
| POST | `/orders/:id/courier-assigned` | operator | hook → `COURIER_ASSIGNED` (body `{ courierId }` recorded in payload) |
| POST | `/orders/:id/courier-at-pickup` | operator | hook → `COURIER_AT_PICKUP` |
| POST | `/orders/:id/picked-up` | operator | hook → `PICKED_UP` |
| POST | `/orders/:id/in-delivery` | operator | hook → `IN_DELIVERY` |
| POST | `/orders/:id/delivered` | operator | hook → `DELIVERED` (sets post_delivery deadline) |
| POST | `/orders/:id/expire` | operator | apply expiry if due (§9) |
| POST | `/orders/expire-due` | operator | batch expire due orders (§9) |

`api.js` is GET/POST-only — all order endpoints are GET or POST, so no PUT/PATCH/DELETE alias is needed (unlike #2).

## 11. Frontend wiring (`apps/web`)

Add `src/lib/orders-api.js` on `apiGet`/`apiPost`/`withAuthRetry` (idiom: `withAuthRetry(() => apiX(path, body, { accessToken: getAccess() }))`, matching catalog-api.js). State-based nav; the established `window.__levoOrderId` seam carries the selected order between screens (consistent with `__levoEstId`/`__levoProductId`). PT copy/layout preserved; never crash on API failure (static fallback + non-blocking message).

| Screen (file) | Wiring |
|---|---|
| `ScreenCart` (Checkout) | build `{ establishmentId, items }` from cart → `POST /orders`; on success set `window.__levoOrderId` and advance |
| `ScreenCheckout` / `ScreenSuccess` (Checkout) | show created order + `PAYMENT_PENDING` ("aguardando pagamento" — real PIX is #4) |
| `ScreenOrderDetail` (TrackingPlus) | `GET /orders/:id` → state + items + delivery_code |
| `ScreenCancelOrder` (TrackingPlus) | `POST /orders/:id/cancel` (reason) |
| `ScreenMap` / `ScreenDelivered` (Tracking) | render order state (no live courier map — #6) |
| `ScreenPartnerOrders` (Partner) | `GET /merchant/orders` |
| `ScreenPartnerOrder` (Partner) | `POST accept/reject/preparing` |

Cart contents source: `ScreenCart` currently holds local/static cart data; wiring reads whatever item identifiers the screen already has (productId+qty); if the screen has no real product ids in scope, it sends the ids it can resolve and surfaces backend errors non-blockingly (same pragmatic approach as #2's static-catalog screens — honest partial wiring, never a crash).

## 12. Error model

Extend `AppErrorCode` with: `ORDER_NOT_FOUND` (404), `NOT_ORDER_OWNER` (403), `FORBIDDEN_TRANSITION` (403), `EMPTY_ORDER` (422). Reuse existing `INVALID_STATE` (409), `ESTABLISHMENT_NOT_FOUND` (404), `PRODUCT_NOT_FOUND` (404), `FORBIDDEN_ROLE` (403), `VALIDATION` (400), `AUTH_REQUIRED` (401). All via the existing error middleware envelope `{ error: { code, message } }`.

## 13. Testing

| Layer | Tests | Runs now? |
|---|---|---|
| `orderStateMachine.ts` | Pure: every defined edge applies; every undefined `(from,event)` throws `INVALID_STATE`; wrong actor throws `FORBIDDEN_TRANSITION`; `allowedEvents` correctness; freeform states have no #3 edges. | Yes |
| `orderDeadline.ts` | Pure: `isExpired` boundary (null, future, exactly-now, past); `EXPIRY_ACTION` map completeness for all 4 kinds. | Yes |
| `orders.service.ts` | In-memory fake repo: verified create (snapshots, totals, commission freeze, delivery_code, CREATED→PAYMENT_PENDING + pix deadline, audit rows), establishment-not-approved/empty/bad-product errors, ownership gates, each named transition, cancel-only-pre-pickup, expire actions per kind, expire-due batch, audit appended on every transition. Injected `now()`. | Yes |
| `orders.routes.ts` | supertest + fake service: status codes, error envelope, customer/merchant/operator gating, public none. | Yes |
| `orders-api.js` (web) | Vitest: request shaping, `withAuthRetry`, error mapping. | Yes |
| Screen wiring (web) | Vitest + @testing-library: `ScreenCart` posts order → advances; failure shows message, no crash. | Yes |
| Integration / live Supabase | `0004` applied; real create→accept→…→delivered→complete + expire round-trip; FE↔BE. | **Deferred** (env-deferred suite) |

## 14. Out of scope (explicit)

- PIX payment confirmation, refund execution, split, wallet — #4 (only `payment-confirmed`/`payment-failed`/`refund` hooks here).
- Courier matching, proximity rounds, 90s round timeout, `NO_COURIER_AVAILABLE` automation — #6 (only `courier-assigned`/`seek-courier`/`no_courier` hooks).
- Freeform negotiation and driving of `BROADCASTING…RECONCILED` — #5 (states exist in the enum/union, no #3 edges).
- Real timeout scheduling/cron — #10 (only `/expire` & `/expire-due` endpoints; pure `isExpired`).
- Post-accept refusal penalties / courier blocking (cap. 10.3) — #8 (the refusal transition is logged in `order_events`; penalty logic later).
- Post-accept customer cancellation with fee absorption (cap. 11.x) — #4.
- In-app chat, ratings, disputes UI — later subsystems.
