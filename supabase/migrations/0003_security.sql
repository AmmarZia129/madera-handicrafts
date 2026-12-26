-- Phase 1 security: atomic orders, stock restore once, rate limiting.
alter table public.orders add column if not exists stock_restored_at timestamptz;

create table if not exists public.rate_limits (
  key text primary key, window_start timestamptz not null default now(), count int not null default 0
);
alter table public.rate_limits enable row level security;
-- no policies: service role only

create or replace function public.check_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = public as $$
declare r public.rate_limits%rowtype;
begin
  insert into public.rate_limits(key, window_start, count) values (p_key, now(), 1)
  on conflict (key) do update set
    count = case when public.rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then 1 else public.rate_limits.count + 1 end,
    window_start = case when public.rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then now() else public.rate_limits.window_start end
  returning * into r;
  return r.count <= p_limit;
end $$;
revoke all on function public.check_rate_limit(text,int,int) from public, anon, authenticated;

-- Atomic: lock products, verify published/price/stock, decrement, insert
-- order + items + payment + snapshot. Any failure rolls back everything.
create or replace function public.create_order_atomic(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare item jsonb; prod public.products%rowtype; oid uuid;
begin
  for item in select * from jsonb_array_elements(p->'items') loop
    select * into prod from public.products where id = (item->>'product_id')::uuid for update;
    if not found or not prod.published then raise exception 'ITEM_UNAVAILABLE'; end if;
    if prod.price <> (item->>'unit_price')::numeric then raise exception 'PRICE_CHANGED'; end if;
    if prod.availability <> 'made_to_order' and prod.stock < (item->>'qty')::int then
      raise exception 'INSUFFICIENT_STOCK';
    end if;
  end loop;
  insert into public.orders(order_number,user_id,customer_name,phone,email,address,city,notes,
    subtotal,discount,shipping,total,coupon_code,payment_method,payment_status,status,utm,
    country,currency,postal_code,state)
  values(p->>'order_number', nullif(p->>'user_id','')::uuid, p->>'customer_name', p->>'phone',
    nullif(p->>'email',''), p->>'address', p->>'city', nullif(p->>'notes',''),
    (p->>'subtotal')::numeric,(p->>'discount')::numeric,(p->>'shipping')::numeric,(p->>'total')::numeric,
    nullif(p->>'coupon_code',''), p->>'payment_method', p->>'payment_status', 'Placed',
    coalesce(p->'utm','{}'::jsonb), p->>'country', p->>'currency',
    nullif(p->>'postal_code',''), nullif(p->>'state',''))
  returning id into oid;
  for item in select * from jsonb_array_elements(p->'items') loop
    insert into public.order_items(order_id,product_id,product_name,unit_price,qty,line_total)
    values(oid,(item->>'product_id')::uuid,item->>'product_name',(item->>'unit_price')::numeric,
      (item->>'qty')::int,(item->>'line_total')::numeric);
    update public.products set stock = stock - (item->>'qty')::int, updated_at = now()
    where id = (item->>'product_id')::uuid and availability <> 'made_to_order';
  end loop;
  insert into public.payments(order_id,method,status,amount,transaction_reference)
  values(oid,p->>'payment_method',p->>'payment_status',(p->>'total')::numeric,nullif(p->>'transaction_reference',''));
  if p ? 'snapshot_row' and p->'snapshot_row' is not null then
    insert into public.order_currency_snapshots(order_id,market_id,shipping_country,display_currency,
      payment_currency,exchange_rate_micro_pkr_per_unit,rate_is_sample,snapshot)
    values(oid,p->'snapshot_row'->>'market_id',p->'snapshot_row'->>'shipping_country',
      p->'snapshot_row'->>'display_currency',p->'snapshot_row'->>'payment_currency',
      (p->'snapshot_row'->>'exchange_rate_micro_pkr_per_unit')::bigint,
      (p->'snapshot_row'->>'rate_is_sample')::boolean, p->'snapshot_row'->'snapshot');
  end if;
  return oid;
end $$;
revoke all on function public.create_order_atomic(jsonb) from public, anon, authenticated;

-- Cancel + restore stock exactly once (admin only, checked inside).
create or replace function public.cancel_order_restore_stock(p_order_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare o public.orders%rowtype;
begin
  if not public.is_admin() then raise exception 'NOT_ADMIN'; end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found then return false; end if;
  if o.status = 'Cancelled' then return false; end if;
  if o.stock_restored_at is null then
    update public.products pr set stock = pr.stock + oi.qty, updated_at = now()
    from public.order_items oi
    where oi.order_id = o.id and oi.product_id = pr.id and pr.availability <> 'made_to_order';
    update public.orders set stock_restored_at = now() where id = o.id;
  end if;
  update public.orders set status = 'Cancelled', updated_at = now() where id = o.id;
  return true;
end $$;
revoke all on function public.cancel_order_restore_stock(uuid) from public, anon;
grant execute on function public.cancel_order_restore_stock(uuid) to authenticated;
