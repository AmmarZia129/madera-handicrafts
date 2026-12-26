-- Phase 2: custom-request admin (existing table), email log, payment
-- screenshots (private), reviews, wishlist, stock notifications.
alter table public.payments add column if not exists screenshot_path text;
alter table public.payments add column if not exists screenshot_mime text;
alter table public.payments add column if not exists screenshot_size int;
alter table public.payments add column if not exists screenshot_uploaded_at timestamptz;

create table if not exists public.email_log (
  id uuid primary key default gen_random_uuid(),
  kind text not null, recipient text not null, subject text not null,
  status text not null check (status in ('sent','skipped','failed')),
  detail text, order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  customer_name text not null, rating int not null check (rating between 1 and 5),
  title text, body text not null check (char_length(body) between 5 and 2000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  approved_by uuid references auth.users(id) on delete set null, approved_at timestamptz,
  created_at timestamptz not null default now(), unique(order_id, product_id)
);
create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(), unique(user_id, product_id)
);
create table if not exists public.stock_notifications (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  email text, phone text, notified_at timestamptz,
  created_at timestamptz not null default now(),
  check (email is not null or phone is not null)
);
create unique index if not exists stock_notify_email_uq on public.stock_notifications(product_id, lower(email)) where email is not null and notified_at is null;
create unique index if not exists stock_notify_phone_uq on public.stock_notifications(product_id, phone) where phone is not null and notified_at is null;

alter table public.email_log enable row level security;
alter table public.reviews enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.stock_notifications enable row level security;

drop policy if exists "email log admin" on public.email_log;
create policy "email log admin" on public.email_log for all using(public.is_admin()) with check(public.is_admin());
drop policy if exists "reviews public approved" on public.reviews;
create policy "reviews public approved" on public.reviews for select using(status='approved' or public.is_admin());
drop policy if exists "reviews admin" on public.reviews;
create policy "reviews admin" on public.reviews for all using(public.is_admin()) with check(public.is_admin());
drop policy if exists "wishlist own" on public.wishlist_items;
create policy "wishlist own" on public.wishlist_items for all using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists "stock notify admin" on public.stock_notifications;
create policy "stock notify admin" on public.stock_notifications for all using(public.is_admin()) with check(public.is_admin());

-- Private bucket: no public policies. Uploads/views go through server API
-- routes (service role) after order/admin verification; signed URLs only.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('payment-screenshots','payment-screenshots',false,5242880,array['image/png','image/jpeg','image/webp'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/png','image/jpeg','image/webp'];
