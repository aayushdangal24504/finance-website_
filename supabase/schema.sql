-- Loom finance schema
-- Run this in the Supabase SQL editor. All business records are tenant-scoped by auth.uid().
create extension if not exists pgcrypto;

create table if not exists public.loom_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  workspace_name text not null default 'My studio',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.loom_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('income', 'expense', 'product')),
  color text,
  created_at timestamptz not null default now(),
  unique (user_id, name, kind)
);

create table if not exists public.loom_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  hourly_rate numeric(12,2) not null default 500,
  default_margin numeric(5,2) not null default 57,
  currency text not null default 'NPR',
  price_rounding text not null default '50' check (price_rounding in ('exact', '10', '50', '100', '500', '1000')),
  theme text not null default 'dark',
  notifications_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.loom_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount numeric(14,2) not null check (amount >= 0),
  category_id uuid references public.loom_categories(id) on delete set null,
  category_name text,
  description text not null,
  transaction_date date not null default current_date,
  payment_method text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.loom_products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.loom_categories(id) on delete set null,
  category_name text,
  name text not null,
  description text,
  image_path text,
  labor_hours numeric(8,2) not null default 0,
  hourly_rate numeric(12,2) not null default 500,
  other_costs numeric(12,2) not null default 0,
  profit_margin numeric(5,2) not null default 57,
  selling_price numeric(14,2) not null default 0,
  total_cost numeric(14,2) not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.loom_products add column if not exists category_name text;

create table if not exists public.loom_product_materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.loom_products(id) on delete cascade,
  name text not null,
  quantity text,
  cost numeric(14,2) not null default 0 check (cost >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.loom_receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  transaction_id uuid references public.loom_transactions(id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  file_size integer,
  created_at timestamptz not null default now()
);

create table if not exists public.loom_activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Helpful indexes for the dashboard and timeline.
create index if not exists loom_transactions_user_date_idx on public.loom_transactions(user_id, transaction_date desc);
create index if not exists loom_transactions_user_type_idx on public.loom_transactions(user_id, type);
create index if not exists loom_products_user_created_idx on public.loom_products(user_id, created_at desc);
create index if not exists loom_product_materials_product_idx on public.loom_product_materials(product_id, sort_order);
create index if not exists loom_activity_logs_user_created_idx on public.loom_activity_logs(user_id, created_at desc);

-- Keep updated_at server managed.
create or replace function public.loom_set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists loom_profiles_updated_at on public.loom_profiles;
create trigger loom_profiles_updated_at before update on public.loom_profiles for each row execute procedure public.loom_set_updated_at();
drop trigger if exists loom_settings_updated_at on public.loom_settings;
create trigger loom_settings_updated_at before update on public.loom_settings for each row execute procedure public.loom_set_updated_at();
drop trigger if exists loom_transactions_updated_at on public.loom_transactions;
create trigger loom_transactions_updated_at before update on public.loom_transactions for each row execute procedure public.loom_set_updated_at();
drop trigger if exists loom_products_updated_at on public.loom_products;
create trigger loom_products_updated_at before update on public.loom_products for each row execute procedure public.loom_set_updated_at();

-- Provision defaults when a user signs up.
create or replace function public.loom_handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.loom_profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email));
  insert into public.loom_settings (user_id) values (new.id);
  return new;
end; $$;

drop trigger if exists loom_on_auth_user_created on auth.users;
create trigger loom_on_auth_user_created after insert on auth.users for each row execute procedure public.loom_handle_new_user();

-- RLS: every row is isolated to the signed-in user.
alter table public.loom_profiles enable row level security;
alter table public.loom_categories enable row level security;
alter table public.loom_settings enable row level security;
alter table public.loom_transactions enable row level security;
alter table public.loom_products enable row level security;
alter table public.loom_product_materials enable row level security;
alter table public.loom_receipts enable row level security;
alter table public.loom_activity_logs enable row level security;

drop policy if exists loom_profiles_owner on public.loom_profiles;
create policy loom_profiles_owner on public.loom_profiles for all using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists loom_categories_owner on public.loom_categories;
create policy loom_categories_owner on public.loom_categories for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists loom_settings_owner on public.loom_settings;
create policy loom_settings_owner on public.loom_settings for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists loom_transactions_owner on public.loom_transactions;
create policy loom_transactions_owner on public.loom_transactions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists loom_products_owner on public.loom_products;
create policy loom_products_owner on public.loom_products for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists loom_product_materials_owner on public.loom_product_materials;
create policy loom_product_materials_owner on public.loom_product_materials for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists loom_receipts_owner on public.loom_receipts;
create policy loom_receipts_owner on public.loom_receipts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists loom_activity_logs_owner on public.loom_activity_logs;
create policy loom_activity_logs_owner on public.loom_activity_logs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Storage setup for receipt images. Upload paths should be `${auth.uid()}/...`.
insert into storage.buckets (id, name, public) values ('loom_receipts', 'loom_receipts', false) on conflict (id) do nothing;
drop policy if exists loom_receipts_storage_read on storage.objects;
create policy loom_receipts_storage_read on storage.objects for select to authenticated using (bucket_id = 'loom_receipts' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists loom_receipts_storage_insert on storage.objects;
create policy loom_receipts_storage_insert on storage.objects for insert to authenticated with check (bucket_id = 'loom_receipts' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists loom_receipts_storage_delete on storage.objects;
create policy loom_receipts_storage_delete on storage.objects for delete to authenticated using (bucket_id = 'loom_receipts' and (storage.foldername(name))[1] = auth.uid()::text);
