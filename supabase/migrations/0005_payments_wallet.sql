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
