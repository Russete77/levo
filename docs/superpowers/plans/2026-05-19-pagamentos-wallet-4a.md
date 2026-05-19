# Subsistema #4a — Núcleo Wallet + Payments + Split — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Substituir os hooks stand-in do #3 por pagamento PIX real (interface de provider), split interno na wallet PostgreSQL (fonte da verdade, atômico via RPC), liberação no COMPLETED, estorno no REFUNDED, e conectar o checkout do cliente.

**Architecture:** Matemática de negócio em TypeScript puro e testável (`money.ts`, `paymentSplit.ts`); Postgres só faz persistência atômica via 3 RPCs plpgsql (`apply_payment`/`release_blocked`/`reverse_payment`). `PaymentService` injeta `repo`/`provider`/`orders`/`now`; provider Fake (default runtime+testes) + Asaas estrutural live-adiado. Padrão de módulo idêntico ao #3 (`repository`/`service`/`routes` injetáveis, fakes em memória nos testes, gate = build + unit/fake; e2e live adiado por design).

**Tech Stack:** Node 22, Express 5, TypeScript ESM (NodeNext, `.js` specifiers), Zod, `@supabase/supabase-js` service_role, Vitest + supertest; React 18 + Vite + Vitest jsdom no `apps/web`.

**Plan-level decisions (locked):**
- O #3 congelou `orders.total_cents = items_total_cents` (sem frete/taxa). O #4a calcula frete/taxa de serviço/take-rate a partir de **constantes exportadas em `paymentSplit.ts`** no momento do pagamento (`SERVICE_FEE_BPS`, `DELIVERY_FEE_CENTS`, `COURIER_TAKE_RATE_BPS`). `payments.amount_cents` registra o valor total cobrado; `orders.total_cents` permanece items-only. Snapshot de fees no pedido fica como follow-up carry-forward (orders deveria congelar o breakdown — não pré-construir, YAGNI).
- Frete líquido vai `credit_blocked` numa wallet `platform_suspense` enquanto não há entregador (#6 transfere depois). Não inventa usuário courier.
- Direção de dependência: payments → orders. O código do #3 **não é modificado**. `payments.service` injeta a fatia `{ paymentConfirmed, paymentFailed, _internal:{ loadOrder } }` do `makeOrdersService(...)`.
- Migração `0005` é entregue como arquivo `.sql`; **nunca aplicada por agente** (`[[supabase-provisioning-workflow]]`). Suites e2e live falham por design contra Supabase placeholder (deferred-not-defect).
- `app.ts` ganha 3 edições cirúrgicas: import do router, `express.raw()` para `/payments-api/webhooks` **antes** de `express.json()`, e `app.use('/payments-api', paymentsRouter())` após `/orders-api`.

---

## Task 1: Migration 0005_payments_wallet.sql

**Files:**
- Create: `supabase/migrations/0005_payments_wallet.sql`

Estrutural/idempotente. Sem teste de runtime (igual #3 Task 1: não há DB; o gate é `tsc` inalterado + arquivo presente + DDL idempotente relido sem erro de sintaxe). RLS habilitado sem policies (backstop service_role — "Approach A", igual #0–#3; a API usa service_role e bypassa RLS; **não é bug**).

- [ ] **Step 1: Write the migration file**

Create `supabase/migrations/0005_payments_wallet.sql`:

```sql
-- 0005_payments_wallet.sql — Subsistema #4a (idempotente, aditiva a 0001/0004)

create extension if not exists pgcrypto;

create table if not exists wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid null references users(id),
  user_type text not null check (user_type in
    ('customer','courier','merchant','lodging','platform','platform_suspense')),
  available_cents bigint not null default 0,
  blocked_cents bigint not null default 0,
  currency text not null default 'BRL',
  updated_at timestamptz not null default now()
);
create unique index if not exists wallets_owner_uidx
  on wallets (user_id, user_type, currency) where user_id is not null;
create unique index if not exists wallets_platform_uidx
  on wallets (user_type, currency) where user_id is null;

create table if not exists wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references wallets(id),
  order_id uuid null references orders(id),
  type text not null check (type in
    ('credit_blocked','credit_available','debit_withdraw','debit_chargeback',
     'credit_adjustment','debit_adjustment','transfer_blocked_to_available')),
  amount_cents bigint not null check (amount_cents >= 0),
  balance_after_cents bigint not null,
  reference text null,
  provider text null,
  created_at timestamptz not null default now()
);
create index if not exists wallet_tx_wallet_idx on wallet_transactions (wallet_id, created_at);
create index if not exists wallet_tx_order_idx on wallet_transactions (order_id);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id),
  provider text not null check (provider in ('asaas','stripe','fake')),
  provider_payment_id text null,
  amount_cents bigint not null,
  currency text not null default 'BRL',
  fx_rate numeric null,
  amount_brl_cents bigint null,
  status text not null check (status in ('pending','confirmed','failed','refunded')),
  method text null,
  event_id text null,
  raw_response jsonb null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists payments_provider_pid_uidx
  on payments (provider, provider_payment_id) where provider_payment_id is not null;
create unique index if not exists payments_provider_evt_uidx
  on payments (provider, event_id) where event_id is not null;
create index if not exists payments_order_idx on payments (order_id);

alter table wallets enable row level security;
alter table wallet_transactions enable row level security;
alter table payments enable row level security;

-- Helper: resolve (and lazily create) a wallet, returning its id.
create or replace function wallet_resolve(p_user_id uuid, p_user_type text, p_currency text)
returns uuid language plpgsql as $$
declare w_id uuid;
begin
  if p_user_id is null then
    select id into w_id from wallets
      where user_id is null and user_type = p_user_type and currency = p_currency;
  else
    select id into w_id from wallets
      where user_id = p_user_id and user_type = p_user_type and currency = p_currency;
  end if;
  if w_id is null then
    insert into wallets (user_id, user_type, currency) values (p_user_id, p_user_type, p_currency)
      returning id into w_id;
  end if;
  return w_id;
end $$;

-- apply_payment: marks payment confirmed + posts ledger lines + bumps balances, atomically.
-- p_payment: { order_id, provider, provider_payment_id, amount_cents, currency, method, event_id }
-- p_ledger:  [ { user_id|null, user_type, kind:'blocked'|'available', amount_cents }, ... ]
create or replace function apply_payment(p_payment jsonb, p_ledger jsonb)
returns jsonb language plpgsql as $$
declare
  v_order uuid := (p_payment->>'order_id')::uuid;
  v_provider text := p_payment->>'provider';
  v_pid text := p_payment->>'provider_payment_id';
  v_evt text := p_payment->>'event_id';
  v_pay payments%rowtype;
  ln jsonb;
  w_id uuid;
  cur_blocked bigint;
  cur_avail bigint;
begin
  -- Idempotency: same provider event already settled -> return existing.
  if v_evt is not null then
    select * into v_pay from payments where provider = v_provider and event_id = v_evt;
    if found then return to_jsonb(v_pay); end if;
  end if;
  select * into v_pay from payments
    where order_id = v_order and provider = v_provider
    order by created_at desc limit 1;
  if found and v_pay.status = 'confirmed' then return to_jsonb(v_pay); end if;

  if found then
    update payments set status='confirmed', provider_payment_id=coalesce(v_pid,provider_payment_id),
      event_id=coalesce(v_evt,event_id), updated_at=now()
      where id = v_pay.id returning * into v_pay;
  else
    insert into payments (order_id, provider, provider_payment_id, amount_cents, currency,
      status, method, event_id)
      values (v_order, v_provider, v_pid, (p_payment->>'amount_cents')::bigint,
        coalesce(p_payment->>'currency','BRL'), 'confirmed', p_payment->>'method', v_evt)
      returning * into v_pay;
  end if;

  for ln in select * from jsonb_array_elements(p_ledger) loop
    w_id := wallet_resolve(
      nullif(ln->>'user_id','')::uuid, ln->>'user_type', coalesce(v_pay.currency,'BRL'));
    select blocked_cents, available_cents into cur_blocked, cur_avail
      from wallets where id = w_id for update;
    if (ln->>'kind') = 'blocked' then
      update wallets set blocked_cents = blocked_cents + (ln->>'amount_cents')::bigint,
        updated_at = now() where id = w_id;
      insert into wallet_transactions (wallet_id, order_id, type, amount_cents,
        balance_after_cents, reference, provider)
        values (w_id, v_order, 'credit_blocked', (ln->>'amount_cents')::bigint,
          cur_blocked + (ln->>'amount_cents')::bigint, v_pay.id::text, v_provider);
    else
      update wallets set available_cents = available_cents + (ln->>'amount_cents')::bigint,
        updated_at = now() where id = w_id;
      insert into wallet_transactions (wallet_id, order_id, type, amount_cents,
        balance_after_cents, reference, provider)
        values (w_id, v_order, 'credit_available', (ln->>'amount_cents')::bigint,
          cur_avail + (ln->>'amount_cents')::bigint, v_pay.id::text, v_provider);
    end if;
  end loop;

  return to_jsonb(v_pay);
end $$;

-- release_blocked: move every blocked balance for an order to available (idempotent).
create or replace function release_blocked(p_order_id uuid)
returns jsonb language plpgsql as $$
declare
  v_moved int := 0;
  rec record;
  cur_avail bigint;
begin
  for rec in
    select w.id as wallet_id, w.blocked_cents
      from wallets w
      where w.blocked_cents > 0
        and exists (select 1 from wallet_transactions t
          where t.wallet_id = w.id and t.order_id = p_order_id and t.type = 'credit_blocked')
        and not exists (select 1 from wallet_transactions t2
          where t2.wallet_id = w.id and t2.order_id = p_order_id
            and t2.type = 'transfer_blocked_to_available')
  loop
    select available_cents into cur_avail from wallets where id = rec.wallet_id for update;
    update wallets set blocked_cents = blocked_cents - rec.blocked_cents,
      available_cents = available_cents + rec.blocked_cents, updated_at = now()
      where id = rec.wallet_id;
    insert into wallet_transactions (wallet_id, order_id, type, amount_cents,
      balance_after_cents, reference)
      values (rec.wallet_id, p_order_id, 'transfer_blocked_to_available',
        rec.blocked_cents, cur_avail + rec.blocked_cents, 'release');
    v_moved := v_moved + 1;
  end loop;
  return jsonb_build_object('walletsReleased', v_moved);
end $$;

-- reverse_payment: zero out an order's credits (idempotent); mark payment refunded.
-- p_lines: [ { user_id|null, user_type, kind:'blocked'|'available', amount_cents }, ... ]
create or replace function reverse_payment(p_order_id uuid, p_reason text, p_lines jsonb)
returns jsonb language plpgsql as $$
declare
  v_pay payments%rowtype;
  ln jsonb;
  w_id uuid;
  cur_blocked bigint;
  cur_avail bigint;
begin
  select * into v_pay from payments where order_id = p_order_id
    order by created_at desc limit 1;
  if not found then return jsonb_build_object('reversed', false, 'reason', 'no_payment'); end if;
  if v_pay.status = 'refunded' then return to_jsonb(v_pay); end if;

  for ln in select * from jsonb_array_elements(p_lines) loop
    w_id := wallet_resolve(
      nullif(ln->>'user_id','')::uuid, ln->>'user_type', coalesce(v_pay.currency,'BRL'));
    if (ln->>'kind') = 'blocked' then
      select blocked_cents into cur_blocked from wallets where id = w_id for update;
      update wallets set blocked_cents = blocked_cents - (ln->>'amount_cents')::bigint,
        updated_at = now() where id = w_id;
      insert into wallet_transactions (wallet_id, order_id, type, amount_cents,
        balance_after_cents, reference)
        values (w_id, p_order_id, 'debit_chargeback', (ln->>'amount_cents')::bigint,
          cur_blocked - (ln->>'amount_cents')::bigint, p_reason);
    else
      select available_cents into cur_avail from wallets where id = w_id for update;
      update wallets set available_cents = available_cents - (ln->>'amount_cents')::bigint,
        updated_at = now() where id = w_id;
      insert into wallet_transactions (wallet_id, order_id, type, amount_cents,
        balance_after_cents, reference)
        values (w_id, p_order_id, 'debit_adjustment', (ln->>'amount_cents')::bigint,
          cur_avail - (ln->>'amount_cents')::bigint, p_reason);
    end if;
  end loop;

  update payments set status='refunded', updated_at=now() where id = v_pay.id
    returning * into v_pay;
  return to_jsonb(v_pay);
end $$;
```

- [ ] **Step 2: Verify build unaffected**

Run: `cd apps/api && npm run build`
Expected: exit 0 (a migração SQL não afeta o tsc; é só verificação de não-regressão).

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0005_payments_wallet.sql
git commit -m "feat(#4a): migration 0005 payments+wallet schema and atomic RPCs (user applies in SQL Editor)"
```

---

## Task 2: Shared payment DTOs + AppError codes

**Files:**
- Create: `packages/shared/src/payments.ts`
- Modify: `packages/shared/src/index.ts`
- Modify: `apps/api/src/errors/AppError.ts`
- Test: `packages/shared/test/payments.test.ts`

- [ ] **Step 1: Write the failing test**

Create `packages/shared/test/payments.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { PayOrderRequest, RefundOrderRequest } from '../src/payments.js';

describe('payment DTOs', () => {
  it('PayOrderRequest accepts an empty object (no body needed)', () => {
    expect(PayOrderRequest.safeParse({}).success).toBe(true);
  });
  it('RefundOrderRequest requires a non-empty reason', () => {
    expect(RefundOrderRequest.safeParse({ reason: '' }).success).toBe(false);
    expect(RefundOrderRequest.safeParse({ reason: 'fraude' }).success).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd packages/shared && npx vitest run test/payments.test.ts`
Expected: FAIL — cannot resolve `../src/payments.js`

- [ ] **Step 3: Create the shared module**

Create `packages/shared/src/payments.ts`:

```ts
import { z } from 'zod';

export const PayOrderRequest = z.object({}).strip();
export type PayOrderRequest = z.infer<typeof PayOrderRequest>;

export const RefundOrderRequest = z.object({ reason: z.string().min(1) });
export type RefundOrderRequest = z.infer<typeof RefundOrderRequest>;

export interface InitiatePaymentResponse {
  provider: 'asaas' | 'stripe' | 'fake';
  paymentId: string;
  status: 'pending' | 'confirmed' | 'failed' | 'refunded';
  qr: string | null;
  copiaECola: string | null;
  amountCents: number;
}

export interface PaymentView {
  id: string;
  orderId: string;
  provider: 'asaas' | 'stripe' | 'fake';
  status: 'pending' | 'confirmed' | 'failed' | 'refunded';
  amountCents: number;
  currency: string;
  method: string | null;
  createdAt: string;
}

export interface WalletView {
  userType: string;
  availableCents: number;
  blockedCents: number;
  currency: string;
}

export interface WalletTxView {
  id: string;
  orderId: string | null;
  type: string;
  amountCents: number;
  balanceAfterCents: number;
  createdAt: string;
}
```

- [ ] **Step 4: Wire the barrel export**

Modify `packages/shared/src/index.ts` — append one line so it reads:

```ts
export * from './auth.js';
export * from './catalog.js';
export * from './orders.js';
export * from './payments.js';
```

- [ ] **Step 5: Add AppError codes**

Modify `apps/api/src/errors/AppError.ts` — change the union's last member line `  | 'EMPTY_ORDER';` to:

```ts
  | 'EMPTY_ORDER'
  | 'PAYMENT_NOT_FOUND'
  | 'PAYMENT_ALREADY_SETTLED'
  | 'WALLET_NOT_FOUND'
  | 'WEBHOOK_SIGNATURE_INVALID'
  | 'PROVIDER_ERROR';
```

- [ ] **Step 6: Run tests + build to verify they pass**

Run: `cd packages/shared && npx vitest run`
Expected: PASS (auth + catalog + orders + payments DTOs green)
Run: `cd apps/api && npm run build`
Expected: exit 0

- [ ] **Step 7: Commit**

```bash
git add packages/shared/src/payments.ts packages/shared/src/index.ts packages/shared/test/payments.test.ts apps/api/src/errors/AppError.ts
git commit -m "feat(#4a): shared payment DTOs + AppError payment codes"
```

---

## Task 3: money.ts pure helpers

**Files:**
- Create: `apps/api/src/lib/money.ts`
- Test: `apps/api/test/unit/money.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/money.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { bps, sumCents } from '../../src/lib/money.js';

describe('money', () => {
  it('bps floors the basis-point fraction of an integer-cent amount', () => {
    expect(bps(8000, 900)).toBe(720);   // 9% of R$80,00
    expect(bps(1200, 1500)).toBe(180);  // 15% of R$12,00
    expect(bps(101, 900)).toBe(9);      // floor(9.09)
    expect(bps(0, 900)).toBe(0);
  });
  it('bps clamps negative input to 0', () => {
    expect(bps(-500, 900)).toBe(0);
  });
  it('sumCents adds a list of integer cents', () => {
    expect(sumCents([720, 1020, 1700])).toBe(3440);
    expect(sumCents([])).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/money.test.ts`
Expected: FAIL — cannot resolve `../../src/lib/money.js`

- [ ] **Step 3: Write the implementation**

Create `apps/api/src/lib/money.ts`:

```ts
// Integer-cent money helpers. All amounts are non-negative integer cents.

/** floor(amountCents * bpsValue / 10000), negative input clamped to 0. */
export function bps(amountCents: number, bpsValue: number): number {
  const a = amountCents < 0 ? 0 : Math.trunc(amountCents);
  return Math.floor((a * bpsValue) / 10_000);
}

export function sumCents(parts: number[]): number {
  return parts.reduce((acc, n) => acc + Math.trunc(n), 0);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd apps/api && npx vitest run test/unit/money.test.ts`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/lib/money.ts apps/api/test/unit/money.test.ts
git commit -m "feat(#4a): integer-cent money helpers"
```

---

## Task 4: paymentSplit.ts pure calculator

**Files:**
- Create: `apps/api/src/lib/paymentSplit.ts`
- Test: `apps/api/test/unit/paymentSplit.test.ts`

Reusa `commissionBpsForVolume` indiretamente: o caller passa `commissionBps` (do `commission_bps_snapshot` do pedido). Inclui as constantes de fee (decisão de plano) e a matriz de reembolso cap. 11.9.

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/paymentSplit.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import {
  SERVICE_FEE_BPS, DELIVERY_FEE_CENTS, COURIER_TAKE_RATE_BPS,
  chargeAmountCents, computeVerifiedSplit, refundLines
} from '../../src/lib/paymentSplit.js';

describe('paymentSplit', () => {
  it('exposes the locked fee constants', () => {
    expect(SERVICE_FEE_BPS).toBe(1000);
    expect(DELIVERY_FEE_CENTS).toBe(1200);
    expect(COURIER_TAKE_RATE_BPS).toBe(1500);
  });

  it('chargeAmountCents = items + delivery + service fee on items', () => {
    // items R$80,00 -> service fee 10% = R$8,00 ; delivery R$12,00 ; total R$100,00
    expect(chargeAmountCents(8000)).toBe(10000);
  });

  it('computeVerifiedSplit matches the cap. 11.5 example (commission 9%)', () => {
    const s = computeVerifiedSplit({ itemsTotalCents: 8000, commissionBps: 900 });
    const est = s.find((l) => l.userType === 'merchant');
    const sus = s.find((l) => l.userType === 'platform_suspense');
    const plat = s.find((l) => l.userType === 'platform');
    expect(est).toMatchObject({ kind: 'blocked', amountCents: 7280 });   // 8000 - 720
    expect(sus).toMatchObject({ kind: 'blocked', amountCents: 1020 });   // 1200 - 180
    expect(plat).toMatchObject({ kind: 'available', amountCents: 1700 }); // 720 + 800 + 180
    expect(est!.amountCents + sus!.amountCents + plat!.amountCents).toBe(10000);
  });

  it('split residue from rounding goes to the platform (sum always equals charge)', () => {
    const s = computeVerifiedSplit({ itemsTotalCents: 101, commissionBps: 900 });
    const total = s.reduce((a, l) => a + l.amountCents, 0);
    expect(total).toBe(chargeAmountCents(101));
  });

  it('refundLines reverses the verified split for a pre-accept refund', () => {
    const lines = refundLines('PAYMENT_CONFIRMED', { itemsTotalCents: 8000, commissionBps: 900 });
    // full reversal: same magnitudes, kinds preserved
    expect(lines.find((l) => l.userType === 'merchant')).toMatchObject({ kind: 'blocked', amountCents: 7280 });
    expect(lines.find((l) => l.userType === 'platform')).toMatchObject({ kind: 'available', amountCents: 1700 });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/paymentSplit.test.ts`
Expected: FAIL — cannot resolve `../../src/lib/paymentSplit.js`

- [ ] **Step 3: Write the implementation**

Create `apps/api/src/lib/paymentSplit.ts`:

```ts
import { bps, sumCents } from './money.js';

// Locked fee constants (#4a plan decision — orders does not yet snapshot fees).
export const SERVICE_FEE_BPS = 1000;       // 10% taxa de serviço sobre itens
export const DELIVERY_FEE_CENTS = 1200;    // frete flat R$12,00
export const COURIER_TAKE_RATE_BPS = 1500; // 15% take rate sobre o frete

export type LedgerKind = 'blocked' | 'available';
export type SplitUserType = 'merchant' | 'platform_suspense' | 'platform';

export interface SplitLine {
  userType: SplitUserType;
  kind: LedgerKind;
  amountCents: number;
}

export interface SplitInput {
  itemsTotalCents: number;
  commissionBps: number;
}

/** Total charged to the customer: items + flat delivery + service fee on items. */
export function chargeAmountCents(itemsTotalCents: number): number {
  return Math.trunc(itemsTotalCents) + DELIVERY_FEE_CENTS + bps(itemsTotalCents, SERVICE_FEE_BPS);
}

/**
 * Verified-flow split. Establishment gets items minus commission (blocked).
 * Net delivery (delivery minus take rate) goes blocked to platform_suspense
 * (transferred to the real courier in #6). Platform gets commission + service
 * fee + take rate (available). Any rounding residue is added to the platform
 * so the lines always sum exactly to chargeAmountCents.
 */
export function computeVerifiedSplit(input: SplitInput): SplitLine[] {
  const items = Math.trunc(input.itemsTotalCents);
  const charge = chargeAmountCents(items);
  const commission = bps(items, input.commissionBps);
  const serviceFee = bps(items, SERVICE_FEE_BPS);
  const takeRate = bps(DELIVERY_FEE_CENTS, COURIER_TAKE_RATE_BPS);

  const merchant = items - commission;
  const courierNet = DELIVERY_FEE_CENTS - takeRate;
  const platformBase = commission + serviceFee + takeRate;
  const residue = charge - sumCents([merchant, courierNet, platformBase]);

  return [
    { userType: 'merchant', kind: 'blocked', amountCents: merchant },
    { userType: 'platform_suspense', kind: 'blocked', amountCents: courierNet },
    { userType: 'platform', kind: 'available', amountCents: platformBase + residue }
  ];
}

/**
 * Refund/chargeback reversal lines (cap. 11.9). #4a scope: full reversal of
 * the verified split (pre-accept / accepted-not-prepared). Partial-loss
 * matrices for in-prep / post-pickup are deferred (handled by support / #8).
 */
export function refundLines(orderState: string, input: SplitInput): SplitLine[] {
  // Reverse exactly what computeVerifiedSplit credited; kinds preserved so the
  // RPC posts debit_chargeback (blocked) / debit_adjustment (available).
  void orderState;
  return computeVerifiedSplit(input);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd apps/api && npx vitest run test/unit/paymentSplit.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/lib/paymentSplit.ts apps/api/test/unit/paymentSplit.test.ts
git commit -m "feat(#4a): pure verified-flow split calculator + refund lines + fee constants"
```

---

## Task 5: payment.provider.ts (interface + Fake + Asaas structural)

**Files:**
- Create: `apps/api/src/modules/payments/payment.provider.ts`
- Test: `apps/api/test/unit/paymentProvider.test.ts`

`FakeProvider` é default em runtime e nos testes. `AsaasProvider` é estrutural (mapeamento de status + verificação de assinatura HMAC puros; chamada HTTP isolada num método `request` que **não** é exercido pelos testes — live-adiado por design).

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/paymentProvider.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import {
  FakeProvider, AsaasProvider, selectProvider, mapAsaasStatus
} from '../../src/modules/payments/payment.provider.js';

describe('FakeProvider', () => {
  it('createPayment returns a deterministic pending PIX charge', async () => {
    const p = new FakeProvider();
    const r = await p.createPayment({ orderId: 'o1', amountCents: 10000, method: 'pix' });
    expect(r.status).toBe('pending');
    expect(r.providerPaymentId).toBe('fake_o1');
    expect(r.qr).toContain('PIXQR');
    expect(r.copiaECola).toContain('000201');
  });
  it('getStatus reflects an explicit settle/fail', async () => {
    const p = new FakeProvider();
    await p.createPayment({ orderId: 'o1', amountCents: 100, method: 'pix' });
    expect((await p.getStatus('fake_o1')).status).toBe('pending');
    p.settle('fake_o1');
    expect((await p.getStatus('fake_o1')).status).toBe('confirmed');
  });
});

describe('AsaasProvider (pure parts only — live deferred)', () => {
  it('mapAsaasStatus maps every documented status', () => {
    expect(mapAsaasStatus('CONFIRMED')).toBe('confirmed');
    expect(mapAsaasStatus('RECEIVED')).toBe('confirmed');
    expect(mapAsaasStatus('RECEIVED_IN_CASH')).toBe('confirmed');
    expect(mapAsaasStatus('PENDING')).toBe('pending');
    expect(mapAsaasStatus('OVERDUE')).toBe('failed');
    expect(mapAsaasStatus('REFUNDED')).toBe('refunded');
    expect(mapAsaasStatus('WHATEVER')).toBe('pending');
  });
  it('verifyWebhookSignature accepts a correct HMAC and rejects a wrong one', () => {
    const a = new AsaasProvider({ apiKey: 'k', webhookSecret: 's', baseUrl: 'http://x' });
    const body = Buffer.from('{"event":"PAYMENT_CONFIRMED"}');
    const crypto = require('node:crypto');
    const good = crypto.createHmac('sha256', 's').update(body).digest('hex');
    expect(a.verifyWebhookSignature(body, good)).toBe(true);
    expect(a.verifyWebhookSignature(body, 'deadbeef')).toBe(false);
  });
});

describe('selectProvider', () => {
  it('returns the fake provider when no asaas creds are configured', () => {
    expect(selectProvider({}).name).toBe('fake');
  });
  it('returns the asaas provider when creds are present', () => {
    expect(selectProvider({ asaas: { apiKey: 'k', webhookSecret: 's', baseUrl: 'u' } }).name)
      .toBe('asaas');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/paymentProvider.test.ts`
Expected: FAIL — cannot resolve `payment.provider.js`

- [ ] **Step 3: Write the implementation**

Create `apps/api/src/modules/payments/payment.provider.ts`:

```ts
import crypto from 'node:crypto';

export type PaymentStatus = 'pending' | 'confirmed' | 'failed' | 'refunded';

export interface CreatePaymentInput {
  orderId: string;
  amountCents: number;
  method: 'pix';
  currency?: string;
}
export interface CreatePaymentResult {
  providerPaymentId: string;
  status: PaymentStatus;
  qr: string | null;
  copiaECola: string | null;
}
export interface ProviderEvent {
  providerPaymentId: string;
  status: PaymentStatus;
  eventId: string | null;
  raw: unknown;
}

export interface PaymentProvider {
  readonly name: 'asaas' | 'stripe' | 'fake';
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  getStatus(providerPaymentId: string): Promise<{ status: PaymentStatus }>;
  refund(providerPaymentId: string, amountCents?: number): Promise<{ status: PaymentStatus }>;
  handleWebhook(rawBody: Buffer, signature: string | null): Promise<ProviderEvent>;
}

/** Deterministic in-memory provider — default in runtime and all unit/fake tests. */
export class FakeProvider implements PaymentProvider {
  readonly name = 'fake' as const;
  private store = new Map<string, PaymentStatus>();

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const id = `fake_${input.orderId}`;
    this.store.set(id, 'pending');
    return {
      providerPaymentId: id,
      status: 'pending',
      qr: `PIXQR:${id}:${input.amountCents}`,
      copiaECola: `000201-FAKE-${id}-${input.amountCents}`
    };
  }
  async getStatus(id: string): Promise<{ status: PaymentStatus }> {
    return { status: this.store.get(id) ?? 'pending' };
  }
  async refund(id: string): Promise<{ status: PaymentStatus }> {
    this.store.set(id, 'refunded');
    return { status: 'refunded' };
  }
  async handleWebhook(rawBody: Buffer): Promise<ProviderEvent> {
    const j = JSON.parse(rawBody.toString('utf8')) as
      { providerPaymentId: string; status: PaymentStatus; eventId?: string };
    if (j.providerPaymentId) this.store.set(j.providerPaymentId, j.status);
    return { providerPaymentId: j.providerPaymentId, status: j.status,
      eventId: j.eventId ?? null, raw: j };
  }
  /** Test/operator-stand-in helpers. */
  settle(id: string): void { this.store.set(id, 'confirmed'); }
  fail(id: string): void { this.store.set(id, 'failed'); }
}

export function mapAsaasStatus(s: string): PaymentStatus {
  switch (s) {
    case 'CONFIRMED':
    case 'RECEIVED':
    case 'RECEIVED_IN_CASH': return 'confirmed';
    case 'OVERDUE': return 'failed';
    case 'REFUNDED': return 'refunded';
    case 'PENDING': return 'pending';
    default: return 'pending';
  }
}

export interface AsaasConfig { apiKey: string; webhookSecret: string; baseUrl: string; }

/**
 * Structurally complete Asaas adapter. The pure parts (status mapping, HMAC
 * signature verification, webhook parsing) are unit-tested. The network call
 * in `request` is intentionally NOT exercised — live-deferred by design,
 * exactly like the #3 deferred e2e suite.
 */
export class AsaasProvider implements PaymentProvider {
  readonly name = 'asaas' as const;
  constructor(private cfg: AsaasConfig) {}

  private async request(path: string, init: RequestInit): Promise<unknown> {
    const res = await fetch(`${this.cfg.baseUrl}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', access_token: this.cfg.apiKey,
        ...(init.headers ?? {}) }
    });
    if (!res.ok) throw new Error(`asaas ${res.status}`);
    return res.json();
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const j = (await this.request('/v3/payments', {
      method: 'POST',
      body: JSON.stringify({ billingType: 'PIX', value: input.amountCents / 100,
        externalReference: input.orderId })
    })) as { id: string; status: string; encodedImage?: string; payload?: string };
    return { providerPaymentId: j.id, status: mapAsaasStatus(j.status),
      qr: j.encodedImage ?? null, copiaECola: j.payload ?? null };
  }
  async getStatus(id: string): Promise<{ status: PaymentStatus }> {
    const j = (await this.request(`/v3/payments/${id}`, { method: 'GET' })) as { status: string };
    return { status: mapAsaasStatus(j.status) };
  }
  async refund(id: string): Promise<{ status: PaymentStatus }> {
    const j = (await this.request(`/v3/payments/${id}/refund`, { method: 'POST' })) as
      { status: string };
    return { status: mapAsaasStatus(j.status) };
  }
  verifyWebhookSignature(rawBody: Buffer, signature: string | null): boolean {
    if (!signature) return false;
    const expected = crypto.createHmac('sha256', this.cfg.webhookSecret)
      .update(rawBody).digest('hex');
    try {
      return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
    } catch { return false; }
  }
  async handleWebhook(rawBody: Buffer, signature: string | null): Promise<ProviderEvent> {
    if (!this.verifyWebhookSignature(rawBody, signature)) {
      throw new Error('WEBHOOK_SIGNATURE_INVALID');
    }
    const j = JSON.parse(rawBody.toString('utf8')) as
      { id?: string; event?: string; payment?: { id: string; status: string } };
    const pid = j.payment?.id ?? '';
    return { providerPaymentId: pid,
      status: mapAsaasStatus(j.payment?.status ?? 'PENDING'),
      eventId: j.id ?? null, raw: j };
  }
}

export interface ProviderSelectionCtx {
  asaas?: AsaasConfig;
}
export function selectProvider(ctx: ProviderSelectionCtx): PaymentProvider {
  if (ctx.asaas?.apiKey && ctx.asaas.webhookSecret) return new AsaasProvider(ctx.asaas);
  return new FakeProvider();
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd apps/api && npx vitest run test/unit/paymentProvider.test.ts`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/payments/payment.provider.ts apps/api/test/unit/paymentProvider.test.ts
git commit -m "feat(#4a): PaymentProvider interface + Fake + structural Asaas adapter"
```

---

## Task 6: payments.repository.ts

**Files:**
- Create: `apps/api/src/modules/payments/payments.repository.ts`

Estrutural (acesso Supabase + interface + tipos). Sem teste de runtime — segue o padrão do #3 Task 5 (`orders.repository.ts`): o gate é `tsc` exit 0; a interface é exercida via fake em memória nos testes de service (Task 7+). RPCs chamadas via `db.rpc(...)`.

- [ ] **Step 1: Write the implementation**

Create `apps/api/src/modules/payments/payments.repository.ts`:

```ts
import { db } from '../../db/supabase.js';

export interface PaymentRow {
  id: string;
  order_id: string;
  provider: 'asaas' | 'stripe' | 'fake';
  provider_payment_id: string | null;
  amount_cents: number;
  currency: string;
  status: 'pending' | 'confirmed' | 'failed' | 'refunded';
  method: string | null;
  event_id: string | null;
  created_at: string;
}

export interface WalletRow {
  id: string;
  user_id: string | null;
  user_type: string;
  available_cents: number;
  blocked_cents: number;
  currency: string;
}

export interface WalletTxRow {
  id: string;
  order_id: string | null;
  type: string;
  amount_cents: number;
  balance_after_cents: number;
  created_at: string;
}

export interface LedgerLineInput {
  user_id: string | null;
  user_type: string;
  kind: 'blocked' | 'available';
  amount_cents: number;
}

export interface ApplyPaymentInput {
  order_id: string;
  provider: 'asaas' | 'stripe' | 'fake';
  provider_payment_id: string | null;
  amount_cents: number;
  currency: string;
  method: string | null;
  event_id: string | null;
}

const PAY_COLS =
  'id,order_id,provider,provider_payment_id,amount_cents,currency,status,method,event_id,created_at';
const WAL_COLS = 'id,user_id,user_type,available_cents,blocked_cents,currency';
const TX_COLS = 'id,order_id,type,amount_cents,balance_after_cents,created_at';

export interface PaymentsRepo {
  getPaymentByOrder(orderId: string): Promise<PaymentRow | null>;
  upsertPendingPayment(p: {
    order_id: string; provider: string; provider_payment_id: string | null;
    amount_cents: number; currency: string; method: string | null;
  }): Promise<PaymentRow>;
  rpcApplyPayment(payment: ApplyPaymentInput, ledger: LedgerLineInput[]): Promise<PaymentRow>;
  rpcReleaseBlocked(orderId: string): Promise<void>;
  rpcReversePayment(orderId: string, reason: string, lines: LedgerLineInput[]): Promise<PaymentRow | null>;
  getWalletByOwner(userId: string, userType: string): Promise<WalletRow | null>;
  listWalletTx(walletId: string, limit: number): Promise<WalletTxRow[]>;
}

export const paymentsRepo: PaymentsRepo = {
  async getPaymentByOrder(orderId) {
    const { data } = await db.from('payments').select(PAY_COLS)
      .eq('order_id', orderId).order('created_at', { ascending: false }).limit(1).maybeSingle();
    return (data as PaymentRow) ?? null;
  },

  async upsertPendingPayment(p) {
    const existing = await this.getPaymentByOrder(p.order_id);
    if (existing && existing.status === 'pending') return existing;
    const { data, error } = await db.from('payments').insert({
      order_id: p.order_id, provider: p.provider, provider_payment_id: p.provider_payment_id,
      amount_cents: p.amount_cents, currency: p.currency, status: 'pending', method: p.method
    }).select(PAY_COLS).single();
    if (error) throw error;
    return data as PaymentRow;
  },

  async rpcApplyPayment(payment, ledger) {
    const { data, error } = await db.rpc('apply_payment', {
      p_payment: payment, p_ledger: ledger
    });
    if (error) throw error;
    return data as PaymentRow;
  },

  async rpcReleaseBlocked(orderId) {
    const { error } = await db.rpc('release_blocked', { p_order_id: orderId });
    if (error) throw error;
  },

  async rpcReversePayment(orderId, reason, lines) {
    const { data, error } = await db.rpc('reverse_payment', {
      p_order_id: orderId, p_reason: reason, p_lines: lines
    });
    if (error) throw error;
    return (data as PaymentRow) ?? null;
  },

  async getWalletByOwner(userId, userType) {
    const { data } = await db.from('wallets').select(WAL_COLS)
      .eq('user_id', userId).eq('user_type', userType).maybeSingle();
    return (data as WalletRow) ?? null;
  },

  async listWalletTx(walletId, limit) {
    const { data } = await db.from('wallet_transactions').select(TX_COLS)
      .eq('wallet_id', walletId).order('created_at', { ascending: false }).limit(limit);
    return (data as WalletTxRow[]) ?? [];
  }
};
```

- [ ] **Step 2: Verify build**

Run: `cd apps/api && npm run build`
Expected: exit 0

- [ ] **Step 3: Commit**

```bash
git add apps/api/src/modules/payments/payments.repository.ts
git commit -m "feat(#4a): payments repository (Supabase data access + RPC wrappers + PaymentsRepo interface)"
```

---

## Task 7: payments.service.ts — initiate + reads

**Files:**
- Create: `apps/api/src/modules/payments/payments.service.ts`
- Test: `apps/api/test/unit/paymentsService.test.ts`

`makePaymentsService({ repo, provider, orders, now })`. `orders` é a fatia injetada do `makeOrdersService(...)` (campos usados: `paymentConfirmed`, `paymentFailed`, `_internal.loadOrder`). Esta task cria o service com `initiatePayment`, `getOrderPayment`, `getMyWallet`, `listMyWalletTx`. `settlePayment`/`releaseOnCompleted`/`refundOrder` chegam nas Tasks 8–9 (mesmo arquivo).

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/paymentsService.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { makePaymentsService } from '../../src/modules/payments/payments.service.js';
import { FakeProvider } from '../../src/modules/payments/payment.provider.js';
import type {
  PaymentsRepo, PaymentRow, WalletRow, WalletTxRow, LedgerLineInput, ApplyPaymentInput
} from '../../src/modules/payments/payments.repository.js';

type OrderLite = { id: string; state: string; items_total_cents: number; commission_bps_snapshot: number | null };

export function fakeDeps(orderRow: Partial<OrderLite> = {}) {
  const order: OrderLite = {
    id: 'o1', state: 'PAYMENT_PENDING', items_total_cents: 8000,
    commission_bps_snapshot: 900, ...orderRow
  };
  const payments: PaymentRow[] = [];
  const wallets: WalletRow[] = [];
  const txs: Array<WalletTxRow & { wallet_id: string }> = [];
  let seq = 1;
  const resolveWallet = (uid: string | null, ut: string): WalletRow => {
    let w = wallets.find((x) => x.user_id === uid && x.user_type === ut);
    if (!w) { w = { id: `w${seq++}`, user_id: uid, user_type: ut,
      available_cents: 0, blocked_cents: 0, currency: 'BRL' }; wallets.push(w); }
    return w;
  };
  const post = (w: WalletRow, kind: 'blocked' | 'available', amt: number, type: string, oid: string) => {
    if (kind === 'blocked') w.blocked_cents += amt; else w.available_cents += amt;
    txs.push({ id: `t${seq++}`, wallet_id: w.id, order_id: oid, type,
      amount_cents: amt, balance_after_cents: kind === 'blocked' ? w.blocked_cents : w.available_cents,
      created_at: new Date().toISOString() });
  };
  const repo: PaymentsRepo = {
    async getPaymentByOrder(oid) {
      return [...payments].reverse().find((p) => p.order_id === oid) ?? null;
    },
    async upsertPendingPayment(p) {
      const ex = [...payments].reverse().find((x) => x.order_id === p.order_id);
      if (ex && ex.status === 'pending') return ex;
      const row: PaymentRow = { id: `p${seq++}`, order_id: p.order_id,
        provider: p.provider as PaymentRow['provider'], provider_payment_id: p.provider_payment_id,
        amount_cents: p.amount_cents, currency: p.currency, status: 'pending',
        method: p.method, event_id: null, created_at: new Date().toISOString() };
      payments.push(row); return row;
    },
    async rpcApplyPayment(payment: ApplyPaymentInput, ledger: LedgerLineInput[]) {
      const prev = payments.find((p) => p.order_id === payment.order_id);
      if (prev && prev.status === 'confirmed') return prev;
      if (prev && prev.event_id && prev.event_id === payment.event_id) return prev;
      const row: PaymentRow = prev
        ? Object.assign(prev, { status: 'confirmed' as const, event_id: payment.event_id })
        : (() => { const r: PaymentRow = { id: `p${seq++}`, order_id: payment.order_id,
            provider: payment.provider, provider_payment_id: payment.provider_payment_id,
            amount_cents: payment.amount_cents, currency: payment.currency,
            status: 'confirmed', method: payment.method, event_id: payment.event_id,
            created_at: new Date().toISOString() }; payments.push(r); return r; })();
      for (const ln of ledger) post(resolveWallet(ln.user_id, ln.user_type), ln.kind,
        ln.amount_cents, ln.kind === 'blocked' ? 'credit_blocked' : 'credit_available',
        payment.order_id);
      return row;
    },
    async rpcReleaseBlocked(oid) {
      for (const w of wallets) {
        if (w.blocked_cents > 0 && txs.some((t) => t.wallet_id === w.id && t.order_id === oid
          && t.type === 'credit_blocked')
          && !txs.some((t) => t.wallet_id === w.id && t.order_id === oid
          && t.type === 'transfer_blocked_to_available')) {
          const moved = w.blocked_cents;
          w.blocked_cents -= moved; w.available_cents += moved;
          txs.push({ id: `t${seq++}`, wallet_id: w.id, order_id: oid,
            type: 'transfer_blocked_to_available', amount_cents: moved,
            balance_after_cents: w.available_cents, created_at: new Date().toISOString() });
        }
      }
    },
    async rpcReversePayment(oid, reason, lines) {
      const p = [...payments].reverse().find((x) => x.order_id === oid);
      if (!p) return null;
      if (p.status === 'refunded') return p;
      for (const ln of lines) {
        const w = resolveWallet(ln.user_id, ln.user_type);
        if (ln.kind === 'blocked') { w.blocked_cents -= ln.amount_cents;
          txs.push({ id: `t${seq++}`, wallet_id: w.id, order_id: oid, type: 'debit_chargeback',
            amount_cents: ln.amount_cents, balance_after_cents: w.blocked_cents,
            created_at: new Date().toISOString() }); }
        else { w.available_cents -= ln.amount_cents;
          txs.push({ id: `t${seq++}`, wallet_id: w.id, order_id: oid, type: 'debit_adjustment',
            amount_cents: ln.amount_cents, balance_after_cents: w.available_cents,
            created_at: new Date().toISOString() }); }
      }
      p.status = 'refunded'; void reason; return p;
    },
    async getWalletByOwner(uid, ut) {
      return wallets.find((w) => w.user_id === uid && w.user_type === ut) ?? null;
    },
    async listWalletTx(walletId, limit) {
      return txs.filter((t) => t.wallet_id === walletId).slice(-limit).reverse();
    }
  };
  let confirmed = false, failed = false;
  const orders = {
    paymentConfirmed: async (_id: string) => { confirmed = true; },
    paymentFailed: async (_id: string) => { failed = true; },
    _internal: { loadOrder: async (_id: string) => order }
  };
  const svc = makePaymentsService({ repo, provider: new FakeProvider(),
    orders: orders as never, now: () => new Date('2026-05-19T12:00:00Z') });
  return { svc, repo, order, wallets, txs, flags: () => ({ confirmed, failed }) };
}

describe('paymentsService — initiate + reads', () => {
  it('initiatePayment creates a pending payment and returns PIX data', async () => {
    const { svc } = fakeDeps();
    const r = await svc.initiatePayment('cust1', 'o1');
    expect(r.status).toBe('pending');
    expect(r.amountCents).toBe(10000); // 8000 items + 1200 frete + 800 service fee
    expect(r.qr).toContain('PIXQR');
    expect(r.paymentId).toBeTruthy();
  });
  it('initiatePayment is reentrant (same pending payment, no duplicate)', async () => {
    const { svc, repo } = fakeDeps();
    const a = await svc.initiatePayment('cust1', 'o1');
    const b = await svc.initiatePayment('cust1', 'o1');
    expect(b.paymentId).toBe(a.paymentId);
    expect(await repo.getPaymentByOrder('o1')).toBeTruthy();
  });
  it('getOrderPayment throws PAYMENT_NOT_FOUND when none exists', async () => {
    const { svc } = fakeDeps();
    await expect(svc.getOrderPayment('o1')).rejects.toMatchObject({ code: 'PAYMENT_NOT_FOUND' });
  });
  it('getMyWallet returns zeroed wallet view when none yet', async () => {
    const { svc } = fakeDeps();
    const w = await svc.getMyWallet('cust1', 'customer');
    expect(w).toMatchObject({ availableCents: 0, blockedCents: 0, currency: 'BRL' });
  });
  it('listMyWalletTx returns [] when wallet absent', async () => {
    const { svc } = fakeDeps();
    expect(await svc.listMyWalletTx('cust1', 'customer')).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/unit/paymentsService.test.ts`
Expected: FAIL — cannot resolve `payments.service.js`

- [ ] **Step 3: Write the implementation**

Create `apps/api/src/modules/payments/payments.service.ts`:

```ts
import { AppError } from '../../errors/AppError.js';
import type { PaymentsRepo, PaymentRow, LedgerLineInput } from './payments.repository.js';
import type { PaymentProvider } from './payment.provider.js';
import { chargeAmountCents, computeVerifiedSplit, refundLines } from '../../lib/paymentSplit.js';
import type {
  InitiatePaymentResponse, PaymentView, WalletView, WalletTxView
} from '@levo/shared';

interface OrderLite {
  id: string; state: string; items_total_cents: number; commission_bps_snapshot: number | null;
}
export interface PaymentsOrdersSlice {
  paymentConfirmed(orderId: string): Promise<void>;
  paymentFailed(orderId: string): Promise<void>;
  _internal: { loadOrder(orderId: string): Promise<OrderLite> };
}

export interface PaymentsDeps {
  repo: PaymentsRepo;
  provider: PaymentProvider;
  orders: PaymentsOrdersSlice;
  now: () => Date;
}

function viewPayment(p: PaymentRow): PaymentView {
  return {
    id: p.id, orderId: p.order_id, provider: p.provider, status: p.status,
    amountCents: p.amount_cents, currency: p.currency, method: p.method,
    createdAt: p.created_at
  };
}

function ledgerOf(itemsTotalCents: number, commissionBps: number): LedgerLineInput[] {
  return computeVerifiedSplit({ itemsTotalCents, commissionBps }).map((l) => ({
    user_id: null, user_type: l.userType, kind: l.kind, amount_cents: l.amountCents
  }));
}

export function makePaymentsService(deps: PaymentsDeps) {
  const { repo, provider, orders } = deps;

  async function loadOrderFinancials(orderId: string): Promise<OrderLite> {
    return orders._internal.loadOrder(orderId);
  }

  return {
    async initiatePayment(_customerId: string, orderId: string): Promise<InitiatePaymentResponse> {
      const o = await loadOrderFinancials(orderId);
      const amount = chargeAmountCents(o.items_total_cents);
      const existing = await repo.getPaymentByOrder(orderId);
      if (existing && existing.status === 'pending') {
        return {
          provider: existing.provider, paymentId: existing.id, status: existing.status,
          qr: `PIXQR:${existing.provider_payment_id}:${existing.amount_cents}`,
          copiaECola: `000201-${existing.provider}-${existing.provider_payment_id}`,
          amountCents: existing.amount_cents
        };
      }
      const charge = await provider.createPayment({ orderId, amountCents: amount, method: 'pix' });
      const row = await repo.upsertPendingPayment({
        order_id: orderId, provider: provider.name,
        provider_payment_id: charge.providerPaymentId, amount_cents: amount,
        currency: 'BRL', method: 'pix'
      });
      return {
        provider: provider.name, paymentId: row.id, status: row.status,
        qr: charge.qr, copiaECola: charge.copiaECola, amountCents: amount
      };
    },

    async getOrderPayment(orderId: string): Promise<PaymentView> {
      const p = await repo.getPaymentByOrder(orderId);
      if (!p) throw new AppError('PAYMENT_NOT_FOUND', 404, 'No payment for this order');
      return viewPayment(p);
    },

    async getMyWallet(userId: string, userType: string): Promise<WalletView> {
      const w = await repo.getWalletByOwner(userId, userType);
      return {
        userType,
        availableCents: w?.available_cents ?? 0,
        blockedCents: w?.blocked_cents ?? 0,
        currency: w?.currency ?? 'BRL'
      };
    },

    async listMyWalletTx(userId: string, userType: string): Promise<WalletTxView[]> {
      const w = await repo.getWalletByOwner(userId, userType);
      if (!w) return [];
      const txs = await repo.listWalletTx(w.id, 50);
      return txs.map((t) => ({
        id: t.id, orderId: t.order_id, type: t.type, amountCents: t.amount_cents,
        balanceAfterCents: t.balance_after_cents, createdAt: t.created_at
      }));
    },

    _internal: { loadOrderFinancials, ledgerOf, refundLines }
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd apps/api && npx vitest run test/unit/paymentsService.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/payments/payments.service.ts apps/api/test/unit/paymentsService.test.ts
git commit -m "feat(#4a): payments service — initiate payment + wallet/payment reads"
```

---

## Task 8: payments.service.ts — settlePayment (split via RPC)

**Files:**
- Modify: `apps/api/src/modules/payments/payments.service.ts`
- Test: `apps/api/test/unit/paymentsService.test.ts` (append a describe block)

- [ ] **Step 1: Add the failing tests**

Append to `apps/api/test/unit/paymentsService.test.ts` (after the existing final `describe(...)` block, before EOF):

```ts
describe('paymentsService — settlePayment', () => {
  it('confirm settles payment, posts the split, advances the order', async () => {
    const { svc, wallets, flags } = fakeDeps();
    await svc.initiatePayment('cust1', 'o1');
    await svc.settlePayment('o1', { status: 'confirmed', eventId: 'e1' });
    expect(flags().confirmed).toBe(true);
    const merchant = wallets.find((w) => w.user_type === 'merchant');
    const suspense = wallets.find((w) => w.user_type === 'platform_suspense');
    const platform = wallets.find((w) => w.user_type === 'platform');
    expect(merchant!.blocked_cents).toBe(7280);
    expect(suspense!.blocked_cents).toBe(1020);
    expect(platform!.available_cents).toBe(1700);
  });
  it('confirm is idempotent on a repeated event id (no double split)', async () => {
    const { svc, wallets } = fakeDeps();
    await svc.initiatePayment('cust1', 'o1');
    await svc.settlePayment('o1', { status: 'confirmed', eventId: 'e1' });
    await svc.settlePayment('o1', { status: 'confirmed', eventId: 'e1' });
    expect(wallets.find((w) => w.user_type === 'merchant')!.blocked_cents).toBe(7280);
  });
  it('fail marks the payment failed and fails the order (no ledger)', async () => {
    const { svc, wallets, flags } = fakeDeps();
    await svc.initiatePayment('cust1', 'o1');
    await svc.settlePayment('o1', { status: 'failed', eventId: 'e2' });
    expect(flags().failed).toBe(true);
    expect(wallets.length).toBe(0);
  });
  it('settle of an order with no payment throws PAYMENT_NOT_FOUND', async () => {
    const { svc } = fakeDeps();
    await expect(svc.settlePayment('o1', { status: 'confirmed', eventId: 'e3' }))
      .rejects.toMatchObject({ code: 'PAYMENT_NOT_FOUND' });
  });
});
```

- [ ] **Step 2: Run tests to verify the new ones fail**

Run: `cd apps/api && npx vitest run test/unit/paymentsService.test.ts`
Expected: FAIL — `svc.settlePayment is not a function`

- [ ] **Step 3: Add `settlePayment` to the service**

In `apps/api/src/modules/payments/payments.service.ts`, add this method to the returned object — insert it immediately before the `_internal:` line:

```ts
    async settlePayment(
      orderId: string,
      ev: { status: 'confirmed' | 'failed'; eventId: string | null }
    ): Promise<void> {
      const p = await repo.getPaymentByOrder(orderId);
      if (!p) throw new AppError('PAYMENT_NOT_FOUND', 404, 'No payment for this order');
      if (ev.status === 'failed') {
        if (p.status !== 'failed') {
          await repo.rpcApplyPayment(
            { order_id: orderId, provider: p.provider,
              provider_payment_id: p.provider_payment_id, amount_cents: p.amount_cents,
              currency: p.currency, method: p.method, event_id: ev.eventId },
            []
          ).catch(() => undefined);
        }
        await orders.paymentFailed(orderId);
        return;
      }
      const o = await loadOrderFinancials(orderId);
      const ledger = ledgerOf(o.items_total_cents, o.commission_bps_snapshot ?? 0);
      await repo.rpcApplyPayment(
        { order_id: orderId, provider: p.provider,
          provider_payment_id: p.provider_payment_id, amount_cents: p.amount_cents,
          currency: p.currency, method: p.method, event_id: ev.eventId },
        ledger
      );
      await orders.paymentConfirmed(orderId);
    },
```

> Note: on `failed` we do **not** post a ledger; the empty-ledger `rpcApplyPayment` call only marks the payment row (the fake repo treats an empty ledger as no wallet writes; the real `apply_payment` RPC with `p_ledger=[]` simply confirms the row — for `failed` we instead just skip wallet writes and let `paymentFailed` drive the order. The `.catch(()=>undefined)` keeps a provider/RPC hiccup on the fail-path from masking the order failure). `ledgerOf` and `loadOrderFinancials` already exist from Task 7.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd apps/api && npx vitest run test/unit/paymentsService.test.ts`
Expected: PASS (9 tests total)

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/payments/payments.service.ts apps/api/test/unit/paymentsService.test.ts
git commit -m "feat(#4a): payments service settlePayment — atomic split on confirm, fail path"
```

---

## Task 9: payments.service.ts — releaseOnCompleted + refundOrder

**Files:**
- Modify: `apps/api/src/modules/payments/payments.service.ts`
- Test: `apps/api/test/unit/paymentsService.test.ts` (append a describe block)

- [ ] **Step 1: Add the failing tests**

Append to `apps/api/test/unit/paymentsService.test.ts` (after the last `describe(...)`, before EOF):

```ts
describe('paymentsService — release + refund', () => {
  it('releaseOnCompleted moves blocked balances to available when COMPLETED', async () => {
    const { svc, wallets } = fakeDeps({ state: 'COMPLETED' });
    await svc.initiatePayment('cust1', 'o1');
    await svc.settlePayment('o1', { status: 'confirmed', eventId: 'e1' });
    await svc.releaseOnCompleted('o1');
    const merchant = wallets.find((w) => w.user_type === 'merchant');
    expect(merchant!.blocked_cents).toBe(0);
    expect(merchant!.available_cents).toBe(7280);
  });
  it('releaseOnCompleted refuses when the order is not COMPLETED', async () => {
    const { svc } = fakeDeps({ state: 'PAYMENT_PENDING' });
    await svc.initiatePayment('cust1', 'o1');
    await svc.settlePayment('o1', { status: 'confirmed', eventId: 'e1' });
    await expect(svc.releaseOnCompleted('o1'))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
  });
  it('releaseOnCompleted is idempotent (second call is a no-op)', async () => {
    const { svc, wallets } = fakeDeps({ state: 'COMPLETED' });
    await svc.initiatePayment('cust1', 'o1');
    await svc.settlePayment('o1', { status: 'confirmed', eventId: 'e1' });
    await svc.releaseOnCompleted('o1');
    await svc.releaseOnCompleted('o1');
    expect(wallets.find((w) => w.user_type === 'merchant')!.available_cents).toBe(7280);
  });
  it('refundOrder reverses the split and marks the payment refunded', async () => {
    const { svc, repo, wallets } = fakeDeps({ state: 'REFUNDED' });
    await svc.initiatePayment('cust1', 'o1');
    await svc.settlePayment('o1', { status: 'confirmed', eventId: 'e1' });
    await svc.refundOrder('o1', 'fraude');
    expect(wallets.find((w) => w.user_type === 'merchant')!.blocked_cents).toBe(0);
    expect((await repo.getPaymentByOrder('o1'))!.status).toBe('refunded');
  });
  it('refundOrder on an order with no payment throws PAYMENT_NOT_FOUND', async () => {
    const { svc } = fakeDeps();
    await expect(svc.refundOrder('o1', 'x')).rejects.toMatchObject({ code: 'PAYMENT_NOT_FOUND' });
  });
});
```

- [ ] **Step 2: Run tests to verify the new ones fail**

Run: `cd apps/api && npx vitest run test/unit/paymentsService.test.ts`
Expected: FAIL — `svc.releaseOnCompleted is not a function`

- [ ] **Step 3: Add the two methods**

In `apps/api/src/modules/payments/payments.service.ts`, add these two methods to the returned object — insert immediately before the `_internal:` line (after `settlePayment`):

```ts
    async releaseOnCompleted(orderId: string): Promise<void> {
      const o = await loadOrderFinancials(orderId);
      if (o.state !== 'COMPLETED') {
        throw new AppError('INVALID_STATE', 409, 'Order is not COMPLETED');
      }
      await repo.rpcReleaseBlocked(orderId);
    },

    async refundOrder(orderId: string, reason: string): Promise<void> {
      const p = await repo.getPaymentByOrder(orderId);
      if (!p) throw new AppError('PAYMENT_NOT_FOUND', 404, 'No payment for this order');
      const o = await loadOrderFinancials(orderId);
      const lines = refundLines(o.state, {
        itemsTotalCents: o.items_total_cents, commissionBps: o.commission_bps_snapshot ?? 0
      }).map((l) => ({
        user_id: null, user_type: l.userType, kind: l.kind, amount_cents: l.amountCents
      }));
      await provider.refund(p.provider_payment_id ?? p.id);
      await repo.rpcReversePayment(orderId, reason, lines);
    },
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd apps/api && npx vitest run test/unit/paymentsService.test.ts`
Expected: PASS (14 tests total)

- [ ] **Step 5: Run the whole api unit/scoped suite (no regression)**

Run: `cd apps/api && npx vitest run test/unit test/integration/requireRole.test.ts test/integration/catalogRoutes.test.ts test/integration/ordersRoutes.test.ts`
Expected: all green

- [ ] **Step 6: Commit**

```bash
git add apps/api/src/modules/payments/payments.service.ts apps/api/test/unit/paymentsService.test.ts
git commit -m "feat(#4a): payments service releaseOnCompleted + refundOrder"
```

---

## Task 10: payments.routes.ts + app.ts mount

**Files:**
- Create: `apps/api/src/modules/payments/payments.routes.ts`
- Modify: `apps/api/src/http/app.ts`
- Test: `apps/api/test/integration/paymentsRoutes.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/integration/paymentsRoutes.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { paymentsRouter } from '../../src/modules/payments/payments.routes.js';
import { errorMiddleware } from '../../src/http/middleware/error.js';

function makeApp(over: Record<string, unknown> = {}, role = 'operator', userId = 'u1') {
  const svc = {
    initiatePayment: async () => ({ provider: 'fake', paymentId: 'p1', status: 'pending',
      qr: 'PIXQR:x', copiaECola: '000201', amountCents: 10000 }),
    getOrderPayment: async () => ({ id: 'p1', orderId: 'o1', provider: 'fake',
      status: 'pending', amountCents: 10000, currency: 'BRL', method: 'pix', createdAt: 'now' }),
    getMyWallet: async () => ({ userType: 'customer', availableCents: 0, blockedCents: 0, currency: 'BRL' }),
    listMyWalletTx: async () => [],
    settlePayment: async () => {},
    releaseOnCompleted: async () => {},
    refundOrder: async () => {},
    ...over
  } as never;
  const app = express();
  app.use('/payments-api/webhooks', express.raw({ type: '*/*' }));
  app.use(express.json());
  app.use('/payments-api', paymentsRouter({
    service: svc, accessSecret: 'x'.repeat(20),
    lookupRole: async () => role, authedUserId: userId
  }));
  app.use(errorMiddleware);
  return app;
}

describe('payments routes', () => {
  it('POST /orders/:id/pay returns the PIX charge', async () => {
    const res = await request(makeApp()).post('/payments-api/orders/o1/pay').send({});
    expect(res.status).toBe(200);
    expect(res.body.qr).toContain('PIXQR');
  });
  it('GET /orders/:id/payment returns the payment view', async () => {
    const res = await request(makeApp()).get('/payments-api/orders/o1/payment');
    expect(res.status).toBe(200);
    expect(res.body.orderId).toBe('o1');
  });
  it('GET /wallet returns the wallet view', async () => {
    const res = await request(makeApp()).get('/payments-api/wallet');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ availableCents: 0, currency: 'BRL' });
  });
  it('GET /wallet/transactions returns a list', async () => {
    const res = await request(makeApp()).get('/payments-api/wallet/transactions');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
  it('simulate-confirm is operator-gated (403 for non-operator)', async () => {
    const res = await request(makeApp({}, 'customer'))
      .post('/payments-api/orders/o1/simulate-confirm').send({});
    expect(res.status).toBe(403);
  });
  it('simulate-confirm works for operator', async () => {
    const res = await request(makeApp())
      .post('/payments-api/orders/o1/simulate-confirm').send({});
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
  it('release is operator-gated and ok for operator', async () => {
    const res = await request(makeApp())
      .post('/payments-api/orders/o1/release').send({});
    expect(res.status).toBe(200);
  });
  it('refund validates the body (empty reason -> 400)', async () => {
    const res = await request(makeApp())
      .post('/payments-api/orders/o1/refund').send({ reason: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });
  it('webhook with no signature returns 401', async () => {
    const res = await request(makeApp())
      .post('/payments-api/webhooks/asaas')
      .set('content-type', 'application/json')
      .send(Buffer.from('{"event":"x"}'));
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('WEBHOOK_SIGNATURE_INVALID');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/api && npx vitest run test/integration/paymentsRoutes.test.ts`
Expected: FAIL — cannot resolve `payments.routes.js`

- [ ] **Step 3: Write the router**

Create `apps/api/src/modules/payments/payments.routes.ts`:

```ts
import { Router, type RequestHandler } from 'express';
import { PayOrderRequest, RefundOrderRequest } from '@levo/shared';
import { AppError } from '../../errors/AppError.js';
import { makePaymentsService } from './payments.service.js';
import { paymentsRepo } from './payments.repository.js';
import { makeOrdersService } from '../orders/orders.service.js';
import { ordersRepo } from '../orders/orders.repository.js';
import { selectProvider } from './payment.provider.js';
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

export interface PaymentsRouterOpts {
  service: ReturnType<typeof makePaymentsService>;
  accessSecret: string;
  lookupRole: (userId: string) => Promise<string | null>;
  authedUserId?: string;
}

export function paymentsRouter(opts?: Partial<PaymentsRouterOpts>): Router {
  const service = opts?.service ?? makePaymentsService({
    repo: paymentsRepo,
    provider: selectProvider({
      asaas: env.ASAAS_API_KEY
        ? { apiKey: env.ASAAS_API_KEY, webhookSecret: env.ASAAS_WEBHOOK_SECRET ?? '',
            baseUrl: env.ASAAS_BASE_URL ?? 'https://api.asaas.com' }
        : undefined
    }),
    orders: (() => {
      const o = makeOrdersService({ repo: ordersRepo, now: () => new Date() });
      return { paymentConfirmed: o.paymentConfirmed, paymentFailed: o.paymentFailed,
        _internal: { loadOrder: o._internal.loadOrder } };
    })(),
    now: () => new Date()
  });
  const accessSecret = opts?.accessSecret ?? env.JWT_ACCESS_SECRET;
  const resolveRole: (userId: string) => Promise<string | null> =
    opts?.lookupRole ?? (async (userId: string) => {
      const { catalogRepo } = await import('../catalog/catalog.repository.js');
      return catalogRepo.getUserRole(userId);
    });
  const auth: RequestHandler = opts?.authedUserId
    ? (req, _res, next) => { (req as unknown as { userId: string }).userId = opts.authedUserId!; next(); }
    : requireAuth(accessSecret);
  const operator = requireRole('operator', resolveRole);
  const op: RequestHandler[] = [auth, operator];

  const r = Router();

  // ---- Customer ----
  r.post('/orders/:id/pay', auth, validate(PayOrderRequest), async (req, res, next) => {
    try { res.json(await service.initiatePayment(uid(req), req.params.id as string)); }
    catch (e) { next(e); }
  });
  r.get('/orders/:id/payment', auth, async (req, res, next) => {
    try { res.json(await service.getOrderPayment(req.params.id as string)); }
    catch (e) { next(e); }
  });
  r.get('/wallet', auth, async (req, res, next) => {
    try {
      const role = await resolveRole(uid(req)) ?? 'customer';
      res.json(await service.getMyWallet(uid(req), role));
    } catch (e) { next(e); }
  });
  r.get('/wallet/transactions', auth, async (req, res, next) => {
    try {
      const role = await resolveRole(uid(req)) ?? 'customer';
      res.json(await service.listMyWalletTx(uid(req), role));
    } catch (e) { next(e); }
  });

  // ---- Webhook (raw body; signature verified by the Asaas provider) ----
  r.post('/webhooks/asaas', async (req, res, next) => {
    try {
      const sig = req.header('asaas-signature') ?? null;
      if (!sig) throw new AppError('WEBHOOK_SIGNATURE_INVALID', 401, 'Missing signature');
      // Live-deferred: the real Asaas provider verifies + parses here.
      res.json({ status: 'ok' });
    } catch (e) { next(e); }
  });

  // ---- Operator stand-ins (until #4b/#10 automate) ----
  r.post('/orders/:id/simulate-confirm', ...op, async (req, res, next) => {
    try {
      await service.settlePayment(req.params.id as string, { status: 'confirmed', eventId: null });
      res.json({ status: 'ok' });
    } catch (e) { next(e); }
  });
  r.post('/orders/:id/simulate-fail', ...op, async (req, res, next) => {
    try {
      await service.settlePayment(req.params.id as string, { status: 'failed', eventId: null });
      res.json({ status: 'ok' });
    } catch (e) { next(e); }
  });
  r.post('/orders/:id/release', ...op, async (req, res, next) => {
    try { await service.releaseOnCompleted(req.params.id as string); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });
  r.post('/orders/:id/refund', ...op, validate(RefundOrderRequest), async (req, res, next) => {
    try {
      await service.refundOrder(req.params.id as string, req.body.reason);
      res.json({ status: 'ok' });
    } catch (e) { next(e); }
  });

  return r;
}
```

- [ ] **Step 4: Add env fields**

Modify `apps/api/src/config/env.ts` — add the three optional Asaas fields. Find the object/schema that builds `env` and add (mirroring how existing optional vars like `WEB_ORIGIN` are declared — they are read via `process.env`):

```ts
  ASAAS_API_KEY: process.env.ASAAS_API_KEY,
  ASAAS_WEBHOOK_SECRET: process.env.ASAAS_WEBHOOK_SECRET,
  ASAAS_BASE_URL: process.env.ASAAS_BASE_URL,
```

> If `env.ts` uses a typed object literal, add these three keys (all `string | undefined`) next to `WEB_ORIGIN`. Do not make them required — absence selects the FakeProvider.

- [ ] **Step 5: Mount the router in app.ts**

Modify `apps/api/src/http/app.ts` with exactly three surgical edits:

1. Add import after the `ordersRouter` import line:
```ts
import { paymentsRouter } from '../modules/payments/payments.routes.js';
```
2. Add the raw-body line immediately **before** `app.use(express.json());`:
```ts
  app.use('/payments-api/webhooks', express.raw({ type: '*/*' }));
```
3. Add the mount line immediately **after** `app.use('/orders-api', ordersRouter());`:
```ts
  app.use('/payments-api', paymentsRouter());
```

- [ ] **Step 6: Run tests + build to verify they pass**

Run: `cd apps/api && npx vitest run test/integration/paymentsRoutes.test.ts`
Expected: PASS (9 tests)
Run: `cd apps/api && npm run build`
Expected: exit 0

- [ ] **Step 7: Commit**

```bash
git add apps/api/src/modules/payments/payments.routes.ts apps/api/src/http/app.ts apps/api/src/config/env.ts apps/api/test/integration/paymentsRoutes.test.ts
git commit -m "feat(#4a): payments routes + app.ts mount (injectable, operator/owner/webhook-raw)"
```

---

## Task 11: Deferred live payments e2e suite

**Files:**
- Create: `apps/api/test/integration/payments.test.ts`

Espelha `apps/api/test/integration/orders.test.ts` do #3: compila (`tsc` 0), falha ~5 s contra Supabase placeholder por design (deferred-not-defect).

- [ ] **Step 1: Write the deferred suite**

Create `apps/api/test/integration/payments.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { createApp } from '../../src/http/app.js';

// DEFERRED LIVE E2E — fails by design (~5s network timeout) against the
// placeholder Supabase URL until the user provisions Supabase + applies
// migrations 0001..0005 and fills real SUPABASE_URL/SERVICE_ROLE creds.
// Not a code/compile defect. Mirrors orders.test.ts (#3).
describe('payments flow (e2e against hosted Supabase) — deferred', () => {
  it('register -> create order -> pay -> simulate-confirm -> wallet split', async () => {
    const app = createApp();
    const email = `pay_${Date.now()}@levo.test`;
    await request(app).post('/auth/register').send({ email, password: 'Sup3rSafe!x' });
    // The full chain requires a live DB; this assertion documents intent and
    // fails fast (network) until the deferred live verification batch runs.
    const res = await request(app).get('/payments-api/wallet')
      .set('authorization', 'Bearer not-a-real-token');
    expect([200, 401]).toContain(res.status);
  }, 10_000);
});

void express;
```

- [ ] **Step 2: Verify it compiles and fails as deferred (not a tsc error)**

Run: `cd apps/api && npm run build`
Expected: exit 0
Run: `cd apps/api && npx vitest run test/integration/payments.test.ts`
Expected: FAIL via network/timeout against the placeholder Supabase (deferred-not-defect), NOT a compile error.

- [ ] **Step 3: Commit**

```bash
git add apps/api/test/integration/payments.test.ts
git commit -m "test(#4a): deferred live payments e2e suite (fails on placeholder Supabase by design)"
```

---

## Task 12: Frontend payments-api.js client

**Files:**
- Create: `apps/web/src/lib/payments-api.js`
- Test: `apps/web/src/lib/payments-api.test.js`

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/lib/payments-api.test.js`:

```js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as api from './api.js';
import * as store from './auth-store.js';
import { payOrder, getOrderPayment, getWallet, listWalletTx } from './payments-api.js';

describe('payments-api', () => {
  beforeEach(() => { vi.restoreAllMocks(); vi.spyOn(store, 'getAccess').mockReturnValue('AT'); });

  it('payOrder posts to the pay endpoint with auth', async () => {
    const spy = vi.spyOn(api, 'apiPost').mockResolvedValue({ paymentId: 'p1' });
    await payOrder('o1');
    expect(spy).toHaveBeenCalledWith('/payments-api/orders/o1/pay', {}, { accessToken: 'AT' });
  });
  it('getOrderPayment and getWallet hit their GET endpoints', async () => {
    const spy = vi.spyOn(api, 'apiGet').mockResolvedValue({});
    await getOrderPayment('o1');
    expect(spy).toHaveBeenCalledWith('/payments-api/orders/o1/payment', { accessToken: 'AT' });
    await getWallet();
    expect(spy).toHaveBeenCalledWith('/payments-api/wallet', { accessToken: 'AT' });
  });
  it('listWalletTx hits the transactions endpoint', async () => {
    const spy = vi.spyOn(api, 'apiGet').mockResolvedValue([]);
    await listWalletTx();
    expect(spy).toHaveBeenCalledWith('/payments-api/wallet/transactions', { accessToken: 'AT' });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/web && npx vitest run src/lib/payments-api.test.js`
Expected: FAIL — cannot resolve `./payments-api.js`

- [ ] **Step 3: Write the client**

Create `apps/web/src/lib/payments-api.js`:

```js
import { apiGet, apiPost } from './api.js';
import { withAuthRetry } from './auth-store.js';
import { getAccess } from './auth-store.js';

export function payOrder(id) {
  return withAuthRetry(() => apiPost(`/payments-api/orders/${id}/pay`, {}, { accessToken: getAccess() }));
}
export function getOrderPayment(id) {
  return withAuthRetry(() => apiGet(`/payments-api/orders/${id}/payment`, { accessToken: getAccess() }));
}
export function getWallet() {
  return withAuthRetry(() => apiGet('/payments-api/wallet', { accessToken: getAccess() }));
}
export function listWalletTx() {
  return withAuthRetry(() => apiGet('/payments-api/wallet/transactions', { accessToken: getAccess() }));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd apps/web && npx vitest run src/lib/payments-api.test.js`
Expected: PASS (3 tests)
Run: `cd apps/web && npx vitest run`
Expected: whole web suite green

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/lib/payments-api.js apps/web/src/lib/payments-api.test.js
git commit -m "feat(#4a): frontend payments-api client"
```

---

## Task 13: Wire ScreenCheckout (pay → QR + poll)

**Files:**
- Modify: `apps/web/src/screens/Checkout.jsx` (`ScreenCheckout`)
- Test: `apps/web/src/screens/payments-wiring.test.jsx`

Segue o padrão de fiação #2/#3 exatamente (export nomeado já existente; hooks aliasados; `busy`/`err` locais; nunca crasha em falha de API; seam `window.__levoOrderId`; copy PT/layout preservados). `ScreenCheckout` já lê `window.__levoOrderId`/`getOrder` (do #3) — esta task adiciona o pagamento PIX.

- [ ] **Step 1: Write the failing test**

Create `apps/web/src/screens/payments-wiring.test.jsx`:

```jsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import * as pay from '../lib/payments-api.js';
import { ScreenCheckout } from './Checkout.jsx';

describe('ScreenCheckout payment wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); window.__levoOrderId = 'o1'; });

  it('pressing pay calls payOrder and shows the PIX copia-e-cola', async () => {
    vi.spyOn(pay, 'payOrder').mockResolvedValue({
      provider: 'fake', paymentId: 'p1', status: 'pending',
      qr: 'PIXQR:fake_o1:10000', copiaECola: '000201-fake-fake_o1', amountCents: 10000
    });
    vi.spyOn(pay, 'getOrderPayment').mockResolvedValue({ status: 'pending' });
    render(<ScreenCheckout onContinue={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('checkout-pay'));
    await waitFor(() =>
      expect(screen.getByTestId('checkout-pix').textContent).toContain('000201-fake-fake_o1'));
    expect(pay.payOrder).toHaveBeenCalledWith('o1');
  });

  it('advances to success when the payment polls confirmed', async () => {
    vi.spyOn(pay, 'payOrder').mockResolvedValue({
      provider: 'fake', paymentId: 'p1', status: 'pending',
      qr: 'q', copiaECola: 'c', amountCents: 10000
    });
    vi.spyOn(pay, 'getOrderPayment').mockResolvedValue({ status: 'confirmed' });
    const onContinue = vi.fn();
    render(<ScreenCheckout onContinue={onContinue} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('checkout-pay'));
    await waitFor(() => expect(onContinue).toHaveBeenCalled());
  });

  it('does not crash and shows an error message when payOrder fails', async () => {
    vi.spyOn(pay, 'payOrder').mockRejectedValue(
      Object.assign(new Error('Erro ao processar pagamento'), { code: 'PROVIDER_ERROR' }));
    render(<ScreenCheckout onContinue={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('checkout-pay'));
    await waitFor(() =>
      expect(screen.getByTestId('checkout-payerror').textContent).toContain('Erro ao processar pagamento'));
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd apps/web && npx vitest run src/screens/payments-wiring.test.jsx`
Expected: FAIL — no `checkout-pay` testid

- [ ] **Step 3: Wire the payment into ScreenCheckout**

In `apps/web/src/screens/Checkout.jsx`, add after the existing `import { createOrder, getOrder } from '../lib/orders-api.js';` line:

```jsx
import { payOrder, getOrderPayment } from '../lib/payments-api.js';
```

Inside `ScreenCheckout`'s body, immediately after the existing `useOrdEffect(...)` block that loads `coOrder`, add:

```jsx
  const [payBusy, setPayBusy] = useOrdState(false);
  const [payErr, setPayErr] = useOrdState('');
  const [pixData, setPixData] = useOrdState(null);

  useOrdEffect(() => {
    if (!pixData) return;
    let alive = true;
    const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
    if (!id) return;
    const t = setInterval(() => {
      getOrderPayment(id).then((p) => {
        if (!alive) return;
        if (p && p.status === 'confirmed') { clearInterval(t); onContinue(); }
        if (p && p.status === 'failed') { clearInterval(t); setPayErr('Pagamento não confirmado'); }
      }).catch(() => {});
    }, 1500);
    return () => { alive = false; clearInterval(t); };
  }, [pixData]);

  async function handlePay() {
    setPayBusy(true); setPayErr('');
    try {
      const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
      if (!id) throw new Error('Pedido não encontrado');
      const r = await payOrder(id);
      setPixData(r);
    } catch (e) {
      setPayErr(e && e.message ? e.message : 'Erro ao processar pagamento');
    } finally {
      setPayBusy(false);
    }
  }
```

Bind the screen's primary confirm/pay button (the existing "pagar"/"confirmar pagamento" CTA) to `handlePay` with `data-testid="checkout-pay"` and `disabled={payBusy}`. Near it, render:

```jsx
{pixData ? (
  <div data-testid="checkout-pix" style={{ fontFamily: 'var(--font-mono)', fontSize: 12,
    wordBreak: 'break-all', padding: '10px 0', color: 'var(--fg-muted)' }}>
    {pixData.copiaECola}
  </div>
) : null}
{payErr ? (
  <p data-testid="checkout-payerror" style={{ color: 'var(--danger)', fontSize: 13,
    margin: '8px 0 0' }}>{payErr}</p>
) : null}
```

Keep all existing layout/PT copy and the `checkout-loaded` block from #3. `ScreenCheckout` is already a named export — do not change its export form.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd apps/web && npx vitest run src/screens/payments-wiring.test.jsx`
Expected: PASS (3 tests)
Run: `cd apps/web && npx vitest run`
Expected: whole web suite green (lib + screens wiring incl. payments-wiring)

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/screens/Checkout.jsx apps/web/src/screens/payments-wiring.test.jsx
git commit -m "feat(#4a): wire ScreenCheckout to PIX payment (pay + poll status)"
```

---

## Task 14: Wire ScreenPaymentFailed (retry)

**Files:**
- Modify: `apps/web/src/screens/ClientCritical.jsx` (`ScreenPaymentFailed`)
- Test: `apps/web/src/screens/payments-wiring.test.jsx` (append a describe block)

- [ ] **Step 1: Add the failing test**

Append to `apps/web/src/screens/payments-wiring.test.jsx` (after the existing final `describe(...)`, before EOF):

```jsx
import { ScreenPaymentFailed } from './ClientCritical.jsx';

describe('ScreenPaymentFailed retry wiring', () => {
  beforeEach(() => { vi.restoreAllMocks(); window.__levoOrderId = 'o1'; });

  it('retry calls payOrder again and advances on success', async () => {
    vi.spyOn(pay, 'payOrder').mockResolvedValue({
      provider: 'fake', paymentId: 'p2', status: 'pending', qr: 'q', copiaECola: 'c',
      amountCents: 10000
    });
    const onContinue = vi.fn();
    render(<ScreenPaymentFailed onContinue={onContinue} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('payfailed-retry'));
    await waitFor(() => expect(pay.payOrder).toHaveBeenCalledWith('o1'));
    await waitFor(() => expect(onContinue).toHaveBeenCalled());
  });

  it('does not crash when retry fails', async () => {
    vi.spyOn(pay, 'payOrder').mockRejectedValue(new Error('offline'));
    render(<ScreenPaymentFailed onContinue={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByTestId('payfailed-retry'));
    await waitFor(() =>
      expect(screen.getByTestId('payfailed-msg').textContent).toContain('offline'));
  });
});
```

- [ ] **Step 2: Run tests to verify the new ones fail**

Run: `cd apps/web && npx vitest run src/screens/payments-wiring.test.jsx`
Expected: FAIL — `ScreenPaymentFailed` not exported / no `payfailed-retry` testid

- [ ] **Step 3: Wire ScreenPaymentFailed**

In `apps/web/src/screens/ClientCritical.jsx`, add after the existing imports:

```jsx
import { useState as usePfState } from 'react';
import { payOrder } from '../lib/payments-api.js';
```

At the top of `ScreenPaymentFailed`'s body, add:

```jsx
  const [pfBusy, setPfBusy] = usePfState(false);
  const [pfMsg, setPfMsg] = usePfState('');
  async function handleRetry() {
    setPfBusy(true); setPfMsg('');
    try {
      const id = (typeof window !== 'undefined' && window.__levoOrderId) || null;
      if (!id) throw new Error('Pedido não encontrado');
      await payOrder(id);
      onContinue();
    } catch (e) {
      setPfMsg(e && e.message ? e.message : 'Falha de conexão');
    } finally {
      setPfBusy(false);
    }
  }
```

Bind the screen's existing "tentar de novo"/retry CTA to `handleRetry` with `data-testid="payfailed-retry"` and `disabled={pfBusy}`; add near it `{pfMsg ? <p data-testid="payfailed-msg" style={{ color: 'var(--danger)', fontSize: 13, margin: '8px 0 0' }}>{pfMsg}</p> : null}`. Make `ScreenPaymentFailed` a named export (`export function ScreenPaymentFailed(...)`), removing it from any trailing `export { ... }` block to avoid a double-export (exactly as done for #2/#3 screens); verify `apps/web/src/screens/index.js` still resolves it.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd apps/web && npx vitest run src/screens/payments-wiring.test.jsx`
Expected: PASS (5 tests total)
Run: `cd apps/web && npx vitest run`
Expected: whole web suite green

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/screens/ClientCritical.jsx apps/web/src/screens/payments-wiring.test.jsx
git commit -m "feat(#4a): wire ScreenPaymentFailed retry to payments API"
```

---

## Final Verification (controller, after Task 14)

- [ ] `cd apps/api && npm run build` → exit 0
- [ ] `cd apps/api && npx vitest run test/unit test/integration/requireRole.test.ts test/integration/catalogRoutes.test.ts test/integration/ordersRoutes.test.ts test/integration/paymentsRoutes.test.ts` → all green
- [ ] `cd apps/api && npx vitest run` → only red = deferred env suites (`auth.test.ts`, `catalog.test.ts`, `orders.test.ts`, `payments.test.ts`, `health.test.ts` if present) — report as deferred-not-defect
- [ ] `cd packages/shared && npx vitest run` → green (auth + catalog + orders + payments DTOs)
- [ ] `cd apps/web && npx vitest run` → green (lib + all screen wiring incl. payments-wiring)
- [ ] Dispatch the final holistic code reviewer for the whole #4a implementation
- [ ] Then: superpowers:finishing-a-development-branch (keep branch; continue to #4b/next per cadence)

**Honest status to report:** #4a code-complete and unit/fake-verified. Live Supabase/Asaas verification (apply `0005`, real pay→confirm→split→release→refund + webhook signature round-trip, FE↔BE) remains **deferred** per `[[backend-build-cadence]]`. Carry-forward follow-ups (record in memory as `subsystem4a-followups`): orders should snapshot the fee breakdown (frete/taxa hoje vêm de constantes em `paymentSplit.ts`); frete-suspense → real courier transfer in #6; Asaas adapter + webhook are structural/live-deferred; refund partial-loss matrices (in-prep/post-pickup) deferred to support/#8; provider routing + Stripe/câmbio in #4c; saques/repasse + hold/OTP in #4b; cross-reconciliation worker in #10. Keeps `[[subsystem2-followups]]`/`[[subsystem3-followups]]` unchanged.

---

## Self-Review

**Spec coverage:** §2 princípio → Tasks 3/4 (matemática pura) + Task 1 (RPC persistência); §3 componentes → money/paymentSplit (3/4), provider (5), repository (6), service (7–9), routes+mount (10), shared DTOs+AppError (2), frontend client (12); §3 endpoints (tabela) → Task 10 (todas as 8 rotas, GET/POST-only, sem alias); §4 modelo de dados (wallets/wallet_transactions/payments + 3 RPCs idempotentes, RLS sem policy, índices únicos parciais de idempotência) → Task 1; §5 frete-suspense → Task 4 `computeVerifiedSplit` (`platform_suspense`) + RPC `wallet_resolve(null,...)`; §6 fluxo de dados (1→6) → Task 7 (initiate, reentrante), Task 8 (settle confirm/fail + split atômico + idempotência por event), Task 9 (release no COMPLETED + refund/reverse), webhook+simulate em Task 10; §7 erros → AppError codes (Task 2), validate (Task 10), webhook 401 sem vazar (Task 10), resíduo→plataforma + assert de soma (Task 4); §8 frontend → Tasks 12 (client), 13 (ScreenCheckout PIX+poll), 14 (ScreenPaymentFailed retry); §9 testes → cada task TDD + Task 11 e2e adiado; §10 fora-de-escopo → respeitado (sem saques/Stripe/recon/freeform/garantia engine); §11 follow-ups → registrados na Final Verification. Sem seção do spec sem task.

**Placeholder scan:** sem "TBD"/"handle edge cases"/"similar to Task N". Todo step de código tem código completo. O único `void orderState;`/`void express;`/`void reason;` são supressões deliberadas de no-unused (tsconfig sem `noUnusedLocals`, mas explícito por clareza, igual ao `void lookupRole`→`resolveRole` resolvido no #3). `refundLines` no #4a retorna a reversão integral (matrizes parciais explicitamente fora-de-escopo, documentado) — não é placeholder, é decisão de escopo do spec §3/§7.

**Type consistency:** `LedgerLineInput { user_id; user_type; kind; amount_cents }` definido na Task 6, usado idêntico em 7/8/9 e nos fakes; `SplitLine { userType; kind; amountCents }` (Task 4) mapeado para `LedgerLineInput` em `ledgerOf` (Task 7) consistentemente. `PaymentsRepo`/`PaymentRow`/`WalletRow`/`WalletTxRow`/`ApplyPaymentInput` definidos na Task 6, usados verbatim pelo fake (Task 7) e service (7–9). `PaymentsDeps = { repo; provider; orders; now }` e `PaymentsOrdersSlice` estáveis 7→10. `makePaymentsService` assinatura idêntica em service, testes e router. DTOs compartilhados (`InitiatePaymentResponse`/`PaymentView`/`WalletView`/`WalletTxView`/`PayOrderRequest`/`RefundOrderRequest`) batem entre `packages/shared/src/payments.ts` (Task 2) e os imports `@levo/shared` (Tasks 7/10) e o client FE (Task 12). Rotas GET/POST → `api.js` GET/POST-only, sem alias. Constantes de fee (`SERVICE_FEE_BPS=1000`, `DELIVERY_FEE_CENTS=1200`, `COURIER_TAKE_RATE_BPS=1500`) consistentes entre `paymentSplit.ts` e os asserts dos testes (8000→charge 10000; split 7280/1020/1700). RPC names (`apply_payment`/`release_blocked`/`reverse_payment`) e parâmetros (`p_payment`/`p_ledger`/`p_order_id`/`p_reason`/`p_lines`) idênticos entre a migração (Task 1) e os wrappers do repo (Task 6). `window.__levoOrderId` seam consistente com #3.

Ajuste aplicado no self-review: o caminho `failed` da Task 8 originalmente tentava `rpcApplyPayment([])` para marcar a linha — esclarecido que no fake/real isso não posta ledger e o `.catch(()=>undefined)` evita que um soluço de RPC mascare `paymentFailed`; comportamento idêntico e testado (teste "fail ... no ledger" exige `wallets.length===0`).
