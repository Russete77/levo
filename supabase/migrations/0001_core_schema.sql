create extension if not exists "pgcrypto";

create type order_flow as enum ('verified','freeform');
create type order_state as enum (
  'CREATED','PAYMENT_PENDING','PAYMENT_FAILED','IN_DELIVERY','DELIVERED',
  'COMPLETED','CANCELED_BY_CUSTOMER','DISPUTED','REFUNDED',
  'AWAITING_MERCHANT_ACCEPT','MERCHANT_ACCEPTED','MERCHANT_REJECTED',
  'MERCHANT_TIMEOUT','PREPARING','AWAITING_COURIER','COURIER_ASSIGNED',
  'COURIER_AT_PICKUP','PICKED_UP','NO_COURIER_AVAILABLE',
  'BROADCASTING','NEGOTIATING_VALUE','VALUE_AGREED','AWAITING_PAYMENT',
  'PURCHASING','RECEIPT_PHOTO_PENDING','VALUE_OVERFLOW_ALERT','RECONCILED'
);

create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  full_name text not null,
  phone text,
  phone_verified_at timestamptz,
  context_mode text check (context_mode in ('tourist','resident','guest')),
  email_verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table email_verification_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  code text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create table refresh_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table establishments (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references users(id),
  cnpj text,
  name text not null,
  pix_key text,
  status text not null default 'pending',
  commission_bps int not null default 900,
  created_at timestamptz not null default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references establishments(id) on delete cascade,
  name text not null,
  price_cents bigint not null,
  photo_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references users(id),
  establishment_id uuid references establishments(id),
  flow order_flow not null,
  state order_state not null default 'CREATED',
  total_cents bigint not null default 0,
  created_at timestamptz not null default now()
);

-- cap. 10.4
create table order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  event_type text not null,
  from_state order_state,
  to_state order_state,
  actor_type text,
  actor_id uuid,
  triggered_by text,
  payload_json jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

-- cap. 11.4.1
create table wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  user_type text check (user_type in ('customer','courier','merchant','lodging')),
  available_cents bigint not null default 0,
  blocked_cents bigint not null default 0,
  currency text default 'BRL',
  updated_at timestamptz default now()
);

create table wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid references wallets(id),
  order_id uuid references orders(id),
  type text check (type in ('credit_blocked','credit_available','debit_withdraw','debit_chargeback','credit_adjustment','debit_adjustment')),
  amount_cents bigint not null,
  balance_after_cents bigint not null,
  reference text,
  provider text,
  created_at timestamptz default now()
);

-- cap. 11.4.2
create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id),
  provider text check (provider in ('asaas','stripe')),
  provider_payment_id text,
  amount_cents bigint not null,
  currency text not null,
  fx_rate numeric,
  amount_brl_cents bigint,
  status text,
  method text,
  raw_response jsonb,
  created_at timestamptz default now()
);

-- RLS backstop: enabled everywhere; the API uses service_role.
alter table users enable row level security;
alter table email_verification_codes enable row level security;
alter table refresh_tokens enable row level security;
alter table establishments enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table order_events enable row level security;
alter table wallets enable row level security;
alter table wallet_transactions enable row level security;
alter table payments enable row level security;
