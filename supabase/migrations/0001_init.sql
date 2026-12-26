-- Maison Aurelle: accounts, orders, inventory.  Run in Supabase SQL editor (or `supabase db push`).
create extension if not exists pgcrypto;

-- ---------- profiles (1:1 with auth.users) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 120),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name) values (new.id, left(coalesce(new.raw_user_meta_data->>'name', ''), 120))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- per-user cart + wishlist (synced across devices) ----------
create table if not exists public.user_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  cart jsonb not null default '[]'::jsonb check (jsonb_typeof(cart) = 'array' and jsonb_array_length(cart) <= 60),
  wishlist jsonb not null default '[]'::jsonb check (jsonb_typeof(wishlist) = 'array' and jsonb_array_length(wishlist) <= 300),
  updated_at timestamptz not null default now()
);
alter table public.user_state enable row level security;
create policy "state_select_own" on public.user_state for select using (auth.uid() = user_id);
create policy "state_insert_own" on public.user_state for insert with check (auth.uid() = user_id);
create policy "state_update_own" on public.user_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- inventory: written only by the server (service role) ----------
create table if not exists public.inventory (
  sku text primary key,
  product_id text not null,
  stock integer not null check (stock >= 0),
  updated_at timestamptz not null default now()
);
alter table public.inventory enable row level security;  -- no policies: invisible to anon/authenticated

-- ---------- orders ----------
create table if not exists public.orders (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  email text not null check (char_length(email) <= 254),
  name text not null check (char_length(name) between 2 and 120),
  address text not null check (char_length(address) between 8 and 400),
  shipping text not null check (shipping in ('standard', 'express')),
  subtotal numeric(10,2) not null check (subtotal >= 0),
  shipping_cost numeric(10,2) not null check (shipping_cost >= 0),
  total numeric(10,2) not null check (total >= 0),
  status text not null default 'received' check (status in ('received','preparing','dispatched','delivered','cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists orders_user_created_idx on public.orders (user_id, created_at desc);
create index if not exists orders_email_idx on public.orders (lower(email));
alter table public.orders enable row level security;
create policy "orders_select_own" on public.orders for select using (auth.uid() = user_id);   -- inserts: server only

create table if not exists public.order_lines (
  id bigint generated always as identity primary key,
  order_id text not null references public.orders(id) on delete cascade,
  sku text not null,
  product_id text not null,
  title text not null,
  variant text not null default '',
  qty integer not null check (qty > 0 and qty <= 10),
  unit_price numeric(10,2) not null check (unit_price >= 0)
);
create index if not exists order_lines_order_idx on public.order_lines (order_id);
alter table public.order_lines enable row level security;
create policy "order_lines_select_own" on public.order_lines for select
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

-- ---------- atomic order placement: lock stock rows, decrement, insert order. All or nothing. ----------
create or replace function public.place_order(p_order jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare l jsonb; have integer; oid text := p_order->>'id';
begin
  for l in select value from jsonb_array_elements(p_order->'lines') order by value->>'sku' loop   -- sorted: no deadlocks
    select stock into have from public.inventory where sku = l->>'sku' for update;
    if not found then raise exception 'unknown_sku:%', l->>'sku' using errcode = 'P0001'; end if;
    if have < (l->>'qty')::integer then raise exception 'insufficient_stock:%', l->>'sku' using errcode = 'P0001'; end if;
    update public.inventory set stock = stock - (l->>'qty')::integer, updated_at = now() where sku = l->>'sku';
  end loop;
  insert into public.orders (id, user_id, email, name, address, shipping, subtotal, shipping_cost, total)
  values (oid, nullif(p_order->>'user_id', '')::uuid, p_order->>'email', p_order->>'name', p_order->>'address', p_order->>'shipping',
          (p_order->>'subtotal')::numeric, (p_order->>'shipping_cost')::numeric, (p_order->>'total')::numeric);
  insert into public.order_lines (order_id, sku, product_id, title, variant, qty, unit_price)
  select oid, v->>'sku', v->>'product_id', v->>'title', coalesce(v->>'variant', ''), (v->>'qty')::integer, (v->>'unit_price')::numeric
  from jsonb_array_elements(p_order->'lines') v;
  return jsonb_build_object('id', oid);
end $$;
revoke all on function public.place_order(jsonb) from public, anon, authenticated;
grant execute on function public.place_order(jsonb) to service_role;
