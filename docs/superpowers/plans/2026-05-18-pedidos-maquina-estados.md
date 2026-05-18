# Pedidos & Máquina de Estados (Subsistema #3) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the canonical order state machine + verified-flow order lifecycle (creation with immutable snapshots, append-only `order_events` audit, deadline data + pure expiry + explicit expiration endpoints, customer/merchant transitions + system hooks for #4/#5/#6/#10) and wire the relevant checkout/tracking/merchant-order `apps/web` screens.

**Architecture:** New `apps/api/src/modules/orders/` module mirroring the #1/#2 pattern (repository = Supabase data access, service = pure DI'd logic fake-testable, routes = Express 5 + Zod, injectable). Pure engine `lib/orderStateMachine.ts` (event-based, reuses the existing `lib/orderState.ts` `OrderState`/`ORDER_STATES`) and pure `lib/orderDeadline.ts`. Schema extension in migration `0004` handed to the user (Supabase live verification deferred).

**Tech Stack:** Node 22, Express 5, TypeScript (ESM, NodeNext, `.js` import specifiers), Zod, `@supabase/supabase-js` (service_role), Vitest + supertest, React 18 + Vite (apps/web), `@testing-library/react` (jsdom, installed in #2).

**Spec:** `docs/superpowers/specs/2026-05-18-pedidos-maquina-estados-design.md`

**Branch:** continue on `feat/backend-foundation` (current; #0/#1/#2 live here).

**Plan-level decision (recorded):** The spec §4 said the `ORDER_STATES`/`OrderState` single source lives in `packages/shared`. In reality it already exists in `apps/api/src/lib/orderState.ts` (created in #0, with the comment "Subsystem #3 extends this"). To stay DRY and not break #0's existing `canTransition`/`orderState.test.ts`, the new engine **reuses** `OrderState`/`ORDER_STATES` from `apps/api/src/lib/orderState.ts`; `packages/shared/src/orders.ts` holds **only** the request/response DTOs. The legacy minimal `canTransition(from,to)` and its test are left untouched; the new event-based engine lives in a separate file (`orderStateMachine.ts`).

---

## File Structure

| File | Responsibility |
|---|---|
| `supabase/migrations/0004_orders.sql` | `order_items` table; `orders` columns + indexes; RLS. Idempotent. User applies in SQL Editor. |
| `packages/shared/src/orders.ts` | Zod request DTOs + response TS types. |
| `packages/shared/src/index.ts` | Re-export `./orders.js`. |
| `apps/api/src/errors/AppError.ts` | Extend `AppErrorCode` with order codes. |
| `apps/api/src/lib/orderStateMachine.ts` | Pure event-based transition engine (reuses `orderState.ts`). |
| `apps/api/src/lib/orderDeadline.ts` | Pure `isExpired`, `deadlineForState`, `EXPIRY_ACTION`. |
| `apps/api/src/modules/orders/orders.repository.ts` | Supabase data access + row types + `OrdersRepo` interface. |
| `apps/api/src/modules/orders/orders.service.ts` | Business logic, `OrdersDeps` DI, fake-testable. |
| `apps/api/src/modules/orders/orders.routes.ts` | Express router; injectable service. |
| `apps/api/src/http/app.ts` | Register `ordersRouter` at `/orders-api`. |
| `apps/web/src/lib/orders-api.js` | Frontend orders API client. |
| `apps/web/src/screens/Checkout.jsx`, `Tracking.jsx`, `TrackingPlus.jsx`, `Partner.jsx` | Wire screens to endpoints. |

**Test files:** `apps/api/test/unit/orderStateMachine.test.ts`, `apps/api/test/unit/orderDeadline.test.ts`, `apps/api/test/unit/ordersService.test.ts`, `apps/api/test/integration/ordersRoutes.test.ts` (runs now, fake service), `apps/api/test/integration/orders.test.ts` (deferred, env), `packages/shared/test/orders.test.ts`, `apps/web/src/lib/orders-api.test.js`, `apps/web/src/screens/orders-wiring.test.jsx`.

**Deferred-verification contract (unchanged):** build + unit/fake tests are the gate. The live integration suite (`orders.test.ts`) fails on the placeholder Supabase host by design — code-complete-but-unverified until the user applies migrations + supplies creds.

---

## Task 1: Migration `0004_orders.sql`

**Files:**
- Create: `supabase/migrations/0004_orders.sql`

- [ ] **Step 1: Write the migration**

Create `supabase/migrations/0004_orders.sql` with exactly:

```sql
-- 0004_orders.sql — Subsystem #3 Pedidos & Máquina de Estados (Documento Mestre cap. 10 / 6.5)
-- Idempotent: safe to re-run. Apply in the Supabase SQL Editor.

-- cap. 6.5 / 10 — verified order money + state-machine columns
alter table orders add column if not exists commission_bps_snapshot int;
alter table orders add column if not exists items_total_cents bigint not null default 0;
alter table orders add column if not exists deadline_at timestamptz;
alter table orders add column if not exists deadline_kind text;
alter table orders add column if not exists canceled_reason text;
alter table orders add column if not exists delivery_code text;
alter table orders add column if not exists updated_at timestamptz not null default now();
do $$ begin
  alter table orders add constraint orders_deadline_kind_chk
    check (deadline_kind in ('pix_initial','merchant_accept','delivery_confirm','post_delivery'));
exception when duplicate_object then null; end $$;

-- cap. 10 — verified order line items (immutable price/name snapshot)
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

create index if not exists orders_customer_idx on orders (customer_id);
create index if not exists orders_establishment_state_idx on orders (establishment_id, state);
create index if not exists orders_deadline_idx on orders (deadline_at) where deadline_at is not null;

alter table order_items enable row level security;
```

- [ ] **Step 2: Verify structure**

Run: `node -e "const s=require('fs').readFileSync('supabase/migrations/0004_orders.sql','utf8'); ['commission_bps_snapshot','items_total_cents','deadline_kind','orders_deadline_kind_chk','order_items','order_items_order_idx','orders_deadline_idx'].forEach(k=>{if(!s.includes(k))throw new Error('missing '+k)}); console.log('OK')"`
Expected: `OK`

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0004_orders.sql
git commit -m "feat(#3): migration 0004 orders state-machine schema (user applies in SQL Editor)"
```

> **Controller note:** not auto-applied; the user runs it in the Supabase SQL Editor later (`[[supabase-provisioning-workflow]]`). Live verification deferred.

---

## Task 2: Shared order DTOs + AppError codes

**Files:**
- Create: `packages/shared/src/orders.ts`
- Modify: `packages/shared/src/index.ts` (append one export line)
- Modify: `apps/api/src/errors/AppError.ts` (extend union)
- Test: `packages/shared/test/orders.test.ts`

- [ ] **Step 1: Write the failing test**

Create `packages/shared/test/orders.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { CreateOrderRequest, CancelOrderRequest, RejectOrderRequest, CourierAssignedRequest } from '../src/orders.js';

describe('order DTOs', () => {
  it('CreateOrderRequest requires establishmentId uuid and >=1 items with positive int qty', () => {
    const ok = CreateOrderRequest.safeParse({
      establishmentId: '11111111-1111-1111-1111-111111111111',
      items: [{ productId: '22222222-2222-2222-2222-222222222222', qty: 2 }]
    });
    expect(ok.success).toBe(true);
    expect(CreateOrderRequest.safeParse({ establishmentId: 'x', items: [] }).success).toBe(false);
    expect(CreateOrderRequest.safeParse({
      establishmentId: '11111111-1111-1111-1111-111111111111', items: []
    }).success).toBe(false);
    expect(CreateOrderRequest.safeParse({
      establishmentId: '11111111-1111-1111-1111-111111111111',
      items: [{ productId: '22222222-2222-2222-2222-222222222222', qty: 0 }]
    }).success).toBe(false);
  });
  it('CancelOrderRequest / RejectOrderRequest require a non-empty reason', () => {
    expect(CancelOrderRequest.safeParse({ reason: 'mudei de ideia' }).success).toBe(true);
    expect(CancelOrderRequest.safeParse({ reason: '' }).success).toBe(false);
    expect(RejectOrderRequest.safeParse({ reason: 'sem estoque' }).success).toBe(true);
    expect(RejectOrderRequest.safeParse({}).success).toBe(false);
  });
  it('CourierAssignedRequest requires a courierId uuid', () => {
    expect(CourierAssignedRequest.safeParse({ courierId: '33333333-3333-3333-3333-333333333333' }).success).toBe(true);
    expect(CourierAssignedRequest.safeParse({ courierId: 'nope' }).success).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd packages/shared && npx vitest run test/orders.test.ts`
Expected: FAIL — cannot find module `../src/orders.js`

- [ ] **Step 3: Write the shared DTOs**

Create `packages/shared/src/orders.ts`:

```ts
import { z } from 'zod';

export const OrderItemInput = z.object({
  productId: z.string().uuid(),
  qty: z.number().int().positive()
});
export type OrderItemInput = z.infer<typeof OrderItemInput>;

export const CreateOrderRequest = z.object({
  establishmentId: z.string().uuid(),
  items: z.array(OrderItemInput).min(1)
});
export type CreateOrderRequest = z.infer<typeof CreateOrderRequest>;

export const CancelOrderRequest = z.object({ reason: z.string().min(1) });
export type CancelOrderRequest = z.infer<typeof CancelOrderRequest>;

export const RejectOrderRequest = z.object({ reason: z.string().min(1) });
export type RejectOrderRequest = z.infer<typeof RejectOrderRequest>;

export const CourierAssignedRequest = z.object({ courierId: z.string().uuid() });
export type CourierAssignedRequest = z.infer<typeof CourierAssignedRequest>;

export interface OrderItemView {
  id: string;
  productId: string;
  name: string;
  unitPriceCents: number;
  qty: number;
}

export interface OrderView {
  id: string;
  customerId: string;
  establishmentId: string | null;
  flow: 'verified' | 'freeform';
  state: string;
  itemsTotalCents: number;
  totalCents: number;
  commissionBpsSnapshot: number | null;
  deadlineAt: string | null;
  deadlineKind: string | null;
  deliveryCode: string | null;
  canceledReason: string | null;
  createdAt: string;
  items: OrderItemView[];
}
```

- [ ] **Step 4: Re-export from the shared index**

Modify `packages/shared/src/index.ts` — append:

```ts
export * from './orders.js';
```

(Resulting file: `export * from './auth.js';`, `export * from './catalog.js';`, `export * from './orders.js';`.)

- [ ] **Step 5: Extend the AppError union**

Modify `apps/api/src/errors/AppError.ts` — replace the final union member line (currently `  | 'INVALID_STATE';`, the last member added in #2) so it reads:

```ts
  | 'INVALID_STATE'
  | 'ORDER_NOT_FOUND'
  | 'NOT_ORDER_OWNER'
  | 'FORBIDDEN_TRANSITION'
  | 'EMPTY_ORDER';
```

(Only the terminal member changes from `'INVALID_STATE';` to the block above. The `AppError` class is unchanged. If the current terminal member differs, append these four new members after the existing last one, preserving all existing members.)

- [ ] **Step 6: Run tests to verify they pass**

Run: `cd packages/shared && npx vitest run test/orders.test.ts`
Expected: PASS (3 tests)
Run: `cd apps/api && npx tsc -p tsconfig.json --noEmit`
Expected: exit 0

- [ ] **Step 7: Commit**

```bash
git add packages/shared/src/orders.ts packages/shared/src/index.ts packages/shared/test/orders.test.ts apps/api/src/errors/AppError.ts
git commit -m "feat(#3): shared order DTOs + AppError order codes"
```

---

## Task 3: `orderStateMachine.ts` (pure engine)

**Files:**
- Create: `apps/api/src/lib/orderStateMachine.ts`
- Test: `apps/api/test/unit/orderStateMachine.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/orderStateMachine.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { allowedEvents, canApply, applyEvent } from '../../src/lib/orderStateMachine.js';
import { AppError } from '../../src/errors/AppError.js';

describe('orderStateMachine', () => {
  it('CREATED --payment_pending(system)--> PAYMENT_PENDING', () => {
    expect(applyEvent('CREATED', 'payment_pending', 'system')).toBe('PAYMENT_PENDING');
  });
  it('PAYMENT_PENDING --payment_confirmed(system)--> AWAITING_MERCHANT_ACCEPT', () => {
    expect(applyEvent('PAYMENT_PENDING', 'payment_confirmed', 'system')).toBe('AWAITING_MERCHANT_ACCEPT');
  });
  it('AWAITING_MERCHANT_ACCEPT --merchant_accept(merchant)--> MERCHANT_ACCEPTED', () => {
    expect(applyEvent('AWAITING_MERCHANT_ACCEPT', 'merchant_accept', 'merchant')).toBe('MERCHANT_ACCEPTED');
  });
  it('customer may cancel from PAYMENT_PENDING and AWAITING_MERCHANT_ACCEPT', () => {
    expect(applyEvent('PAYMENT_PENDING', 'cancel', 'customer')).toBe('CANCELED_BY_CUSTOMER');
    expect(applyEvent('AWAITING_MERCHANT_ACCEPT', 'cancel', 'customer')).toBe('CANCELED_BY_CUSTOMER');
  });
  it('full happy verified path to COMPLETED', () => {
    let s = applyEvent('CREATED', 'payment_pending', 'system');
    s = applyEvent(s, 'payment_confirmed', 'system');
    s = applyEvent(s, 'merchant_accept', 'merchant');
    s = applyEvent(s, 'preparing', 'merchant');
    s = applyEvent(s, 'seek_courier', 'system');
    s = applyEvent(s, 'courier_assigned', 'system');
    s = applyEvent(s, 'courier_at_pickup', 'courier');
    s = applyEvent(s, 'picked_up', 'courier');
    s = applyEvent(s, 'in_delivery', 'courier');
    s = applyEvent(s, 'delivered', 'courier');
    s = applyEvent(s, 'auto_complete', 'system');
    expect(s).toBe('COMPLETED');
  });
  it('unknown event from a state throws INVALID_STATE (409)', () => {
    try { applyEvent('CREATED', 'merchant_accept', 'merchant'); throw new Error('should have thrown'); }
    catch (e) { expect(e).toBeInstanceOf(AppError); expect((e as AppError).code).toBe('INVALID_STATE'); expect((e as AppError).status).toBe(409); }
  });
  it('wrong actor for a valid edge throws FORBIDDEN_TRANSITION (403)', () => {
    try { applyEvent('AWAITING_MERCHANT_ACCEPT', 'merchant_accept', 'customer'); throw new Error('should have thrown'); }
    catch (e) { expect(e).toBeInstanceOf(AppError); expect((e as AppError).code).toBe('FORBIDDEN_TRANSITION'); expect((e as AppError).status).toBe(403); }
  });
  it('canApply mirrors applyEvent without throwing', () => {
    expect(canApply('CREATED', 'payment_pending', 'system')).toBe(true);
    expect(canApply('CREATED', 'merchant_accept', 'merchant')).toBe(false);
    expect(canApply('AWAITING_MERCHANT_ACCEPT', 'merchant_accept', 'customer')).toBe(false);
  });
  it('allowedEvents lists outgoing events for a state', () => {
    expect(allowedEvents('AWAITING_MERCHANT_ACCEPT').sort())
      .toEqual(['cancel', 'merchant_accept', 'merchant_reject', 'merchant_timeout'].sort());
  });
  it('freeform states have no #3 edges', () => {
    expect(allowedEvents('BROADCASTING')).toEqual([]);
    expect(canApply('BROADCASTING', 'anything', 'system')).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/orderStateMachine.test.ts`
Expected: FAIL — cannot find module `orderStateMachine.js`

- [ ] **Step 3: Write the engine**

Create `apps/api/src/lib/orderStateMachine.ts`:

```ts
import type { OrderState } from './orderState.js';
import { AppError } from '../errors/AppError.js';

export type ActorType = 'customer' | 'merchant' | 'courier' | 'system';

interface Edge { from: OrderState; event: string; to: OrderState; actors: ActorType[]; }

// cap. 10.1/10.2/10.3 — canonical verified + common edges. Freeform states
// (BROADCASTING…RECONCILED) intentionally have no edges here; #5 owns them.
const EDGES: ReadonlyArray<Edge> = [
  { from: 'CREATED', event: 'payment_pending', to: 'PAYMENT_PENDING', actors: ['system'] },
  { from: 'PAYMENT_PENDING', event: 'payment_confirmed', to: 'AWAITING_MERCHANT_ACCEPT', actors: ['system'] },
  { from: 'PAYMENT_PENDING', event: 'payment_failed', to: 'PAYMENT_FAILED', actors: ['system'] },
  { from: 'PAYMENT_PENDING', event: 'cancel', to: 'CANCELED_BY_CUSTOMER', actors: ['customer'] },
  { from: 'AWAITING_MERCHANT_ACCEPT', event: 'merchant_accept', to: 'MERCHANT_ACCEPTED', actors: ['merchant'] },
  { from: 'AWAITING_MERCHANT_ACCEPT', event: 'merchant_reject', to: 'MERCHANT_REJECTED', actors: ['merchant'] },
  { from: 'AWAITING_MERCHANT_ACCEPT', event: 'merchant_timeout', to: 'MERCHANT_TIMEOUT', actors: ['system'] },
  { from: 'AWAITING_MERCHANT_ACCEPT', event: 'cancel', to: 'CANCELED_BY_CUSTOMER', actors: ['customer'] },
  { from: 'MERCHANT_ACCEPTED', event: 'preparing', to: 'PREPARING', actors: ['merchant'] },
  { from: 'PREPARING', event: 'seek_courier', to: 'AWAITING_COURIER', actors: ['system'] },
  { from: 'AWAITING_COURIER', event: 'courier_assigned', to: 'COURIER_ASSIGNED', actors: ['system'] },
  { from: 'AWAITING_COURIER', event: 'no_courier', to: 'NO_COURIER_AVAILABLE', actors: ['system'] },
  { from: 'COURIER_ASSIGNED', event: 'courier_at_pickup', to: 'COURIER_AT_PICKUP', actors: ['courier'] },
  { from: 'COURIER_AT_PICKUP', event: 'picked_up', to: 'PICKED_UP', actors: ['courier'] },
  { from: 'PICKED_UP', event: 'in_delivery', to: 'IN_DELIVERY', actors: ['courier'] },
  { from: 'IN_DELIVERY', event: 'delivered', to: 'DELIVERED', actors: ['courier'] },
  { from: 'DELIVERED', event: 'auto_complete', to: 'COMPLETED', actors: ['system'] },
  { from: 'DELIVERED', event: 'dispute', to: 'DISPUTED', actors: ['customer'] },
  { from: 'MERCHANT_REJECTED', event: 'refund', to: 'REFUNDED', actors: ['system'] },
  { from: 'MERCHANT_TIMEOUT', event: 'refund', to: 'REFUNDED', actors: ['system'] },
  { from: 'NO_COURIER_AVAILABLE', event: 'refund', to: 'REFUNDED', actors: ['system'] },
  { from: 'CANCELED_BY_CUSTOMER', event: 'refund', to: 'REFUNDED', actors: ['system'] },
  { from: 'PAYMENT_FAILED', event: 'cancel', to: 'CANCELED_BY_CUSTOMER', actors: ['system'] },
  { from: 'DISPUTED', event: 'refund', to: 'REFUNDED', actors: ['system'] },
  { from: 'DISPUTED', event: 'resolve_complete', to: 'COMPLETED', actors: ['system'] }
];

const BY_KEY = new Map<string, Edge>();
const BY_FROM = new Map<OrderState, string[]>();
for (const e of EDGES) {
  BY_KEY.set(`${e.from}|${e.event}`, e);
  const list = BY_FROM.get(e.from) ?? [];
  list.push(e.event);
  BY_FROM.set(e.from, list);
}

export function allowedEvents(from: OrderState): string[] {
  return [...(BY_FROM.get(from) ?? [])];
}

export function canApply(from: OrderState, event: string, actor: ActorType): boolean {
  const edge = BY_KEY.get(`${from}|${event}`);
  return !!edge && edge.actors.includes(actor);
}

export function applyEvent(from: OrderState, event: string, actor: ActorType): OrderState {
  const edge = BY_KEY.get(`${from}|${event}`);
  if (!edge) {
    throw new AppError('INVALID_STATE', 409, `No transition '${event}' from '${from}'`);
  }
  if (!edge.actors.includes(actor)) {
    throw new AppError('FORBIDDEN_TRANSITION', 403, `Actor '${actor}' cannot apply '${event}' from '${from}'`);
  }
  return edge.to;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd apps/api && npx vitest run test/unit/orderStateMachine.test.ts`
Expected: PASS (all tests)
Run: `cd apps/api && npx vitest run test/unit/orderState.test.ts`
Expected: PASS (the legacy #0 test is untouched and still green)

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/lib/orderStateMachine.ts apps/api/test/unit/orderStateMachine.test.ts
git commit -m "feat(#3): pure event-based order state machine engine (cap. 10)"
```

---

## Task 4: `orderDeadline.ts` (pure)

**Files:**
- Create: `apps/api/src/lib/orderDeadline.ts`
- Test: `apps/api/test/unit/orderDeadline.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/orderDeadline.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { isExpired, deadlineForState, EXPIRY_ACTION } from '../../src/lib/orderDeadline.js';

const at = (iso: string) => new Date(iso);

describe('isExpired', () => {
  it('null deadline is never expired', () => {
    expect(isExpired(null, at('2026-05-18T10:00:00Z'))).toBe(false);
  });
  it('future deadline not expired; exactly-now and past are expired', () => {
    expect(isExpired('2026-05-18T10:01:00Z', at('2026-05-18T10:00:00Z'))).toBe(false);
    expect(isExpired('2026-05-18T10:00:00Z', at('2026-05-18T10:00:00Z'))).toBe(true);
    expect(isExpired('2026-05-18T09:59:00Z', at('2026-05-18T10:00:00Z'))).toBe(true);
  });
});

describe('deadlineForState', () => {
  const now = at('2026-05-18T10:00:00Z');
  it('PAYMENT_PENDING -> pix_initial +15min', () => {
    expect(deadlineForState('PAYMENT_PENDING', now)).toEqual({
      deadline_kind: 'pix_initial', deadline_at: '2026-05-18T10:15:00.000Z'
    });
  });
  it('AWAITING_MERCHANT_ACCEPT -> merchant_accept +5min', () => {
    expect(deadlineForState('AWAITING_MERCHANT_ACCEPT', now)).toEqual({
      deadline_kind: 'merchant_accept', deadline_at: '2026-05-18T10:05:00.000Z'
    });
  });
  it('DELIVERED -> post_delivery +24h', () => {
    expect(deadlineForState('DELIVERED', now)).toEqual({
      deadline_kind: 'post_delivery', deadline_at: '2026-05-19T10:00:00.000Z'
    });
  });
  it('any other state clears the deadline', () => {
    expect(deadlineForState('PREPARING', now)).toEqual({ deadline_kind: null, deadline_at: null });
    expect(deadlineForState('COMPLETED', now)).toEqual({ deadline_kind: null, deadline_at: null });
  });
});

describe('EXPIRY_ACTION', () => {
  it('maps all four deadline kinds to a system event', () => {
    expect(EXPIRY_ACTION.pix_initial).toEqual({ event: 'payment_failed', actor: 'system' });
    expect(EXPIRY_ACTION.merchant_accept).toEqual({ event: 'merchant_timeout', actor: 'system' });
    expect(EXPIRY_ACTION.post_delivery).toEqual({ event: 'auto_complete', actor: 'system' });
    expect(EXPIRY_ACTION.delivery_confirm).toEqual({ event: 'delivery_confirm_timeout', actor: 'system' });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/orderDeadline.test.ts`
Expected: FAIL — cannot find module `orderDeadline.js`

- [ ] **Step 3: Write the implementation**

Create `apps/api/src/lib/orderDeadline.ts`:

```ts
import type { OrderState } from './orderState.js';
import type { ActorType } from './orderStateMachine.js';

export type DeadlineKind = 'pix_initial' | 'merchant_accept' | 'delivery_confirm' | 'post_delivery';

const MIN = 60 * 1000;

export function isExpired(deadlineAt: string | null, now: Date): boolean {
  if (!deadlineAt) return false;
  return new Date(deadlineAt).getTime() <= now.getTime();
}

// cap. 10.2 — deadline a state carries on entry. Any state not listed clears it.
export function deadlineForState(
  to: OrderState, now: Date
): { deadline_kind: DeadlineKind | null; deadline_at: string | null } {
  if (to === 'PAYMENT_PENDING') {
    return { deadline_kind: 'pix_initial', deadline_at: new Date(now.getTime() + 15 * MIN).toISOString() };
  }
  if (to === 'AWAITING_MERCHANT_ACCEPT') {
    return { deadline_kind: 'merchant_accept', deadline_at: new Date(now.getTime() + 5 * MIN).toISOString() };
  }
  if (to === 'DELIVERED') {
    return { deadline_kind: 'post_delivery', deadline_at: new Date(now.getTime() + 24 * 60 * MIN).toISOString() };
  }
  return { deadline_kind: null, deadline_at: null };
}

// cap. 10.2 — what a fired deadline does. `delivery_confirm` is reserved/forward-defined
// for #6 (no #3 transition sets it); its action is a no-state-change audit alert.
export const EXPIRY_ACTION: Record<DeadlineKind, { event: string; actor: ActorType }> = {
  pix_initial: { event: 'payment_failed', actor: 'system' },
  merchant_accept: { event: 'merchant_timeout', actor: 'system' },
  post_delivery: { event: 'auto_complete', actor: 'system' },
  delivery_confirm: { event: 'delivery_confirm_timeout', actor: 'system' }
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd apps/api && npx vitest run test/unit/orderDeadline.test.ts`
Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/lib/orderDeadline.ts apps/api/test/unit/orderDeadline.test.ts
git commit -m "feat(#3): pure order deadline helpers (cap. 10.2)"
```

---

## Task 5: `orders.repository.ts`

**Files:**
- Create: `apps/api/src/modules/orders/orders.repository.ts`

> Thin Supabase layer, covered by the deferred live suite (like `auth`/`catalog` repos). Gate: `tsc --noEmit`.

- [ ] **Step 1: Write the repository + interface + row types**

Create `apps/api/src/modules/orders/orders.repository.ts`:

```ts
import { db } from '../../db/supabase.js';
import type { OrderState } from '../../lib/orderState.js';

export interface OrderRow {
  id: string;
  customer_id: string;
  establishment_id: string | null;
  flow: 'verified' | 'freeform';
  state: OrderState;
  total_cents: number;
  items_total_cents: number;
  commission_bps_snapshot: number | null;
  deadline_at: string | null;
  deadline_kind: string | null;
  canceled_reason: string | null;
  delivery_code: string | null;
  created_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  name_snapshot: string;
  unit_price_cents_snapshot: number;
  qty: number;
  created_at: string;
}

export interface EstablishmentLite {
  id: string; owner_user_id: string | null; status: string; commission_bps: number;
}
export interface ProductLite {
  id: string; establishment_id: string; name: string; price_cents: number; active: boolean;
}

export interface AppendEventInput {
  order_id: string;
  event_type: string;
  from_state: OrderState | null;
  to_state: OrderState | null;
  actor_type: string;
  actor_id: string | null;
  triggered_by: string;
  payload_json: unknown | null;
  ip_address: string | null;
  user_agent: string | null;
}

const ORDER_COLS =
  'id,customer_id,establishment_id,flow,state,total_cents,items_total_cents,commission_bps_snapshot,deadline_at,deadline_kind,canceled_reason,delivery_code,created_at';
const ITEM_COLS =
  'id,order_id,product_id,name_snapshot,unit_price_cents_snapshot,qty,created_at';

export interface OrdersRepo {
  getApprovedEstablishment(id: string): Promise<EstablishmentLite | null>;
  getActiveProduct(id: string): Promise<ProductLite | null>;
  createOrder(o: {
    customer_id: string; establishment_id: string; flow: 'verified';
    state: OrderState; total_cents: number; items_total_cents: number;
    commission_bps_snapshot: number; delivery_code: string;
  }): Promise<OrderRow>;
  insertItems(items: Array<{
    order_id: string; product_id: string; name_snapshot: string;
    unit_price_cents_snapshot: number; qty: number;
  }>): Promise<void>;
  getOrderById(id: string): Promise<OrderRow | null>;
  listItems(orderId: string): Promise<OrderItemRow[]>;
  listOrdersByCustomer(customerId: string): Promise<OrderRow[]>;
  listOrdersByEstablishmentOwner(ownerUserId: string, state?: string): Promise<OrderRow[]>;
  updateOrder(id: string, patch: Record<string, unknown>): Promise<void>;
  appendEvent(e: AppendEventInput): Promise<void>;
  listDueOrders(nowIso: string): Promise<OrderRow[]>;
}

export const ordersRepo: OrdersRepo = {
  async getApprovedEstablishment(id) {
    const { data } = await db.from('establishments')
      .select('id,owner_user_id,status,commission_bps').eq('id', id).maybeSingle();
    return (data as EstablishmentLite) ?? null;
  },

  async getActiveProduct(id) {
    const { data } = await db.from('products')
      .select('id,establishment_id,name,price_cents,active').eq('id', id).maybeSingle();
    return (data as ProductLite) ?? null;
  },

  async createOrder(o) {
    const { data, error } = await db.from('orders')
      .insert({
        customer_id: o.customer_id, establishment_id: o.establishment_id, flow: o.flow,
        state: o.state, total_cents: o.total_cents, items_total_cents: o.items_total_cents,
        commission_bps_snapshot: o.commission_bps_snapshot, delivery_code: o.delivery_code
      })
      .select(ORDER_COLS).single();
    if (error) throw error;
    return data as OrderRow;
  },

  async insertItems(items) {
    const { error } = await db.from('order_items').insert(items);
    if (error) throw error;
  },

  async getOrderById(id) {
    const { data } = await db.from('orders').select(ORDER_COLS).eq('id', id).maybeSingle();
    return (data as OrderRow) ?? null;
  },

  async listItems(orderId) {
    const { data } = await db.from('order_items').select(ITEM_COLS)
      .eq('order_id', orderId).order('created_at', { ascending: true });
    return (data as OrderItemRow[]) ?? [];
  },

  async listOrdersByCustomer(customerId) {
    const { data } = await db.from('orders').select(ORDER_COLS)
      .eq('customer_id', customerId).order('created_at', { ascending: false });
    return (data as OrderRow[]) ?? [];
  },

  async listOrdersByEstablishmentOwner(ownerUserId, state) {
    const { data: ests } = await db.from('establishments')
      .select('id').eq('owner_user_id', ownerUserId);
    const ids = ((ests as { id: string }[]) ?? []).map((e) => e.id);
    if (ids.length === 0) return [];
    let q = db.from('orders').select(ORDER_COLS).in('establishment_id', ids);
    if (state) q = q.eq('state', state);
    const { data } = await q.order('created_at', { ascending: false });
    return (data as OrderRow[]) ?? [];
  },

  async updateOrder(id, patch) {
    const { error } = await db.from('orders')
      .update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
  },

  async appendEvent(e) {
    const { error } = await db.from('order_events').insert({
      order_id: e.order_id, event_type: e.event_type, from_state: e.from_state,
      to_state: e.to_state, actor_type: e.actor_type, actor_id: e.actor_id,
      triggered_by: e.triggered_by, payload_json: e.payload_json,
      ip_address: e.ip_address, user_agent: e.user_agent
    });
    if (error) throw error;
  },

  async listDueOrders(nowIso) {
    const { data } = await db.from('orders').select(ORDER_COLS)
      .not('deadline_at', 'is', null).lte('deadline_at', nowIso);
    return (data as OrderRow[]) ?? [];
  }
};
```

- [ ] **Step 2: Verify it compiles**

Run: `cd apps/api && npx tsc -p tsconfig.json --noEmit`
Expected: exit 0

- [ ] **Step 3: Commit**

```bash
git add apps/api/src/modules/orders/orders.repository.ts
git commit -m "feat(#3): orders.repository (Supabase data access + OrdersRepo interface)"
```

---

## Task 6: `orders.service.ts` — verified order creation + transition core

**Files:**
- Create: `apps/api/src/modules/orders/orders.service.ts`
- Test: `apps/api/test/unit/ordersService.test.ts`

This task creates the service file with `makeOrdersService`, the shared `OrdersDeps`/`OrderCtx`, the internal `applyTransition` helper, and `createVerifiedOrder` + `getOrder` + `listMine`. Tasks 7–8 append more methods to the **same** returned object and the **same** test file.

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/ordersService.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { makeOrdersService, type OrdersDeps } from '../../src/modules/orders/orders.service.js';
import type {
  OrderRow, OrderItemRow, EstablishmentLite, ProductLite, OrdersRepo, AppendEventInput
} from '../../src/modules/orders/orders.repository.js';

export function fakeOrdersDeps(nowIso = '2026-05-18T10:00:00Z'): OrdersDeps & {
  _orders: OrderRow[]; _items: OrderItemRow[]; _events: AppendEventInput[];
  _ests: EstablishmentLite[]; _prods: ProductLite[];
} {
  const orders: OrderRow[] = [];
  const items: OrderItemRow[] = [];
  const events: AppendEventInput[] = [];
  const ests: EstablishmentLite[] = [
    { id: 'est1', owner_user_id: 'merch1', status: 'approved', commission_bps: 800 },
    { id: 'estDraft', owner_user_id: 'merch1', status: 'draft', commission_bps: 900 }
  ];
  const prods: ProductLite[] = [
    { id: 'p1', establishment_id: 'est1', name: 'Pizza', price_cents: 4500, active: true },
    { id: 'p2', establishment_id: 'est1', name: 'Refri', price_cents: 800, active: true },
    { id: 'pInactive', establishment_id: 'est1', name: 'Old', price_cents: 100, active: false }
  ];
  let n = 0;
  const repo: OrdersRepo = {
    getApprovedEstablishment: async (id) => ests.find((e) => e.id === id) ?? null,
    getActiveProduct: async (id) => prods.find((p) => p.id === id) ?? null,
    createOrder: async (o) => {
      const row: OrderRow = {
        id: 'o' + ++n, customer_id: o.customer_id, establishment_id: o.establishment_id,
        flow: o.flow, state: o.state, total_cents: o.total_cents,
        items_total_cents: o.items_total_cents, commission_bps_snapshot: o.commission_bps_snapshot,
        deadline_at: null, deadline_kind: null, canceled_reason: null,
        delivery_code: o.delivery_code, created_at: nowIso
      };
      orders.push(row); return row;
    },
    insertItems: async (its) => {
      for (const it of its) items.push({ id: 'i' + ++n, created_at: nowIso, ...it });
    },
    getOrderById: async (id) => orders.find((o) => o.id === id) ?? null,
    listItems: async (oid) => items.filter((i) => i.order_id === oid),
    listOrdersByCustomer: async (cid) => orders.filter((o) => o.customer_id === cid),
    listOrdersByEstablishmentOwner: async (owner, state) => {
      const ids = ests.filter((e) => e.owner_user_id === owner).map((e) => e.id);
      return orders.filter((o) => o.establishment_id && ids.includes(o.establishment_id)
        && (!state || o.state === state));
    },
    updateOrder: async (id, patch) => {
      const o = orders.find((x) => x.id === id); if (o) Object.assign(o, patch);
    },
    appendEvent: async (e) => { events.push(e); },
    listDueOrders: async (iso) => orders.filter(
      (o) => o.deadline_at != null && new Date(o.deadline_at).getTime() <= new Date(iso).getTime())
  };
  return {
    repo, now: () => new Date(nowIso),
    _orders: orders, _items: items, _events: events, _ests: ests, _prods: prods
  };
}

describe('ordersService — create + read', () => {
  let deps: ReturnType<typeof fakeOrdersDeps>;
  beforeEach(() => { deps = fakeOrdersDeps(); });

  it('creates a verified order with snapshots, totals, commission freeze, code, and goes to PAYMENT_PENDING', async () => {
    const svc = makeOrdersService(deps);
    const o = await svc.createVerifiedOrder('cust1', {
      establishmentId: 'est1', items: [{ productId: 'p1', qty: 2 }, { productId: 'p2', qty: 1 }]
    });
    expect(o.state).toBe('PAYMENT_PENDING');
    expect(o.itemsTotalCents).toBe(4500 * 2 + 800);
    expect(o.totalCents).toBe(9800);
    expect(o.commissionBpsSnapshot).toBe(800);
    expect(o.deliveryCode).toMatch(/^\d{4}$/);
    expect(o.items.map((i) => [i.name, i.unitPriceCents, i.qty])).toEqual([
      ['Pizza', 4500, 2], ['Refri', 800, 1]
    ]);
    expect(o.deadlineKind).toBe('pix_initial');
    // order_created + payment_pending transition both audited
    expect(deps._events.map((e) => e.event_type)).toEqual(['order_created', 'payment_pending']);
  });

  it('rejects creation against a non-approved establishment', async () => {
    const svc = makeOrdersService(deps);
    await expect(svc.createVerifiedOrder('cust1', {
      establishmentId: 'estDraft', items: [{ productId: 'p1', qty: 1 }]
    })).rejects.toMatchObject({ code: 'ESTABLISHMENT_NOT_FOUND' });
  });

  it('rejects a product not active or from another establishment', async () => {
    const svc = makeOrdersService(deps);
    await expect(svc.createVerifiedOrder('cust1', {
      establishmentId: 'est1', items: [{ productId: 'pInactive', qty: 1 }]
    })).rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
    await expect(svc.createVerifiedOrder('cust1', {
      establishmentId: 'est1', items: [{ productId: 'nope', qty: 1 }]
    })).rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
  });

  it('getOrder enforces visibility (customer owner, establishment owner, or operator)', async () => {
    const svc = makeOrdersService(deps);
    const o = await svc.createVerifiedOrder('cust1', {
      establishmentId: 'est1', items: [{ productId: 'p1', qty: 1 }]
    });
    expect((await svc.getOrder({ userId: 'cust1', role: 'customer' }, o.id)).id).toBe(o.id);
    expect((await svc.getOrder({ userId: 'merch1', role: 'merchant' }, o.id)).id).toBe(o.id);
    expect((await svc.getOrder({ userId: 'op', role: 'operator' }, o.id)).id).toBe(o.id);
    await expect(svc.getOrder({ userId: 'intruder', role: 'customer' }, o.id))
      .rejects.toMatchObject({ code: 'NOT_ORDER_OWNER' });
  });

  it('getOrder 404s an unknown order; listMine returns only the caller orders', async () => {
    const svc = makeOrdersService(deps);
    await svc.createVerifiedOrder('cust1', { establishmentId: 'est1', items: [{ productId: 'p1', qty: 1 }] });
    await svc.createVerifiedOrder('cust2', { establishmentId: 'est1', items: [{ productId: 'p2', qty: 1 }] });
    await expect(svc.getOrder({ userId: 'cust1', role: 'customer' }, 'missing'))
      .rejects.toMatchObject({ code: 'ORDER_NOT_FOUND' });
    const mine = await svc.listMine('cust1');
    expect(mine.length).toBe(1);
    expect(mine[0].customerId).toBe('cust1');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/ordersService.test.ts`
Expected: FAIL — cannot find module `orders.service.js`

- [ ] **Step 3: Write the service (create + read slice)**

Create `apps/api/src/modules/orders/orders.service.ts`:

```ts
import crypto from 'node:crypto';
import type { OrdersRepo, OrderRow } from './orders.repository.js';
import type { OrderState } from '../../lib/orderState.js';
import { applyEvent, type ActorType } from '../../lib/orderStateMachine.js';
import { deadlineForState, EXPIRY_ACTION, isExpired, type DeadlineKind } from '../../lib/orderDeadline.js';
import { AppError } from '../../errors/AppError.js';
import type { CreateOrderRequest, OrderView } from '@levo/shared';

export interface OrdersDeps {
  repo: OrdersRepo;
  now: () => Date;
}

export interface Caller { userId: string; role: string; }
export interface OrderCtx {
  actorId: string | null;
  triggeredBy: string;
  payload?: unknown;
  ip?: string | null;
  userAgent?: string | null;
}

function fourDigitCode(): string {
  return String(crypto.randomInt(0, 10_000)).padStart(4, '0');
}

export function makeOrdersService(deps: OrdersDeps) {
  const { repo, now } = deps;

  async function viewOf(o: OrderRow): Promise<OrderView> {
    const items = await repo.listItems(o.id);
    return {
      id: o.id, customerId: o.customer_id, establishmentId: o.establishment_id,
      flow: o.flow, state: o.state, itemsTotalCents: o.items_total_cents,
      totalCents: o.total_cents, commissionBpsSnapshot: o.commission_bps_snapshot,
      deadlineAt: o.deadline_at, deadlineKind: o.deadline_kind,
      deliveryCode: o.delivery_code, canceledReason: o.canceled_reason,
      createdAt: o.created_at,
      items: items.map((i) => ({
        id: i.id, productId: i.product_id, name: i.name_snapshot,
        unitPriceCents: i.unit_price_cents_snapshot, qty: i.qty
      }))
    };
  }

  // Core: validate via the pure engine, persist new state + deadline side-effect,
  // append the audit event. Returns the new state. Throws on engine/repo error.
  async function applyTransition(
    order: OrderRow, event: string, actor: ActorType, ctx: OrderCtx,
    extraPatch: Record<string, unknown> = {}
  ): Promise<OrderState> {
    const from = order.state;
    const to = applyEvent(from, event, actor);
    const dl = deadlineForState(to, now());
    await repo.updateOrder(order.id, {
      state: to, deadline_at: dl.deadline_at, deadline_kind: dl.deadline_kind, ...extraPatch
    });
    await repo.appendEvent({
      order_id: order.id, event_type: event, from_state: from, to_state: to,
      actor_type: actor, actor_id: ctx.actorId, triggered_by: ctx.triggeredBy,
      payload_json: ctx.payload ?? null, ip_address: ctx.ip ?? null,
      user_agent: ctx.userAgent ?? null
    });
    return to;
  }

  async function loadOrder(orderId: string): Promise<OrderRow> {
    const o = await repo.getOrderById(orderId);
    if (!o) throw new AppError('ORDER_NOT_FOUND', 404, 'Order not found');
    return o;
  }

  return {
    async createVerifiedOrder(customerId: string, req: CreateOrderRequest): Promise<OrderView> {
      const est = await repo.getApprovedEstablishment(req.establishmentId);
      if (!est || est.status !== 'approved') {
        throw new AppError('ESTABLISHMENT_NOT_FOUND', 404, 'Establishment not available');
      }
      if (req.items.length === 0) throw new AppError('EMPTY_ORDER', 422, 'Order has no items');
      const lines: Array<{ product_id: string; name_snapshot: string; unit_price_cents_snapshot: number; qty: number }> = [];
      let itemsTotal = 0;
      for (const it of req.items) {
        const p = await repo.getActiveProduct(it.productId);
        if (!p || !p.active || p.establishment_id !== req.establishmentId) {
          throw new AppError('PRODUCT_NOT_FOUND', 404, `Product ${it.productId} not available`);
        }
        itemsTotal += p.price_cents * it.qty;
        lines.push({
          product_id: p.id, name_snapshot: p.name,
          unit_price_cents_snapshot: p.price_cents, qty: it.qty
        });
      }
      const order = await repo.createOrder({
        customer_id: customerId, establishment_id: req.establishmentId, flow: 'verified',
        state: 'CREATED', total_cents: itemsTotal, items_total_cents: itemsTotal,
        commission_bps_snapshot: est.commission_bps, delivery_code: fourDigitCode()
      });
      await repo.insertItems(lines.map((l) => ({ order_id: order.id, ...l })));
      await repo.appendEvent({
        order_id: order.id, event_type: 'order_created', from_state: null, to_state: 'CREATED',
        actor_type: 'customer', actor_id: customerId, triggered_by: 'api',
        payload_json: null, ip_address: null, user_agent: null
      });
      await applyTransition(order, 'payment_pending', 'system',
        { actorId: customerId, triggeredBy: 'api' });
      const fresh = await loadOrder(order.id);
      return viewOf(fresh);
    },

    async getOrder(caller: Caller, orderId: string): Promise<OrderView> {
      const o = await loadOrder(orderId);
      if (caller.role === 'operator') return viewOf(o);
      if (o.customer_id === caller.userId) return viewOf(o);
      if (o.establishment_id) {
        const est = await repo.getApprovedEstablishment(o.establishment_id);
        if (est && est.owner_user_id === caller.userId) return viewOf(o);
      }
      throw new AppError('NOT_ORDER_OWNER', 403, 'Not allowed to view this order');
    },

    async listMine(customerId: string): Promise<OrderView[]> {
      const rows = await repo.listOrdersByCustomer(customerId);
      return Promise.all(rows.map((r) => viewOf(r)));
    },

    // exposed for Tasks 7-8 (same object); helpers kept on the closure
    _internal: { applyTransition, loadOrder, viewOf }
  };
}
```

> `EXPIRY_ACTION`, `isExpired`, `DeadlineKind` are imported now and consumed by Task 8 (the project's tsconfig has no `noUnusedLocals`; verify with tsc). Do not remove them — later tasks need them. `_internal` is a deliberate seam so Tasks 7–8 can append sibling methods that reuse `applyTransition`/`loadOrder`/`viewOf`; it is not part of the public API and routes never call it.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd apps/api && npx vitest run test/unit/ordersService.test.ts -t "create + read"`
Expected: PASS (5 tests)
Run: `cd apps/api && npx tsc -p tsconfig.json --noEmit`
Expected: exit 0

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/orders/orders.service.ts apps/api/test/unit/ordersService.test.ts
git commit -m "feat(#3): orders.service verified create + read + transition core"
```

---

## Task 7: `orders.service.ts` — customer/merchant transitions

**Files:**
- Modify: `apps/api/src/modules/orders/orders.service.ts`
- Modify: `apps/api/test/unit/ordersService.test.ts`

- [ ] **Step 1: Add the failing test**

Append to `apps/api/test/unit/ordersService.test.ts`:

```ts
describe('ordersService — customer/merchant transitions', () => {
  let deps: ReturnType<typeof fakeOrdersDeps>;
  beforeEach(() => { deps = fakeOrdersDeps(); });

  async function pendingOrder(svc: ReturnType<typeof makeOrdersService>) {
    return svc.createVerifiedOrder('cust1', { establishmentId: 'est1', items: [{ productId: 'p1', qty: 1 }] });
  }

  it('customer cancels from PAYMENT_PENDING with a reason', async () => {
    const svc = makeOrdersService(deps);
    const o = await pendingOrder(svc);
    await svc.cancelOrder('cust1', o.id, 'mudei de ideia', { ip: null, userAgent: null });
    const after = await svc.getOrder({ userId: 'cust1', role: 'customer' }, o.id);
    expect(after.state).toBe('CANCELED_BY_CUSTOMER');
    expect(after.canceledReason).toBe('mudei de ideia');
  });

  it('cancel rejects a non-owner and a non-cancelable state', async () => {
    const svc = makeOrdersService(deps);
    const o = await pendingOrder(svc);
    await expect(svc.cancelOrder('intruder', o.id, 'x', { ip: null, userAgent: null }))
      .rejects.toMatchObject({ code: 'NOT_ORDER_OWNER' });
    await svc.paymentConfirmed(o.id);                 // -> AWAITING_MERCHANT_ACCEPT
    await svc.acceptOrder('merch1', o.id);            // -> MERCHANT_ACCEPTED
    await svc.setPreparing('merch1', o.id);           // -> PREPARING
    await expect(svc.cancelOrder('cust1', o.id, 'tarde demais', { ip: null, userAgent: null }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
  });

  it('merchant accept/reject/preparing enforce establishment ownership', async () => {
    const svc = makeOrdersService(deps);
    const o = await pendingOrder(svc);
    await svc.paymentConfirmed(o.id);
    await expect(svc.acceptOrder('intruder', o.id)).rejects.toMatchObject({ code: 'NOT_ORDER_OWNER' });
    await svc.acceptOrder('merch1', o.id);
    expect((await svc.getOrder({ userId: 'merch1', role: 'merchant' }, o.id)).state).toBe('MERCHANT_ACCEPTED');
    await svc.setPreparing('merch1', o.id);
    expect((await svc.getOrder({ userId: 'merch1', role: 'merchant' }, o.id)).state).toBe('PREPARING');
  });

  it('merchant reject records the reason and audits the transition', async () => {
    const svc = makeOrdersService(deps);
    const o = await pendingOrder(svc);
    await svc.paymentConfirmed(o.id);
    await svc.rejectOrder('merch1', o.id, 'sem ingredientes');
    const after = await svc.getOrder({ userId: 'merch1', role: 'merchant' }, o.id);
    expect(after.state).toBe('MERCHANT_REJECTED');
    expect(after.canceledReason).toBe('sem ingredientes');
    expect(deps._events.some((e) => e.event_type === 'merchant_reject')).toBe(true);
  });

  it('listMerchantOrders returns the owner orders filtered by state', async () => {
    const svc = makeOrdersService(deps);
    const o = await pendingOrder(svc);
    await svc.paymentConfirmed(o.id);
    const all = await svc.listMerchantOrders('merch1');
    expect(all.length).toBe(1);
    const accepted = await svc.listMerchantOrders('merch1', 'MERCHANT_ACCEPTED');
    expect(accepted.length).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/ordersService.test.ts -t "customer/merchant transitions"`
Expected: FAIL — `svc.cancelOrder is not a function`

- [ ] **Step 3: Add the methods**

In `apps/api/src/modules/orders/orders.service.ts`, add a private ownership helper next to `loadOrder` (inside `makeOrdersService`, same scope):

```ts
  async function ownEstablishmentOrThrow(ownerUserId: string, order: OrderRow): Promise<void> {
    if (!order.establishment_id) throw new AppError('NOT_ORDER_OWNER', 403, 'Not the order establishment owner');
    const est = await repo.getApprovedEstablishment(order.establishment_id);
    if (!est || est.owner_user_id !== ownerUserId) {
      throw new AppError('NOT_ORDER_OWNER', 403, 'Not the order establishment owner');
    }
  }
```

Then add these methods to the returned object, immediately BEFORE the `_internal` property (keep `_internal` last; put a comma after the previous method):

```ts
    async cancelOrder(
      customerId: string, orderId: string, reason: string,
      ctx: { ip: string | null; userAgent: string | null }
    ): Promise<void> {
      const o = await loadOrder(orderId);
      if (o.customer_id !== customerId) throw new AppError('NOT_ORDER_OWNER', 403, 'Not the order owner');
      await applyTransition(o, 'cancel', 'customer',
        { actorId: customerId, triggeredBy: 'api', ip: ctx.ip, userAgent: ctx.userAgent },
        { canceled_reason: reason });
    },

    async acceptOrder(ownerUserId: string, orderId: string): Promise<void> {
      const o = await loadOrder(orderId);
      await ownEstablishmentOrThrow(ownerUserId, o);
      await applyTransition(o, 'merchant_accept', 'merchant', { actorId: ownerUserId, triggeredBy: 'api' });
    },

    async rejectOrder(ownerUserId: string, orderId: string, reason: string): Promise<void> {
      const o = await loadOrder(orderId);
      await ownEstablishmentOrThrow(ownerUserId, o);
      await applyTransition(o, 'merchant_reject', 'merchant',
        { actorId: ownerUserId, triggeredBy: 'api' }, { canceled_reason: reason });
    },

    async setPreparing(ownerUserId: string, orderId: string): Promise<void> {
      const o = await loadOrder(orderId);
      await ownEstablishmentOrThrow(ownerUserId, o);
      await applyTransition(o, 'preparing', 'merchant', { actorId: ownerUserId, triggeredBy: 'api' });
    },

    async listMerchantOrders(ownerUserId: string, state?: string): Promise<OrderView[]> {
      const rows = await repo.listOrdersByEstablishmentOwner(ownerUserId, state);
      return Promise.all(rows.map((r) => viewOf(r)));
    },
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd apps/api && npx vitest run test/unit/ordersService.test.ts -t "customer/merchant transitions"`
Expected: PASS (5 tests). (Tests reference `svc.paymentConfirmed` which is added in Task 8 — the cases that call it will fail until Task 8. Expected to pass now: the cancel-from-PAYMENT_PENDING, cancel-non-owner, and listMerchantOrders-empty paths; cases that need `paymentConfirmed` close in Task 8.)

Run only the independent cases to confirm: `cd apps/api && npx vitest run test/unit/ordersService.test.ts -t "customer cancels from PAYMENT_PENDING"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/orders/orders.service.ts apps/api/test/unit/ordersService.test.ts
git commit -m "feat(#3): orders.service customer cancel + merchant accept/reject/preparing"
```

---

## Task 8: `orders.service.ts` — system hooks + expiry

**Files:**
- Modify: `apps/api/src/modules/orders/orders.service.ts`
- Modify: `apps/api/test/unit/ordersService.test.ts`

- [ ] **Step 1: Add the failing test**

Append to `apps/api/test/unit/ordersService.test.ts`:

```ts
describe('ordersService — system hooks + expiry', () => {
  let deps: ReturnType<typeof fakeOrdersDeps>;
  beforeEach(() => { deps = fakeOrdersDeps(); });

  async function flowTo(svc: ReturnType<typeof makeOrdersService>, stopAfter: string) {
    const o = await svc.createVerifiedOrder('cust1', { establishmentId: 'est1', items: [{ productId: 'p1', qty: 1 }] });
    if (stopAfter === 'PAYMENT_PENDING') return o;
    await svc.paymentConfirmed(o.id);
    if (stopAfter === 'AWAITING_MERCHANT_ACCEPT') return o;
    await svc.acceptOrder('merch1', o.id);
    await svc.setPreparing('merch1', o.id);
    await svc.seekCourier(o.id);
    await svc.courierAssigned(o.id, 'cour1');
    await svc.courierAtPickup(o.id);
    await svc.pickedUp(o.id);
    await svc.inDelivery(o.id);
    await svc.markDelivered(o.id);
    return o;
  }

  it('system hooks drive the verified happy path to DELIVERED with audit', async () => {
    const svc = makeOrdersService(deps);
    const o = await flowTo(svc, 'DELIVERED');
    const v = await svc.getOrder({ userId: 'op', role: 'operator' }, o.id);
    expect(v.state).toBe('DELIVERED');
    expect(v.deadlineKind).toBe('post_delivery');
    expect(deps._events.filter((e) => e.event_type === 'courier_assigned')[0].payload_json)
      .toEqual({ courierId: 'cour1' });
  });

  it('paymentFailed moves PAYMENT_PENDING -> PAYMENT_FAILED', async () => {
    const svc = makeOrdersService(deps);
    const o = await flowTo(svc, 'PAYMENT_PENDING');
    await svc.paymentFailed(o.id);
    expect((await svc.getOrder({ userId: 'op', role: 'operator' }, o.id)).state).toBe('PAYMENT_FAILED');
  });

  it('expireOrder on a due pix_initial deadline fails the payment', async () => {
    const svc = makeOrdersService(deps);
    const o = await flowTo(svc, 'PAYMENT_PENDING');
    // deadline is now+15min; advance the clock past it
    deps.now = () => new Date('2026-05-18T10:20:00Z');
    await svc.expireOrder(o.id);
    expect((await svc.getOrder({ userId: 'op', role: 'operator' }, o.id)).state).toBe('PAYMENT_FAILED');
  });

  it('expireOrder is a no-op when the deadline is not yet due', async () => {
    const svc = makeOrdersService(deps);
    const o = await flowTo(svc, 'PAYMENT_PENDING');
    await svc.expireOrder(o.id); // still 10:00, deadline 10:15
    expect((await svc.getOrder({ userId: 'op', role: 'operator' }, o.id)).state).toBe('PAYMENT_PENDING');
  });

  it('expireDue processes every order whose deadline has passed', async () => {
    const svc = makeOrdersService(deps);
    const a = await flowTo(svc, 'PAYMENT_PENDING');
    const b = await flowTo(svc, 'AWAITING_MERCHANT_ACCEPT'); // merchant_accept deadline +5min
    deps.now = () => new Date('2026-05-18T10:30:00Z');
    const res = await svc.expireDue();
    expect(res.processed).toBe(2);
    expect((await svc.getOrder({ userId: 'op', role: 'operator' }, a.id)).state).toBe('PAYMENT_FAILED');
    expect((await svc.getOrder({ userId: 'op', role: 'operator' }, b.id)).state).toBe('MERCHANT_TIMEOUT');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/ordersService.test.ts -t "system hooks"`
Expected: FAIL — `svc.paymentConfirmed is not a function`

- [ ] **Step 3: Add the methods**

In `apps/api/src/modules/orders/orders.service.ts`, add these methods to the returned object, immediately BEFORE `_internal`:

```ts
    async paymentConfirmed(orderId: string): Promise<void> {
      const o = await loadOrder(orderId);
      await applyTransition(o, 'payment_confirmed', 'system', { actorId: null, triggeredBy: 'hook' });
    },
    async paymentFailed(orderId: string): Promise<void> {
      const o = await loadOrder(orderId);
      await applyTransition(o, 'payment_failed', 'system', { actorId: null, triggeredBy: 'hook' });
    },
    async seekCourier(orderId: string): Promise<void> {
      const o = await loadOrder(orderId);
      await applyTransition(o, 'seek_courier', 'system', { actorId: null, triggeredBy: 'hook' });
    },
    async courierAssigned(orderId: string, courierId: string): Promise<void> {
      const o = await loadOrder(orderId);
      await applyTransition(o, 'courier_assigned', 'system',
        { actorId: courierId, triggeredBy: 'hook', payload: { courierId } });
    },
    async courierAtPickup(orderId: string): Promise<void> {
      const o = await loadOrder(orderId);
      await applyTransition(o, 'courier_at_pickup', 'courier', { actorId: null, triggeredBy: 'hook' });
    },
    async pickedUp(orderId: string): Promise<void> {
      const o = await loadOrder(orderId);
      await applyTransition(o, 'picked_up', 'courier', { actorId: null, triggeredBy: 'hook' });
    },
    async inDelivery(orderId: string): Promise<void> {
      const o = await loadOrder(orderId);
      await applyTransition(o, 'in_delivery', 'courier', { actorId: null, triggeredBy: 'hook' });
    },
    async markDelivered(orderId: string): Promise<void> {
      const o = await loadOrder(orderId);
      await applyTransition(o, 'delivered', 'courier', { actorId: null, triggeredBy: 'hook' });
    },

    async expireOrder(orderId: string): Promise<void> {
      const o = await loadOrder(orderId);
      if (!isExpired(o.deadline_at, now())) return;
      const kind = o.deadline_kind as DeadlineKind | null;
      if (!kind) return;
      const action = EXPIRY_ACTION[kind];
      if (action.event === 'delivery_confirm_timeout') {
        // no state change; append an audit alert only (cap. 10.2)
        await repo.appendEvent({
          order_id: o.id, event_type: 'delivery_confirm_timeout',
          from_state: o.state, to_state: o.state, actor_type: 'system',
          actor_id: null, triggered_by: 'expiry', payload_json: null,
          ip_address: null, user_agent: null
        });
        await repo.updateOrder(o.id, { deadline_at: null, deadline_kind: null });
        return;
      }
      await applyTransition(o, action.event, action.actor, { actorId: null, triggeredBy: 'expiry' });
    },

    async expireDue(): Promise<{ processed: number }> {
      const due = await repo.listDueOrders(now().toISOString());
      let processed = 0;
      for (const row of due) {
        const fresh = await repo.getOrderById(row.id);
        if (!fresh || !isExpired(fresh.deadline_at, now())) continue;
        const kind = fresh.deadline_kind as DeadlineKind | null;
        if (!kind) continue;
        const action = EXPIRY_ACTION[kind];
        if (action.event === 'delivery_confirm_timeout') {
          await repo.appendEvent({
            order_id: fresh.id, event_type: 'delivery_confirm_timeout',
            from_state: fresh.state, to_state: fresh.state, actor_type: 'system',
            actor_id: null, triggered_by: 'expiry', payload_json: null,
            ip_address: null, user_agent: null
          });
          await repo.updateOrder(fresh.id, { deadline_at: null, deadline_kind: null });
        } else {
          await applyTransition(fresh, action.event, action.actor, { actorId: null, triggeredBy: 'expiry' });
        }
        processed++;
      }
      return { processed };
    },
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd apps/api && npx vitest run test/unit/ordersService.test.ts`
Expected: PASS (entire file — create+read 5, customer/merchant 5, system hooks 5 = 15)
Run: `cd apps/api && npx tsc -p tsconfig.json --noEmit`
Expected: exit 0

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/orders/orders.service.ts apps/api/test/unit/ordersService.test.ts
git commit -m "feat(#3): orders.service system hooks + expiry (deferred actuators)"
```

---

## Task 9: `orders.routes.ts` + register in `app.ts`

**Files:**
- Create: `apps/api/src/modules/orders/orders.routes.ts`
- Modify: `apps/api/src/http/app.ts`
- Test: `apps/api/test/integration/ordersRoutes.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/integration/ordersRoutes.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { ordersRouter } from '../../src/modules/orders/orders.routes.js';
import { errorMiddleware } from '../../src/http/middleware/error.js';
import { AppError } from '../../src/errors/AppError.js';

function makeApp(over: Record<string, unknown> = {}, role = 'operator', userId = 'u1') {
  const svc = {
    createVerifiedOrder: async () => ({ id: 'o1', state: 'PAYMENT_PENDING', items: [] }),
    listMine: async () => [{ id: 'o1' }],
    getOrder: async () => ({ id: 'o1', state: 'PAYMENT_PENDING' }),
    cancelOrder: async () => {},
    listMerchantOrders: async () => [{ id: 'o1' }],
    acceptOrder: async () => {},
    rejectOrder: async () => {},
    setPreparing: async () => {},
    paymentConfirmed: async () => {},
    expireOrder: async () => {},
    expireDue: async () => ({ processed: 0 }),
    ...over
  } as never;
  const app = express();
  app.use(express.json());
  app.use('/orders-api', ordersRouter({
    service: svc, accessSecret: 'x'.repeat(20),
    lookupRole: async () => role, authedUserId: userId
  }));
  app.use(errorMiddleware);
  return app;
}

describe('orders routes', () => {
  it('POST /orders validates the body', async () => {
    const res = await request(makeApp()).post('/orders-api/orders').send({ items: [] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });
  it('POST /orders with a valid body returns 201', async () => {
    const res = await request(makeApp()).post('/orders-api/orders')
      .send({ establishmentId: '11111111-1111-1111-1111-111111111111',
              items: [{ productId: '22222222-2222-2222-2222-222222222222', qty: 1 }] });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe('o1');
  });
  it('GET /orders/mine returns the caller orders', async () => {
    const res = await request(makeApp()).get('/orders-api/orders/mine');
    expect(res.status).toBe(200);
    expect(res.body[0].id).toBe('o1');
  });
  it('cancel surfaces INVALID_STATE as 409', async () => {
    const app = makeApp({ cancelOrder: async () => { throw new AppError('INVALID_STATE', 409, 'too late'); } });
    const res = await request(app).post('/orders-api/orders/o1/cancel').send({ reason: 'x' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INVALID_STATE');
  });
  it('operator-only hook passes through the operator gate', async () => {
    const res = await request(makeApp()).post('/orders-api/orders/o1/payment-confirmed').send({});
    expect(res.status).toBe(200);
  });
  it('operator-only hook is blocked for non-operators', async () => {
    const app2 = express();
    app2.use(express.json());
    app2.use('/o', ordersRouter({
      service: { paymentConfirmed: async () => {} } as never,
      accessSecret: 'x'.repeat(20), lookupRole: async () => 'customer', authedUserId: 'u1'
    }));
    app2.use(errorMiddleware);
    const res = await request(app2).post('/o/orders/o1/payment-confirmed').send({});
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN_ROLE');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/integration/ordersRoutes.test.ts`
Expected: FAIL — cannot find module `orders.routes.js`

- [ ] **Step 3: Write the router**

Create `apps/api/src/modules/orders/orders.routes.ts`:

```ts
import { Router, type RequestHandler } from 'express';
import { CreateOrderRequest, CancelOrderRequest, RejectOrderRequest, CourierAssignedRequest } from '@levo/shared';
import { AppError } from '../../errors/AppError.js';
import { makeOrdersService } from './orders.service.js';
import { ordersRepo } from './orders.repository.js';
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

export interface OrdersRouterOpts {
  service: ReturnType<typeof makeOrdersService>;
  accessSecret: string;
  lookupRole: (userId: string) => Promise<string | null>;
  authedUserId?: string;
}

export function ordersRouter(opts?: Partial<OrdersRouterOpts>): Router {
  const service = opts?.service ?? makeOrdersService({ repo: ordersRepo, now: () => new Date() });
  const accessSecret = opts?.accessSecret ?? env.JWT_ACCESS_SECRET;
  // Role lookup: injected in tests; in prod resolve via catalogRepo.getUserRole
  // (same source #2 uses for the operator gate). Single binding, no dead code.
  const resolveRole: (userId: string) => Promise<string | null> =
    opts?.lookupRole ?? (async (userId: string) => {
      const { catalogRepo } = await import('../catalog/catalog.repository.js');
      return catalogRepo.getUserRole(userId);
    });
  const auth: RequestHandler = opts?.authedUserId
    ? (req, _res, next) => { (req as unknown as { userId: string }).userId = opts.authedUserId!; next(); }
    : requireAuth(accessSecret);
  const operator = requireRole('operator', resolveRole);

  const r = Router();

  // ---- Customer ----
  r.post('/orders', auth, validate(CreateOrderRequest), async (req, res, next) => {
    try { res.status(201).json(await service.createVerifiedOrder(uid(req), req.body)); }
    catch (e) { next(e); }
  });
  r.get('/orders/mine', auth, async (req, res, next) => {
    try { res.json(await service.listMine(uid(req))); }
    catch (e) { next(e); }
  });
  r.get('/orders/:id', auth, async (req, res, next) => {
    try {
      const role = await resolveRole(uid(req)) ?? 'customer';
      res.json(await service.getOrder({ userId: uid(req), role }, req.params.id as string));
    } catch (e) { next(e); }
  });
  r.post('/orders/:id/cancel', auth, validate(CancelOrderRequest), async (req, res, next) => {
    try {
      await service.cancelOrder(uid(req), req.params.id as string, req.body.reason,
        { ip: req.ip ?? null, userAgent: req.header('user-agent') ?? null });
      res.json({ status: 'ok' });
    } catch (e) { next(e); }
  });

  // ---- Merchant ----
  r.get('/merchant/orders', auth, async (req, res, next) => {
    try {
      const state = typeof req.query.state === 'string' ? req.query.state : undefined;
      res.json(await service.listMerchantOrders(uid(req), state));
    } catch (e) { next(e); }
  });
  r.post('/orders/:id/accept', auth, async (req, res, next) => {
    try { await service.acceptOrder(uid(req), req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/reject', auth, validate(RejectOrderRequest), async (req, res, next) => {
    try { await service.rejectOrder(uid(req), req.params.id as string, req.body.reason); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/preparing', auth, async (req, res, next) => {
    try { await service.setPreparing(uid(req), req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });

  // ---- System / operator (stand-in for #4/#6/#10) ----
  const op: RequestHandler[] = [auth, operator];
  r.post('/orders/:id/payment-confirmed', ...op, async (req, res, next) => {
    try { await service.paymentConfirmed(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/payment-failed', ...op, async (req, res, next) => {
    try { await service.paymentFailed(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/seek-courier', ...op, async (req, res, next) => {
    try { await service.seekCourier(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/courier-assigned', ...op, validate(CourierAssignedRequest), async (req, res, next) => {
    try { await service.courierAssigned(req.params.id as string, req.body.courierId); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/courier-at-pickup', ...op, async (req, res, next) => {
    try { await service.courierAtPickup(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/picked-up', ...op, async (req, res, next) => {
    try { await service.pickedUp(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/in-delivery', ...op, async (req, res, next) => {
    try { await service.inDelivery(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/delivered', ...op, async (req, res, next) => {
    try { await service.markDelivered(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/expire', ...op, async (req, res, next) => {
    try { await service.expireOrder(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/expire-due', ...op, async (_req, res, next) => {
    try { res.json(await service.expireDue()); }
    catch (e) { next(e); }
  });

  return r;
}
```

> Route ordering note: `r.post('/orders/expire-due', ...)` must be registered as written (Express matches `/orders/expire-due` before `/orders/:id/*` only if there is no conflicting `/orders/:id` POST; there is none — `:id` POST routes are `/orders/:id/<action>`, so `/orders/expire-due` is unambiguous). Keep `/orders/expire-due` exactly as the last system route as shown.

- [ ] **Step 4: Register the router in `app.ts`**

Modify `apps/api/src/http/app.ts`:
Add after the `catalogRouter` import:

```ts
import { ordersRouter } from '../modules/orders/orders.routes.js';
```

Add directly after the `app.use('/catalog-api', catalogRouter());` line:

```ts
  app.use('/orders-api', ordersRouter());
```

(CORS already allows GET/POST/PUT/PATCH/DELETE/OPTIONS from #2 — no CORS change needed.)

- [ ] **Step 5: Run tests to verify they pass**

Run: `cd apps/api && npx vitest run test/integration/ordersRoutes.test.ts`
Expected: PASS (6 tests)
Run: `cd apps/api && npx tsc -p tsconfig.json --noEmit`
Expected: exit 0
Run: `cd apps/api && npx vitest run test/unit test/integration/requireRole.test.ts test/integration/catalogRoutes.test.ts`
Expected: all green (no regression to #0/#1/#2)

- [ ] **Step 6: Commit**

```bash
git add apps/api/src/modules/orders/orders.routes.ts apps/api/src/http/app.ts apps/api/test/integration/ordersRoutes.test.ts
git commit -m "feat(#3): orders.routes + app.ts registration (injectable, fake-tested)"
```

---

## Task 10: Deferred live integration suite

**Files:**
- Create: `apps/api/test/integration/orders.test.ts`

> Exercises real repos against hosted Supabase. Fails on the placeholder host by design (deferred). Must compile.

- [ ] **Step 1: Write the deferred suite**

Create `apps/api/test/integration/orders.test.ts`:

```ts
import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/http/app.js';
import { db } from '../../src/db/supabase.js';

const app = createApp();
const email = `ord_${crypto.randomUUID()}@levo.test`;
let orderId: string | null = null;

afterAll(async () => {
  if (orderId) await db.from('orders').delete().eq('id', orderId);
  await db.from('users').delete().eq('email', email);
});

describe('orders flow (e2e against hosted Supabase) — deferred', () => {
  it('register -> create verified order -> payment-confirmed -> accept -> preparing', async () => {
    const reg = await request(app).post('/auth/register')
      .send({ email, password: 'password1', fullName: 'Ord' });
    expect(reg.status).toBe(201);

    const { data: user } = await db.from('users').select('id').eq('email', email).single();
    const { data: codeRow } = await db.from('email_verification_codes')
      .select('code').eq('user_id', user!.id).single();
    await request(app).post('/auth/verify-email').send({ email, code: codeRow!.code });
    const login = await request(app).post('/auth/login').send({ email, password: 'password1' });
    const token = login.body.accessToken as string;

    const { data: est } = await db.from('establishments')
      .select('id').eq('status', 'approved').limit(1).single();
    const { data: prod } = await db.from('products')
      .select('id').eq('establishment_id', est!.id).eq('active', true).limit(1).single();

    const create = await request(app).post('/orders-api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ establishmentId: est!.id, items: [{ productId: prod!.id, qty: 1 }] });
    expect(create.status).toBe(201);
    orderId = create.body.id;
    expect(create.body.state).toBe('PAYMENT_PENDING');

    await db.from('users').update({ role: 'operator' }).eq('id', user!.id);
    const pay = await request(app).post(`/orders-api/orders/${orderId}/payment-confirmed`)
      .set('Authorization', `Bearer ${token}`).send({});
    expect(pay.status).toBe(200);

    const accept = await request(app).post(`/orders-api/orders/${orderId}/accept`)
      .set('Authorization', `Bearer ${token}`).send({});
    expect(accept.status).toBe(200);
  });
});
```

- [ ] **Step 2: Verify it compiles (does not run live)**

Run: `cd apps/api && npx tsc -p tsconfig.json --noEmit`
Expected: exit 0
Run: `cd apps/api && npx vitest run test/integration/orders.test.ts`
Expected: fails/times-out on the placeholder Supabase host — deferred, not a code defect. Report the failure mode.

- [ ] **Step 3: Commit**

```bash
git add apps/api/test/integration/orders.test.ts
git commit -m "test(#3): deferred live orders e2e suite (fails on placeholder Supabase by design)"
```

---

## Task 11: Frontend `orders-api.js`

**Files:**
- Create: `apps/web/src/lib/orders-api.js`
- Test: `apps/web/src/lib/orders-api.test.js`

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/lib/orders-api.test.js`:

```js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as api from './api.js';
import * as store from './auth-store.js';
import { createOrder, getOrder, listMyOrders, cancelOrder, listMerchantOrders, acceptOrder } from './orders-api.js';

describe('orders-api', () => {
  beforeEach(() => { vi.restoreAllMocks(); vi.spyOn(store, 'getAccess').mockReturnValue('AT'); });

  it('createOrder posts the body with the access token', async () => {
    const spy = vi.spyOn(api, 'apiPost').mockResolvedValue({ id: 'o1' });
    await createOrder({ establishmentId: 'e1', items: [{ productId: 'p1', qty: 2 }] });
    expect(spy).toHaveBeenCalledWith('/orders-api/orders',
      { establishmentId: 'e1', items: [{ productId: 'p1', qty: 2 }] }, { accessToken: 'AT' });
  });
  it('getOrder hits the detail endpoint with auth', async () => {
    const spy = vi.spyOn(api, 'apiGet').mockResolvedValue({ id: 'o1' });
    await getOrder('o1');
    expect(spy).toHaveBeenCalledWith('/orders-api/orders/o1', { accessToken: 'AT' });
  });
  it('listMyOrders and listMerchantOrders hit their endpoints', async () => {
    const spy = vi.spyOn(api, 'apiGet').mockResolvedValue([]);
    await listMyOrders();
    expect(spy).toHaveBeenCalledWith('/orders-api/orders/mine', { accessToken: 'AT' });
    await listMerchantOrders('PREPARING');
    expect(spy).toHaveBeenCalledWith('/orders-api/merchant/orders?state=PREPARING', { accessToken: 'AT' });
  });
  it('cancelOrder and acceptOrder post to their action paths', async () => {
    const spy = vi.spyOn(api, 'apiPost').mockResolvedValue({ status: 'ok' });
    await cancelOrder('o1', 'mudei de ideia');
    expect(spy).toHaveBeenCalledWith('/orders-api/orders/o1/cancel', { reason: 'mudei de ideia' }, { accessToken: 'AT' });
    await acceptOrder('o1');
    expect(spy).toHaveBeenCalledWith('/orders-api/orders/o1/accept', {}, { accessToken: 'AT' });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/web && npx vitest run src/lib/orders-api.test.js`
Expected: FAIL — cannot resolve `./orders-api.js`

- [ ] **Step 3: Write the client**

Create `apps/web/src/lib/orders-api.js`:

```js
import { apiGet, apiPost } from './api.js';
import { withAuthRetry } from './auth-store.js';
import { getAccess } from './auth-store.js';

export function createOrder(body) {
  return withAuthRetry(() => apiPost('/orders-api/orders', body, { accessToken: getAccess() }));
}
export function listMyOrders() {
  return withAuthRetry(() => apiGet('/orders-api/orders/mine', { accessToken: getAccess() }));
}
export function getOrder(id) {
  return withAuthRetry(() => apiGet(`/orders-api/orders/${id}`, { accessToken: getAccess() }));
}
export function cancelOrder(id, reason) {
  return withAuthRetry(() => apiPost(`/orders-api/orders/${id}/cancel`, { reason }, { accessToken: getAccess() }));
}
export function listMerchantOrders(state) {
  const qs = state ? `?state=${encodeURIComponent(state)}` : '';
  return withAuthRetry(() => apiGet(`/orders-api/merchant/orders${qs}`, { accessToken: getAccess() }));
}
export function acceptOrder(id) {
  return withAuthRetry(() => apiPost(`/orders-api/orders/${id}/accept`, {}, { accessToken: getAccess() }));
}
export function rejectOrder(id, reason) {
  return withAuthRetry(() => apiPost(`/orders-api/orders/${id}/reject`, { reason }, { accessToken: getAccess() }));
}
export function setPreparing(id) {
  return withAuthRetry(() => apiPost(`/orders-api/orders/${id}/preparing`, {}, { accessToken: getAccess() }));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd apps/web && npx vitest run src/lib/orders-api.test.js`
Expected: PASS (4 tests)
Run: `cd apps/web && npx vitest run`
Expected: whole web suite green (api, auth-store, catalog-api, partner-wiring, shopping-wiring, orders-api)

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/lib/orders-api.js apps/web/src/lib/orders-api.test.js
git commit -m "feat(#3): frontend orders-api client"
```

---

## Task 12: Wire customer checkout/tracking screens

**Files:**
- Modify: `apps/web/src/screens/Checkout.jsx` (`ScreenCart`, `ScreenCheckout`, `ScreenSuccess`)
- Modify: `apps/web/src/screens/Tracking.jsx` (`ScreenMap`, `ScreenDelivered`)
- Modify: `apps/web/src/screens/TrackingPlus.jsx` (`ScreenOrderDetail`, `ScreenCancelOrder`)
- Test: `apps/web/src/screens/orders-wiring.test.jsx`

Follow the exact #2 wiring pattern (named export; aliased `useState`/`useEffect`; local `busy`/`err` state; never crash on API failure — static fallback + non-blocking message; preserve layout/PT copy; `window.__levoOrderId` relay seam, consistent with `__levoEstId`/`__levoProductId`).

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/screens/orders-wiring.test.jsx`:

```jsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import * as orders from '../lib/orders-api.js';
import { ScreenCart } from './Checkout.jsx';
import { ScreenOrderDetail } from './TrackingPlus.jsx';

describe('ScreenCart wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); });

  it('creates an order then advances; sets window.__levoOrderId', async () => {
    vi.spyOn(orders, 'createOrder').mockResolvedValue({ id: 'o1', state: 'PAYMENT_PENDING' });
    const onContinue = vi.fn();
    render(<ScreenCart onContinue={onContinue} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('cart-checkout'));
    await waitFor(() => expect(onContinue).toHaveBeenCalled());
    expect(orders.createOrder).toHaveBeenCalled();
    expect(window.__levoOrderId).toBe('o1');
  });

  it('shows the API error and does not crash on failure', async () => {
    vi.spyOn(orders, 'createOrder').mockRejectedValue(
      Object.assign(new Error('Estabelecimento indisponível'), { code: 'ESTABLISHMENT_NOT_FOUND' }));
    render(<ScreenCart onContinue={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('cart-checkout'));
    await waitFor(() =>
      expect(screen.getByTestId('cart-error').textContent).toContain('Estabelecimento indisponível'));
  });
});

describe('ScreenOrderDetail wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); window.__levoOrderId = 'o1'; });

  it('loads the order and renders its state', async () => {
    vi.spyOn(orders, 'getOrder').mockResolvedValue({
      id: 'o1', state: 'PAYMENT_PENDING', items: [], totalCents: 9800, deliveryCode: '1234'
    });
    render(<ScreenOrderDetail onContinue={() => {}} onBack={() => {}} />);
    await waitFor(() => expect(screen.getByTestId('orderdetail-loaded')).toBeTruthy());
    expect(screen.getByText(/PAYMENT_PENDING/)).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/web && npx vitest run src/screens/orders-wiring.test.jsx`
Expected: FAIL — `ScreenCart`/`ScreenOrderDetail` not exported / no testids

- [ ] **Step 3: Wire `ScreenCart` (Checkout.jsx)**

In `apps/web/src/screens/Checkout.jsx` add imports after the existing imports:

```jsx
import { useState as useOrdState, useEffect as useOrdEffect } from 'react';
import { createOrder, getOrder } from '../lib/orders-api.js';
```

At the top of `ScreenCart`'s body:

```jsx
  const [cartEstId, setCartEstId] = useOrdState(
    (typeof window !== 'undefined' && window.__levoEstId) || null);
  const [cartItems, setCartItems] = useOrdState(
    (typeof window !== 'undefined' && window.__levoCart) || []);
  const [cartBusy, setCartBusy] = useOrdState(false);
  const [cartErr, setCartErr] = useOrdState('');

  async function handleCheckout() {
    setCartBusy(true); setCartErr('');
    try {
      if (!cartEstId || cartItems.length === 0) throw new Error('Carrinho vazio');
      const order = await createOrder({ establishmentId: cartEstId, items: cartItems });
      if (typeof window !== 'undefined') window.__levoOrderId = order.id;
      onContinue();
    } catch (e) {
      setCartErr(e && e.message ? e.message : 'Falha de conexão');
    } finally {
      setCartBusy(false);
    }
  }
```

Bind the screen's primary "ir para pagamento / finalizar" button to `handleCheckout` with `data-testid="cart-checkout"` and `disabled={cartBusy}`; add `{cartErr ? <p data-testid="cart-error" style={{ color: 'var(--danger)', fontSize: 13, margin: '8px 0 0' }}>{cartErr}</p> : null}` near it. Keep the existing cart layout/PT copy; the cart line items still render from whatever the screen already shows (this wiring reads `window.__levoCart`/`window.__levoEstId` set upstream by the catalog screens; if absent, the button surfaces "Carrinho vazio" without crashing). Make `ScreenCart` a named export (remove it from any trailing `export {}` to avoid a double-export, exactly as done for #2 screens; keep `index.js` resolving).

- [ ] **Step 4: Wire `ScreenCheckout`/`ScreenSuccess` (Checkout.jsx)**

At the top of `ScreenCheckout`'s body:

```jsx
  const [coOrder, setCoOrder] = useOrdState(null);
  useOrdEffect(() => {
    let alive = true;
    const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
    if (!id) return;
    getOrder(id).then((o) => { if (alive) setCoOrder(o); }).catch(() => {});
    return () => { alive = false; };
  }, []);
```

When `coOrder` is present, show its `state` (e.g., a line `Status: {coOrder.state}` — PT label "Aguardando pagamento" when `state === 'PAYMENT_PENDING'`) and `totalCents` formatted `R$ ${(coOrder.totalCents/100).toFixed(2)}`; otherwise keep the existing static layout. Add `data-testid="checkout-loaded"` on the container rendered once an effect tick has run (render when `coOrder !== null` OR after mount — use a simple `const [tick,setTick]=useOrdState(false)` set in the effect; gate the testid container on `tick`). Apply the same minimal pattern to `ScreenSuccess` (read `window.__levoOrderId`, `getOrder`, show `deliveryCode` if present). Make both named exports.

- [ ] **Step 5: Wire `ScreenMap`/`ScreenDelivered` (Tracking.jsx) and `ScreenOrderDetail`/`ScreenCancelOrder` (TrackingPlus.jsx)**

In `apps/web/src/screens/Tracking.jsx` add:

```jsx
import { useState as useTrkState, useEffect as useTrkEffect } from 'react';
import { getOrder } from '../lib/orders-api.js';
```

At the top of `ScreenMap`'s body (and identically `ScreenDelivered`):

```jsx
  const [trkOrder, setTrkOrder] = useTrkState(null);
  useTrkEffect(() => {
    let alive = true;
    const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
    if (!id) return;
    getOrder(id).then((o) => { if (alive) setTrkOrder(o); }).catch(() => {});
    return () => { alive = false; };
  }, []);
```

When `trkOrder` is present, render `Status: {trkOrder.state}` somewhere in the existing layout (no live courier map — that's #6); otherwise keep static. Make both named exports.

In `apps/web/src/screens/TrackingPlus.jsx` add:

```jsx
import { useState as useTpState, useEffect as useTpEffect } from 'react';
import { getOrder, cancelOrder } from '../lib/orders-api.js';
```

`ScreenOrderDetail` body top:

```jsx
  const [odOrder, setOdOrder] = useTpState(null);
  const [odErr, setOdErr] = useTpState('');
  const [odTick, setOdTick] = useTpState(false);
  useTpEffect(() => {
    let alive = true;
    const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
    setOdTick(true);
    if (!id) return;
    getOrder(id)
      .then((o) => { if (alive) setOdOrder(o); })
      .catch((e) => { if (alive) setOdErr(e && e.message ? e.message : 'Falha de conexão'); });
    return () => { alive = false; };
  }, []);
```

Render, inside the existing layout, `data-testid="orderdetail-loaded"` on a container shown when `odTick` is true; when `odOrder` present show its `state` (a node containing the literal state string, e.g. `<span>{odOrder.state}</span>`), items and `deliveryCode`; `{odErr ? <p data-testid="orderdetail-error">{odErr}</p> : null}`. Otherwise keep static. `ScreenCancelOrder` body top:

```jsx
  const [coBusy, setCoBusy] = useTpState(false);
  const [coMsg, setCoMsg] = useTpState('');
  async function handleCancel() {
    setCoBusy(true); setCoMsg('');
    try {
      const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
      if (!id) throw new Error('Pedido não encontrado');
      await cancelOrder(id, 'Cancelado pelo cliente');
      onContinue();
    } catch (e) { setCoMsg(e && e.message ? e.message : 'Falha de conexão'); }
    finally { setCoBusy(false); }
  }
```

Bind the screen's confirm-cancel button to `handleCancel` with `data-testid="cancelorder-confirm"` and `disabled={coBusy}`; add `{coMsg ? <p data-testid="cancelorder-msg">{coMsg}</p> : null}`. Make `ScreenOrderDetail`/`ScreenCancelOrder` named exports.

- [ ] **Step 6: Run tests to verify they pass**

Run: `cd apps/web && npx vitest run src/screens/orders-wiring.test.jsx`
Expected: PASS (3 tests)
Run: `cd apps/web && npx vitest run`
Expected: whole web suite green (lib + partner-wiring + shopping-wiring + orders-wiring)

- [ ] **Step 7: Commit**

```bash
git add apps/web/src/screens/Checkout.jsx apps/web/src/screens/Tracking.jsx apps/web/src/screens/TrackingPlus.jsx apps/web/src/screens/orders-wiring.test.jsx
git commit -m "feat(#3): wire customer checkout/tracking screens to orders API"
```

---

## Task 13: Wire merchant order screens

**Files:**
- Modify: `apps/web/src/screens/Partner.jsx` (`ScreenPartnerOrders`, `ScreenPartnerOrder`)
- Test: `apps/web/src/screens/partner-orders-wiring.test.jsx`

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/screens/partner-orders-wiring.test.jsx`:

```jsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import * as orders from '../lib/orders-api.js';
import { ScreenPartnerOrders, ScreenPartnerOrder } from './Partner.jsx';

describe('ScreenPartnerOrders wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); });

  it('lists merchant orders from the API', async () => {
    vi.spyOn(orders, 'listMerchantOrders').mockResolvedValue([
      { id: 'o1', state: 'AWAITING_MERCHANT_ACCEPT', totalCents: 9800 }
    ]);
    render(<ScreenPartnerOrders onContinue={() => {}} onBack={() => {}} />);
    await waitFor(() => expect(screen.getByTestId('partnerorders-loaded')).toBeTruthy());
  });

  it('does not crash when the API fails', async () => {
    vi.spyOn(orders, 'listMerchantOrders').mockRejectedValue(new Error('offline'));
    render(<ScreenPartnerOrders onContinue={() => {}} onBack={() => {}} />);
    await waitFor(() => expect(screen.getByTestId('partnerorders-loaded')).toBeTruthy());
  });
});

describe('ScreenPartnerOrder wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); window.__levoOrderId = 'o1'; });

  it('accept calls the API then advances', async () => {
    vi.spyOn(orders, 'getOrder').mockResolvedValue({ id: 'o1', state: 'AWAITING_MERCHANT_ACCEPT', items: [] });
    vi.spyOn(orders, 'acceptOrder').mockResolvedValue({ status: 'ok' });
    const onContinue = vi.fn();
    render(<ScreenPartnerOrder onContinue={onContinue} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('partnerorder-accept'));
    await waitFor(() => expect(orders.acceptOrder).toHaveBeenCalledWith('o1'));
    await waitFor(() => expect(onContinue).toHaveBeenCalled());
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/web && npx vitest run src/screens/partner-orders-wiring.test.jsx`
Expected: FAIL — `ScreenPartnerOrders`/`ScreenPartnerOrder` not exported / no testids

- [ ] **Step 3: Wire `ScreenPartnerOrders`**

In `apps/web/src/screens/Partner.jsx` add imports after the existing imports:

```jsx
import { useState as usePoState, useEffect as usePoEffect } from 'react';
import { listMerchantOrders, getOrder, acceptOrder, rejectOrder, setPreparing } from '../lib/orders-api.js';
```

At the top of `ScreenPartnerOrders`'s body:

```jsx
  const [poList, setPoList] = usePoState(null);
  usePoEffect(() => {
    let alive = true;
    listMerchantOrders()
      .then((l) => { if (alive) setPoList(Array.isArray(l) ? l : []); })
      .catch(() => { if (alive) setPoList([]); });
    return () => { alive = false; };
  }, []);
```

Render a container with `data-testid="partnerorders-loaded"` whenever `poList !== null`; inside it, when `poList.length > 0` map orders to the screen's existing order-row markup (use `o.state`, `o.totalCents`); when empty keep the existing static placeholder list (offline fallback). On a row click set `window.__levoOrderId = o.id;` before the existing `onContinue(...)`. Make `ScreenPartnerOrders` a named export.

- [ ] **Step 4: Wire `ScreenPartnerOrder`**

At the top of `ScreenPartnerOrder`'s body:

```jsx
  const [poOrder, setPoOrder] = usePoState(null);
  const [poMsg, setPoMsg] = usePoState('');
  usePoEffect(() => {
    let alive = true;
    const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
    if (!id) return;
    getOrder(id).then((o) => { if (alive) setPoOrder(o); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  async function poAct(fn) {
    setPoMsg('');
    const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
    if (!id) { setPoMsg('Pedido não encontrado'); return; }
    try { await fn(id); onContinue(); }
    catch (e) { setPoMsg(e && e.message ? e.message : 'Falha de conexão'); }
  }
```

When `poOrder` present, render its `state`/items in the existing layout. Bind the existing accept/reject/preparing controls:
- accept button → `onClick={() => poAct((id) => acceptOrder(id))}` with `data-testid="partnerorder-accept"`
- reject button → `onClick={() => poAct((id) => rejectOrder(id, 'Recusado pelo estabelecimento'))}` with `data-testid="partnerorder-reject"`
- preparing button → `onClick={() => poAct((id) => setPreparing(id))}` with `data-testid="partnerorder-preparing"`
Add `{poMsg ? <p data-testid="partnerorder-msg">{poMsg}</p> : null}`. If the screen lacks distinct reject/preparing controls, bind whichever single primary action exists to accept and keep the handler available for the others (note the choice). Make `ScreenPartnerOrder` a named export.

- [ ] **Step 5: Run tests to verify they pass**

Run: `cd apps/web && npx vitest run src/screens/partner-orders-wiring.test.jsx`
Expected: PASS (3 tests)
Run: `cd apps/web && npx vitest run`
Expected: whole web suite green
Run: `cd apps/api && npx vitest run test/unit test/integration/requireRole.test.ts test/integration/catalogRoutes.test.ts test/integration/ordersRoutes.test.ts`
Expected: all green (no backend regression)

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/screens/Partner.jsx apps/web/src/screens/partner-orders-wiring.test.jsx
git commit -m "feat(#3): wire merchant order screens to orders API"
```

---

## Final Verification (controller, after Task 13)

- [ ] `cd apps/api && npm run build` → exit 0
- [ ] `cd apps/api && npx vitest run test/unit test/integration/requireRole.test.ts test/integration/catalogRoutes.test.ts test/integration/ordersRoutes.test.ts` → all green
- [ ] `cd apps/api && npx vitest run` → only red = deferred env suites (`auth.test.ts`, `catalog.test.ts`, `orders.test.ts`, `health.test.ts`) — report as deferred-not-defect
- [ ] `cd packages/shared && npx vitest run` → green (auth + catalog + orders DTOs)
- [ ] `cd apps/web && npx vitest run` → green (lib + partner-wiring + shopping-wiring + orders-wiring + partner-orders-wiring)
- [ ] Dispatch the final holistic code reviewer for the whole #3 implementation
- [ ] Then: superpowers:finishing-a-development-branch

**Honest status to report:** #3 code-complete and unit/fake-verified. Live Supabase verification (apply `0004_orders.sql`, real create→hooks→accept→…→complete + expiry round-trip, FE↔BE) remains **deferred** per `[[backend-build-cadence]]` until the user provisions Supabase. Carries forward `[[subsystem2-followups]]` (PATCH/DELETE client gap) — unchanged, no #3 screen needs them.

---

## Self-Review

**Spec coverage:** §3 architecture → Tasks 5/6/9; §4 state machine → Task 3 (engine) reusing `orderState.ts` (plan decision recorded in header); §4.1 edge table → Task 3 `EDGES` (every row present); §4.2 freeform-no-edges → Task 3 test; §5 data model → Task 1; §6 verified creation → Task 6; §7 transition service → Task 6 `applyTransition` + Tasks 7/8; §8 authorization → Tasks 6 (`getOrder` visibility), 7 (`ownEstablishmentOrThrow`), 9 (`requireRole('operator')`); §9 timeouts → Task 4 (`isExpired`/`deadlineForState`/`EXPIRY_ACTION`) + Task 8 (`expireOrder`/`expireDue`, `delivery_confirm` no-state alert); §10 endpoints → Task 9 (all rows; GET/POST-only so no aliases); §11 frontend wiring → Tasks 11/12/13; §12 error model → Task 2 (codes) applied across 3/6–9; §13 testing → every task TDD; §14 out-of-scope → hooks/`delivery_confirm` reserved, freeform undriven, no scheduler. No uncovered spec section.

**Placeholder scan:** No "TBD"/"handle edge cases"/"similar to". The `_internal` seam and the forward-imported `EXPIRY_ACTION`/`isExpired`/`DeadlineKind` in Task 6 are explicitly explained (consumed in Task 8; tsconfig has no `noUnusedLocals`). Every code step has complete code.

**Type consistency:** `OrderState` sourced once from `apps/api/src/lib/orderState.ts` and imported by `orderStateMachine.ts`/`orderDeadline.ts`/`orders.repository.ts`/`orders.service.ts`. `ActorType` defined in `orderStateMachine.ts`, reused by `orderDeadline.ts`/service. `OrdersRepo`/`OrderRow`/`OrderItemRow`/`AppendEventInput` defined once in Task 5, used verbatim by the fake (Task 6) and service (Tasks 6–8). `OrdersDeps = { repo; now }`, `Caller`, `OrderCtx` stable across Tasks 6–9. Service method names (`createVerifiedOrder`, `getOrder`, `listMine`, `cancelOrder`, `acceptOrder`, `rejectOrder`, `setPreparing`, `listMerchantOrders`, `paymentConfirmed`, `paymentFailed`, `seekCourier`, `courierAssigned`, `courierAtPickup`, `pickedUp`, `inDelivery`, `markDelivered`, `expireOrder`, `expireDue`) consistent from definition (Tasks 6–8) through routes (Task 9) and the frontend client subset (Task 11). Shared DTO names (`CreateOrderRequest`/`CancelOrderRequest`/`RejectOrderRequest`/`CourierAssignedRequest`/`OrderView`) match between `packages/shared/src/orders.ts` (Task 2) and their `@levo/shared` imports (Tasks 6/9). All order endpoints are GET/POST → `api.js` (GET/POST-only) needs no new alias, unlike #2. `window.__levoOrderId` relay seam consistent with the established `__levoEstId`/`__levoProductId` pattern.

One adjustment applied during self-review: Task 9's router originally had a redundant dead `lookupRole` binding plus a `void lookupRole;` hack. Fixed inline — there is now a single `resolveRole` binding (`opts?.lookupRole` in tests, else a dynamic `catalogRepo.getUserRole` import mirroring how #2 resolves the operator role), used by both the `operator` middleware and the `GET /orders/:id` role resolution. No dead code remains in the plan.
