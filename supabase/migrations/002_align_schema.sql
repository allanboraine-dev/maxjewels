-- =============================================================================
-- MAX JEWELS — SUPABASE MIGRATION: 002_align_schema.sql
-- Built by Boraine Tech (Pty) Ltd | Kimberley, Northern Cape, South Africa
-- =============================================================================
-- Upgrades 001_max_jewels.sql with:
--   * order_status & admin_role enums
--   * Expanded columns on admin_profiles, categories, products, product_variants, orders
--   * payment_events table for Yoco webhook event-level idempotency & audit
--   * Upgraded confirm_order_payment(uuid, text, text, text, jsonb) RPC
--   * Order items column alignment (quantity + title)
-- Safe to run on top of 001_max_jewels.sql. Never mutates 001 in place.
-- =============================================================================

-- 1. Enum types
do $$
begin
  if not exists (select 1 from pg_type where typname = 'order_status') then
    create type public.order_status as enum (
      'pending',
      'paid',
      'packed',
      'shipped',
      'delivered',
      'failed',
      'refunded',
      'cancelled'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'admin_role') then
    create type public.admin_role as enum ('owner', 'admin', 'staff');
  end if;
end $$;

-- 2. admin_profiles additions
alter table public.admin_profiles
  add column if not exists email text,
  add column if not exists full_name text,
  add column if not exists is_active boolean not null default true,
  add column if not exists updated_at timestamptz not null default timezone('utc', now());

create unique index if not exists idx_admin_profiles_email_unique
  on public.admin_profiles(email) where email is not null;

-- 3. categories additions
alter table public.categories
  add column if not exists description text,
  add column if not exists image_url text,
  add column if not exists is_active boolean not null default true,
  add column if not exists updated_at timestamptz not null default timezone('utc', now());

-- 4. products additions
alter table public.products
  add column if not exists material_notes text,
  add column if not exists is_new_arrival boolean not null default false,
  add column if not exists is_best_seller boolean not null default false,
  add column if not exists sort_order integer not null default 0;

create index if not exists idx_products_category_active
  on public.products(category_id, is_active);

-- 5. product_variants additions
alter table public.product_variants
  add column if not exists compare_at_cents_zar integer
    check (compare_at_cents_zar is null or compare_at_cents_zar >= price_cents_zar),
  add column if not exists is_active boolean not null default true;

create index if not exists idx_product_variants_product_active
  on public.product_variants(product_id, is_active);

create index if not exists idx_product_variants_low_stock_active
  on public.product_variants(stock_qty) where is_active = true and stock_qty <= 3;

-- 6. orders additions & expanded status check
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders
  add constraint orders_status_check
  check (status in ('pending', 'paid', 'packed', 'shipped', 'delivered', 'failed', 'refunded', 'cancelled'));

alter table public.orders
  add column if not exists shipping_address jsonb,
  add column if not exists order_notes text,
  add column if not exists shipping_cents_zar integer not null default 0 check (shipping_cents_zar >= 0),
  add column if not exists total_cents_zar integer not null default 0 check (total_cents_zar >= 0),
  add column if not exists yoco_checkout_id text unique,
  add column if not exists paid_at timestamptz;

update public.orders
set total_cents_zar = subtotal_cents_zar + shipping_cents_zar
where total_cents_zar = 0 and subtotal_cents_zar > 0;

-- 7. payment_events table (Yoco webhook event-level idempotency & audit log)
create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'yoco',
  event_id text not null unique,
  event_type text not null,
  order_id uuid references public.orders(id) on delete set null,
  payload jsonb not null,
  processed_at timestamptz not null default timezone('utc', now())
);

alter table public.payment_events enable row level security;

drop policy if exists "payment_events_admin_select" on public.payment_events;
create policy "payment_events_admin_select"
  on public.payment_events for select
  to authenticated
  using (public.is_admin());

-- 8. Event-aware atomic payment confirmation RPC
create or replace function public.confirm_order_payment_event(
  p_order_id uuid,
  p_yoco_payment_id text,
  p_event_id text,
  p_event_type text,
  p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  if exists (select 1 from public.payment_events where event_id = p_event_id) then
    return jsonb_build_object('status', 'already_processed', 'order_id', p_order_id);
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order % not found', p_order_id;
  end if;

  insert into public.payment_events (provider, event_id, event_type, order_id, payload)
  values ('yoco', p_event_id, p_event_type, p_order_id, coalesce(p_payload, '{}'::jsonb));

  if v_order.status = 'paid' then
    return jsonb_build_object('status', 'already_paid', 'order_id', p_order_id);
  end if;

  for v_item in
    select oi.variant_id, oi.qty, oi.sku
    from public.order_items oi
    where oi.order_id = p_order_id
      and oi.variant_id is not null
    order by oi.variant_id
  loop
    update public.product_variants
    set stock_qty = stock_qty - v_item.qty,
        updated_at = timezone('utc', now())
    where id = v_item.variant_id
      and stock_qty >= v_item.qty;

    if not found then
      raise exception 'Insufficient stock for SKU % (variant %)', v_item.sku, v_item.variant_id;
    end if;
  end loop;

  update public.orders
  set status = 'paid',
      yoco_payment_id = coalesce(p_yoco_payment_id, yoco_payment_id),
      paid_at = timezone('utc', now()),
      updated_at = timezone('utc', now())
  where id = p_order_id;

  return jsonb_build_object('status', 'confirmed', 'order_id', p_order_id);
end;
$$;

revoke all on function public.confirm_order_payment_event(uuid, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.confirm_order_payment_event(uuid, text, text, text, jsonb)
  to service_role;

-- 9. Update category descriptions
update public.categories
set description = case slug
  when 'bracelets' then 'Refined cuffs, chains, and stackable everyday bracelets.'
  when 'earrings' then 'Classic hoops, minimalist studs, and statement drop earrings.'
  when 'necklaces' then 'Layered pendants, delicate chains, and timeless collars.'
  else description
end
where description is null;
