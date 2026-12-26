-- Madera Handicrafts — Stage 1 schema
-- Run in Supabase SQL editor (or `supabase db push`). Safe to re-run parts are
-- guarded where practical; run once on a fresh project for a clean result.

create extension if not exists pgcrypto;

-- ---------- Tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  slug text not null unique,
  name text not null,
  description text not null default '',
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2) check (compare_at_price is null or compare_at_price >= 0),
  stock int not null default 0 check (stock >= 0),
  availability text not null default 'in_stock'
    check (availability in ('in_stock', 'one_of_a_kind', 'made_to_order')),
  dimensions text not null default '',
  wood_type text not null default '',
  finish text not null default '',
  production_time text not null default '',
  care text not null default '',
  featured boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url text not null,
  alt text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users (id) on delete set null, -- null = guest checkout
  customer_name text not null,
  phone text not null,
  email text,
  address text not null,
  city text not null,
  notes text,
  subtotal numeric(12,2) not null,
  discount numeric(12,2) not null default 0,
  shipping numeric(12,2) not null default 0,
  total numeric(12,2) not null,
  coupon_code text,
  payment_method text not null check (payment_method in ('easypaisa', 'sadapay', 'bank_transfer', 'cod')),
  -- Never auto-set to 'Paid' from a submitted reference; admin verifies manually.
  payment_status text not null default 'Pending'
    check (payment_status in ('Pending', 'Under review', 'Paid', 'Refunded')),
  status text not null default 'Placed'
    check (status in ('Placed', 'Confirmed', 'In production', 'Packed', 'Shipped', 'Delivered', 'Cancelled')),
  utm jsonb not null default '{}'::jsonb, -- utm_source/medium/campaign + ttclid captured at checkout
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null, -- snapshot, survives product edits/deletes
  unit_price numeric(12,2) not null,
  qty int not null check (qty > 0),
  line_total numeric(12,2) not null
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  method text not null check (method in ('easypaisa', 'sadapay', 'bank_transfer', 'cod')),
  status text not null default 'Pending'
    check (status in ('Pending', 'Under review', 'Paid', 'Refunded')),
  amount numeric(12,2) not null,
  transaction_reference text, -- customer-submitted; proof to verify, not proof of payment
  verified_by uuid references auth.users (id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  type text not null check (type in ('percent', 'fixed')),
  value numeric(12,2) not null check (value > 0),
  min_subtotal numeric(12,2),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.custom_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  request_type text not null default 'custom',
  description text not null,
  engraving_text text,
  dimensions text,
  budget numeric(12,2),
  reference_url text,
  status text not null default 'New' check (status in ('New', 'Quoted', 'Confirmed', 'In production', 'Done', 'Declined')),
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_activity (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users (id) on delete set null,
  action text not null,
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists idx_products_published on public.products (published);
create index if not exists idx_orders_created on public.orders (created_at desc);
create index if not exists idx_orders_user on public.orders (user_id);
create index if not exists idx_order_items_order on public.order_items (order_id);
create index if not exists idx_payments_order on public.payments (order_id);

-- ---------- is_admin() (security definer avoids RLS recursion on profiles) ----------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Auto-create a customer profile on signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, 'customer')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.coupons enable row level security;
alter table public.custom_requests enable row level security;
alter table public.settings enable row level security;
alter table public.admin_activity enable row level security;

-- Profiles: own row readable/updatable (role changes only by admin), admin full.
drop policy if exists "profiles read own or admin" on public.profiles;
create policy "profiles read own or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles update own (not role)" on public.profiles;
create policy "profiles update own (not role)" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
drop policy if exists "profiles admin all" on public.profiles;
create policy "profiles admin all" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- Catalogue: public reads published products (+ their images) and categories.
drop policy if exists "categories public read" on public.categories;
create policy "categories public read" on public.categories for select using (true);
drop policy if exists "categories admin all" on public.categories;
create policy "categories admin all" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products public read published" on public.products;
create policy "products public read published" on public.products
  for select using (published = true or public.is_admin());
drop policy if exists "products admin all" on public.products;
create policy "products admin all" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "product images public read" on public.product_images;
create policy "product images public read" on public.product_images
  for select using (
    exists (select 1 from public.products p where p.id = product_id and p.published = true)
    or public.is_admin()
  );
drop policy if exists "product images admin all" on public.product_images;
create policy "product images admin all" on public.product_images
  for all using (public.is_admin()) with check (public.is_admin());

-- Orders: customers read their own; admin full. Inserts happen server-side via
-- the service role (guest checkout), which bypasses RLS — no public insert policy.
drop policy if exists "orders read own or admin" on public.orders;
create policy "orders read own or admin" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "orders admin all" on public.orders;
create policy "orders admin all" on public.orders
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "order items read own or admin" on public.order_items;
create policy "order items read own or admin" on public.order_items
  for select using (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );
drop policy if exists "order items admin all" on public.order_items;
create policy "order items admin all" on public.order_items
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "payments read own or admin" on public.payments;
create policy "payments read own or admin" on public.payments
  for select using (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );
drop policy if exists "payments admin all" on public.payments;
create policy "payments admin all" on public.payments
  for all using (public.is_admin()) with check (public.is_admin());

-- Coupons/settings: admin-managed. (Validation happens server-side with the
-- service role, so codes are not publicly listable.)
drop policy if exists "coupons admin all" on public.coupons;
create policy "coupons admin all" on public.coupons
  for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "settings public read" on public.settings;
create policy "settings public read" on public.settings for select using (true);
drop policy if exists "settings admin all" on public.settings;
create policy "settings admin all" on public.settings
  for all using (public.is_admin()) with check (public.is_admin());

-- Custom requests: inserted server-side (service role); admin reads/manages.
drop policy if exists "custom requests admin all" on public.custom_requests;
create policy "custom requests admin all" on public.custom_requests
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin activity admin all" on public.admin_activity;
create policy "admin activity admin all" on public.admin_activity
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Storage: product images ----------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "product images public read" on storage.objects;
create policy "product images public read" on storage.objects
  for select using (bucket_id = 'product-images');
drop policy if exists "product images admin write" on storage.objects;
create policy "product images admin write" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "product images admin update" on storage.objects;
create policy "product images admin update" on storage.objects
  for update using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "product images admin delete" on storage.objects;
create policy "product images admin delete" on storage.objects
  for delete using (bucket_id = 'product-images' and public.is_admin());

-- ---------- Seed: categories, sample coupon, default settings ----------
-- (No sample products are seeded into the database — add real products in Admin.
--  The labelled sample catalogue in the app only appears in demo mode.)
insert into public.categories (name, slug, description) values
  ('Kitchen & Dining', 'kitchen-dining', 'Boards, coasters and table pieces for everyday rituals.'),
  ('Wall & Home Decor', 'wall-home-decor', 'Clocks, mirrors and carved pieces that warm a room.'),
  ('Furniture', 'furniture', 'Small-batch tables and statement pieces.'),
  ('Gifts & Keepsakes', 'gifts-keepsakes', 'Engraved, personal, made to be kept.')
on conflict (slug) do nothing;

insert into public.coupons (code, type, value, min_subtotal, active)
values ('MADERA10', 'percent', 10, 2000, true)
on conflict (code) do nothing;

insert into public.settings (key, value) values
  ('shipping_flat', '350'::jsonb),
  ('free_shipping_threshold', '15000'::jsonb)
on conflict (key) do nothing;

-- ---------- First admin ----------
-- 1. Sign up once through the store's /account page with the owner's email.
-- 2. Then run (with that email):
--    update public.profiles set role = 'admin' where email = 'owner@example.com';
