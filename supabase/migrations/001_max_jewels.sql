-- ============================================================================
-- Max Jewels — Production Schema, RLS Policies, Atomic RPC & Storage Bucket
-- Owner: Boraine Tech (Pty) Ltd (Kimberley, SA)
-- Never mutate this migration after deployment. Add numbered migrations instead.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Core Tables
-- ----------------------------------------------------------------------------

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category_id uuid not null references public.categories(id) on delete restrict,
  description text not null default '',
  finish text not null,
  is_active boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  label text not null,
  price_cents_zar integer not null check (price_cents_zar > 0),
  stock_qty integer not null default 0 check (stock_qty >= 0),
  image_urls text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_ref text not null unique,
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null,
  subtotal_cents_zar integer not null check (subtotal_cents_zar >= 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  yoco_payment_id text unique,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  sku text not null,
  product_title text not null,
  variant_label text not null,
  unit_price_cents_zar integer not null check (unit_price_cents_zar > 0),
  qty integer not null check (qty > 0),
  line_total_cents_zar integer not null check (line_total_cents_zar > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. Indexes (FK columns & hot filter paths)
-- ----------------------------------------------------------------------------

create index if not exists idx_categories_sort_order on public.categories(sort_order);
create index if not exists idx_products_category_id on public.products(category_id);
create index if not exists idx_products_active_featured on public.products(is_active, is_featured) where is_active = true;
create index if not exists idx_products_finish on public.products(finish);
create index if not exists idx_product_variants_product_id on public.product_variants(product_id);
create index if not exists idx_product_variants_low_stock on public.product_variants(stock_qty) where stock_qty <= 3;
create index if not exists idx_orders_status_created on public.orders(status, created_at desc);
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_order_items_variant_id on public.order_items(variant_id);

-- ----------------------------------------------------------------------------
-- 3. updated_at trigger helper
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_product_variants_updated_at on public.product_variants;
create trigger trg_product_variants_updated_at
  before update on public.product_variants
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Admin Authorization Helper (SECURITY DEFINER, pinned search_path)
-- ----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.admin_profiles ap
    where ap.user_id = (select auth.uid())
      and ap.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 5. Row-Level Security (RLS)
-- ----------------------------------------------------------------------------

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.admin_profiles enable row level security;

-- categories: public read, admin write
drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read"
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists "categories_admin_write" on public.categories;
create policy "categories_admin_write"
  on public.categories for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- products: public read active only, admin read/write all
drop policy if exists "products_public_read_active" on public.products;
create policy "products_public_read_active"
  on public.products for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write"
  on public.products for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- product_variants: public read only for active products, admin read/write all
drop policy if exists "variants_public_read_active" on public.product_variants;
create policy "variants_public_read_active"
  on public.product_variants for select
  to anon, authenticated
  using (
    public.is_admin() or exists (
      select 1
      from public.products p
      where p.id = product_variants.product_id
        and p.is_active = true
    )
  );

drop policy if exists "variants_admin_write" on public.product_variants;
create policy "variants_admin_write"
  on public.product_variants for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- orders: strictly admin read/update; creation happens server-side via service_role
drop policy if exists "orders_admin_select" on public.orders;
create policy "orders_admin_select"
  on public.orders for select
  to authenticated
  using (public.is_admin());

drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update"
  on public.orders for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- order_items: strictly admin read
drop policy if exists "order_items_admin_select" on public.order_items;
create policy "order_items_admin_select"
  on public.order_items for select
  to authenticated
  using (public.is_admin());

-- admin_profiles: user reads own profile row only
drop policy if exists "admin_profiles_self_read" on public.admin_profiles;
create policy "admin_profiles_self_read"
  on public.admin_profiles for select
  to authenticated
  using (user_id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- 6. Atomic Order Payment Confirmation & Stock Decrement RPC
--    Invoked server-side by Yoco webhook using service_role.
-- ----------------------------------------------------------------------------

create or replace function public.confirm_order_payment(
  p_order_ref text,
  p_yoco_payment_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_updated_qty integer;
begin
  select *
  into v_order
  from public.orders
  where order_ref = p_order_ref
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'order_not_found');
  end if;

  -- Idempotent replay protection
  if v_order.status = 'paid' then
    return jsonb_build_object(
      'ok', true,
      'idempotent', true,
      'order_ref', v_order.order_ref,
      'status', v_order.status
    );
  end if;

  if v_order.status <> 'pending' then
    return jsonb_build_object(
      'ok', false,
      'error', 'invalid_transition',
      'current_status', v_order.status
    );
  end if;

  -- Atomically decrement stock for each order line
  for v_item in
    select variant_id, qty, sku
    from public.order_items
    where order_id = v_order.id
    order by variant_id
  loop
    update public.product_variants
    set stock_qty = stock_qty - v_item.qty,
        updated_at = now()
    where id = v_item.variant_id
      and stock_qty >= v_item.qty
    returning stock_qty into v_updated_qty;

    if not found then
      raise exception 'Insufficient stock for SKU %', v_item.sku
        using errcode = 'P0001';
    end if;
  end loop;

  update public.orders
  set status = 'paid',
      yoco_payment_id = coalesce(p_yoco_payment_id, yoco_payment_id),
      updated_at = now()
  where id = v_order.id;

  return jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'order_ref', v_order.order_ref,
    'status', 'paid'
  );
end;
$$;

revoke all on function public.confirm_order_payment(text, text) from public, anon, authenticated;
grant execute on function public.confirm_order_payment(text, text) to service_role;

-- ----------------------------------------------------------------------------
-- 7. Seed Core Categories (bracelets, earrings, necklaces)
-- ----------------------------------------------------------------------------

insert into public.categories (slug, name, sort_order)
values
  ('bracelets', 'Bracelets', 1),
  ('earrings', 'Earrings', 2),
  ('necklaces', 'Necklaces', 3)
on conflict (slug) do update
  set name = excluded.name,
      sort_order = excluded.sort_order;

-- ----------------------------------------------------------------------------
-- 8. Supabase Storage Bucket: jewelry-media
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'jewelry-media',
  'jewelry-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "jewelry_media_public_read" on storage.objects;
create policy "jewelry_media_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'jewelry-media');

drop policy if exists "jewelry_media_admin_insert" on storage.objects;
create policy "jewelry_media_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'jewelry-media' and public.is_admin());

drop policy if exists "jewelry_media_admin_update" on storage.objects;
create policy "jewelry_media_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'jewelry-media' and public.is_admin())
  with check (bucket_id = 'jewelry-media' and public.is_admin());

drop policy if exists "jewelry_media_admin_delete" on storage.objects;
create policy "jewelry_media_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'jewelry-media' and public.is_admin());
