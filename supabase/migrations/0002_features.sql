-- Maison Aurelle 0002: reviews, returns/cancel, addresses, promo codes, gift options, back-in-stock alerts.
-- Safe for a shared project (only touches Maison Aurelle tables). Run after 0001_*.sql.

-- ---------- orders: discount, promo, gift ----------
alter table public.orders add column if not exists discount numeric(10,2) not null default 0 check (discount >= 0);
alter table public.orders add column if not exists promo_code text;
alter table public.orders add column if not exists gift_wrap boolean not null default false;
alter table public.orders add column if not exists gift_fee numeric(10,2) not null default 0 check (gift_fee >= 0);
alter table public.orders add column if not exists gift_note text check (gift_note is null or char_length(gift_note) <= 200);
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check check (status in ('received','preparing','dispatched','delivered','cancelled','returned'));

create or replace function public.place_order(p_order jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare l jsonb; have integer; oid text := p_order->>'id';
begin
  for l in select value from jsonb_array_elements(p_order->'lines') order by value->>'sku' loop
    select stock into have from public.inventory where sku = l->>'sku' for update;
    if not found then raise exception 'unknown_sku:%', l->>'sku' using errcode = 'P0001'; end if;
    if have < (l->>'qty')::integer then raise exception 'insufficient_stock:%', l->>'sku' using errcode = 'P0001'; end if;
    update public.inventory set stock = stock - (l->>'qty')::integer, updated_at = now() where sku = l->>'sku';
  end loop;
  insert into public.orders (id, user_id, email, name, address, shipping, subtotal, shipping_cost, total, discount, promo_code, gift_wrap, gift_fee, gift_note)
  values (oid, nullif(p_order->>'user_id', '')::uuid, p_order->>'email', p_order->>'name', p_order->>'address', p_order->>'shipping',
          (p_order->>'subtotal')::numeric, (p_order->>'shipping_cost')::numeric, (p_order->>'total')::numeric,
          coalesce((p_order->>'discount')::numeric, 0), nullif(p_order->>'promo_code', ''), coalesce((p_order->>'gift_wrap')::boolean, false),
          coalesce((p_order->>'gift_fee')::numeric, 0), nullif(p_order->>'gift_note', ''));
  insert into public.order_lines (order_id, sku, product_id, title, variant, qty, unit_price)
  select oid, v->>'sku', v->>'product_id', v->>'title', coalesce(v->>'variant', ''), (v->>'qty')::integer, (v->>'unit_price')::numeric
  from jsonb_array_elements(p_order->'lines') v;
  return jsonb_build_object('id', oid);
end $$;
revoke all on function public.place_order(jsonb) from public, anon, authenticated;
grant execute on function public.place_order(jsonb) to service_role;

-- ---------- promo codes (server-only table) ----------
create table if not exists public.promo_codes (
  code text primary key check (code = upper(code) and code ~ '^[A-Z0-9]{3,24}$'),
  kind text not null check (kind in ('percent','fixed','freeship')),
  value numeric(10,2) not null default 0 check (value >= 0),
  min_subtotal numeric(10,2) not null default 0,
  active boolean not null default true,
  expires_at timestamptz
);
alter table public.promo_codes enable row level security;   -- no policies: server (service role) only
insert into public.promo_codes (code, kind, value, min_subtotal) values
  ('WELCOME10', 'percent', 10, 0), ('SAVE50', 'fixed', 50, 400), ('FREESHIP', 'freeship', 0, 0)
on conflict (code) do nothing;

-- ---------- reviews: public read; written only by the server after a purchase check ----------
create table if not exists public.reviews (
  id bigint generated always as identity primary key,
  product_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id text references public.orders(id) on delete set null,
  author text not null check (char_length(author) between 1 and 60),
  rating integer not null check (rating between 1 and 5),
  title text not null default '' check (char_length(title) <= 100),
  body text not null check (char_length(body) between 10 and 1500),
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);
create index if not exists reviews_product_idx on public.reviews (product_id, created_at desc);
alter table public.reviews enable row level security;
create policy "reviews_public_read" on public.reviews for select using (true);

-- ---------- return / cancel requests ----------
create table if not exists public.return_requests (
  id bigint generated always as identity primary key,
  order_id text not null references public.orders(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('return','cancel')),
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'requested' check (status in ('requested','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (order_id, kind)
);
alter table public.return_requests enable row level security;
create policy "returns_select_own" on public.return_requests for select using (auth.uid() = user_id);

-- Cancel: atomically mark cancelled, put stock back. Only while received/preparing.
create or replace function public.cancel_order(p_order text, p_user uuid, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o record; l record;
begin
  select * into o from public.orders where id = p_order for update;
  if not found or o.user_id is distinct from p_user then raise exception 'not_found' using errcode = 'P0001'; end if;
  if o.status not in ('received','preparing') then raise exception 'not_cancellable' using errcode = 'P0001'; end if;
  for l in select sku, qty from public.order_lines where order_id = p_order loop
    update public.inventory set stock = stock + l.qty, updated_at = now() where sku = l.sku;
  end loop;
  update public.orders set status = 'cancelled' where id = p_order;
  insert into public.return_requests (order_id, user_id, kind, reason, status) values (p_order, p_user, 'cancel', p_reason, 'approved');
  return jsonb_build_object('status', 'cancelled');
end $$;
revoke all on function public.cancel_order(text, uuid, text) from public, anon, authenticated;
grant execute on function public.cancel_order(text, uuid, text) to service_role;

-- ---------- saved addresses (owner full access via RLS) ----------
create table if not exists public.addresses (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  label text not null default 'Home' check (char_length(label) between 1 and 40),
  name text not null check (char_length(name) between 2 and 120),
  address text not null check (char_length(address) between 8 and 400),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists addresses_user_idx on public.addresses (user_id);
alter table public.addresses enable row level security;
create policy "addr_select_own" on public.addresses for select using (auth.uid() = user_id);
create policy "addr_insert_own" on public.addresses for insert with check (auth.uid() = user_id);
create policy "addr_update_own" on public.addresses for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "addr_delete_own" on public.addresses for delete using (auth.uid() = user_id);

-- ---------- back-in-stock alerts (server-only) ----------
create table if not exists public.stock_alerts (
  id bigint generated always as identity primary key,
  product_id text not null,
  email text not null check (char_length(email) <= 254),
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (product_id, email)
);
alter table public.stock_alerts enable row level security;   -- no policies
