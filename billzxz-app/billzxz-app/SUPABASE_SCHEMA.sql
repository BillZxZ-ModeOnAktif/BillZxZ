-- ═══════════════════════════════════════════════════════════
--  BillZxZ Store — Supabase SQL Schema (No Email)
--  Jalankan ini di: Supabase Dashboard > SQL Editor
-- ═══════════════════════════════════════════════════════════

create table if not exists public.users (
  id            uuid primary key default gen_random_uuid(),
  username      text not null unique,
  password_hash text not null,
  created_at    timestamptz default now()
);

create table if not exists public.rows (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users(id) on delete cascade,
  position   integer not null default 0,
  nama       text default '',
  modal      numeric(15,2),
  qty        numeric(15,2),
  harga      numeric(15,2),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_rows_user_id on public.rows(user_id);
create index if not exists idx_rows_position on public.rows(user_id, position);

alter table public.users disable row level security;
alter table public.rows  disable row level security;
