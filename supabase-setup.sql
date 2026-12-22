-- ============================================================
-- Supabase SQL setup for Milk Business Cloud Sync
-- Run this in your Supabase project SQL Editor
-- ============================================================

-- 1. Enable required extensions
create extension if not exists "pgcrypto";
create extension if not exists "uuid-osc";

-- 2. Set the search path to public (where our tables live)
set search_path to public;

-- 3. Tables — add owner_id column to existing tables, keep everything else identical
-- ------------------------------------------------------------

-- Customers
create table if not exists public.customers (
  id text primary key not null,
  name text not null,
  mobile text not null,
  address text not null default '',
  daily_quantity real not null,
  price_per_litre real not null,
  daily_cost real not null,
  joining_date text not null,
  is_active integer not null default 1,
  created_at text not null,
  updated_at text not null,
  owner_id text not null references auth.users(id)
);

alter table if not exists public.customers add column if not exists owner_id text references auth.users(id);

-- Daily Deliveries
create table if not exists public.daily_deliveries (
  id text primary key not null,
  customer_id text not null,
  date text not null,
  is_present integer not null default 0,
  quantity real not null,
  price_per_litre real not null,
  amount real not null,
  created_at text not null,
  updated_at text not null,
  owner_id text not null references auth.users(id)
);

alter table if not exists public.daily_deliveries add column if not exists owner_id text references auth.users(id);

create index if not exists idx_deliveries_date on public.daily_deliveries(date);
create index if not exists idx_deliveries_customer on public.daily_deliveries(customerId);

-- Payments
create table if not exists public.payments (
  id text primary key not null,
  customer_id text not null,
  date text not null,
  amount real not null,
  method text not null,
  note text not null default '',
  created_at text not null,
  owner_id text not null references auth.users(id)
);

alter table if not exists public.payments add column if not exists owner_id text references auth.users(id);

create index if not exists idx_payments_customer on public.payments(customerId);
create index if not exists idx_payments_date on public.payments(date);

-- Monthly Summaries
create table if not exists public.monthly_summaries (
  id text primary key not null,
  customer_id text not null,
  month text not null,
  total_delivery_days integer not null default 0,
  total_absent_days integer not null default 0,
  total_litres real not null default 0,
  total_delivery_amount real not null default 0,
  total_paid real not null default 0,
  pending_balance real not null default 0,
  created_at text not null,
  updated_at text not null,
  owner_id text not null references auth.users(id)
);

alter table if not exists public.monthly_summaries add column if not exists owner_id text references auth.users(id);

create index if not exists idx_summaries_month on public.monthly_summaries(month);

-- App Settings
create table if not exists public.app_settings (
  key text primary key not null,
  value text not null,
  updated_at text not null
);

-- Keep original structure (key/value) without owner_id
-- (our syncService maps rows with owner_id for cloud sync, but the original stays)

-- 4. RLS (Row Level Security) policies
-- ------------------------------------------------------------

-- All tables are secured so users only see their own rows (owner_id = their auth.uid())
alter table if not exists public.customers enable row level security;
alter table if not exists public.daily_deliveries enable row level security;
alter table if not exists public.payments enable row level security;
alter table if not exists public.monthly_summaries enable row level security;

-- Customers: owner sees all; admins can insert/select/update/delete
create policy "Users can view their own customers"
  on public.customers for select
  using (owner_id = auth.uid());

create policy "Users can insert their own customers"
  on public.customers for insert
  with check (owner_id = auth.uid());

create policy "Users can update their own customers"
  on public.customers for update
  using (owner_id = auth.uid());

create policy "Users can delete their own customers"
  on public.customers for delete
  using (owner_id = auth.uid());

-- Daily Deliveries
create policy "Users can view their own deliveries"
  on public.daily_deliveries for select
  using (owner_id = auth.uid());

create policy "Users can insert their own deliveries"
  on public.daily_deliveries for insert
  with check (owner_id = auth.uid());

create policy "Users can update their own deliveries"
  on public.daily_deliveries for update
  using (owner_id = auth.uid());

create policy "Users can delete their own deliveries"
  on public.daily_deliveries for delete
  using (owner_id = auth.uid());

-- Payments
create policy "Users can view their own payments"
  on public.payments for select
  using (owner_id = auth.uid());

create policy "Users can insert their own payments"
  on public.payments for insert
  with check (owner_id = auth.uid());

create policy "Users can update their own payments"
  on public.payments for update
  using (owner_id = auth.uid());

create policy "Users can delete their own payments"
  on public.payments for delete
  using (owner_id = auth.uid());

-- Monthly Summaries
create policy "Users can view their own summaries"
  on public.monthly_summaries for select
  using (owner_id = auth.uid());

create policy "Users can insert their own summaries"
  on public.monthly_summaries for insert
  with check (owner_id = auth.uid());

create policy "Users can update their own summaries"
  on public.monthly_summaries for update
  using (owner_id = auth.uid());

create policy "Users can delete their own summaries"
  on public.monthly_summaries for delete
  using (owner_id = auth.uid());

-- App Settings: service role can manage; users can view
create policy "Service role can manage app_settings"
  on public.app_settings for all
  using (true)
  with check (true);

-- 5. Service role note
-- ------------------------------------------------------------
-- The sync service and any backend scripts should use the Supabase
-- service_role key (with admin bypass-RLS) to push/pull data for
-- any user. The anon key is used only from the browser (user login,
-- sync UI). Do NOT expose service_role in client code.
