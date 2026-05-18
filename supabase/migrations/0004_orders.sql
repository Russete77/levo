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
