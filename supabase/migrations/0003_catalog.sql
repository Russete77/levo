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
