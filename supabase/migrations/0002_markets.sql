-- Madera Handicrafts — Section 29 International Markets
-- Run after 0001_madera.sql. Money = integer minor units; rates = integer
-- micro-PKR per 1 major unit. Seed rates/shipping are SAMPLE (is_sample=true)
-- and must be confirmed by admin before being treated as live.

alter table public.products add column if not exists packed_weight_grams int;
alter table public.products add column if not exists packed_dimensions text;
alter table public.products add column if not exists oversized boolean not null default false;
alter table public.orders add column if not exists country text;
alter table public.orders add column if not exists currency text;
alter table public.orders add column if not exists postal_code text;
alter table public.orders add column if not exists state text;
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check
  check (payment_method in ('easypaisa','sadapay','bank_transfer','cod','payoneer','nsave'));
alter table public.payments drop constraint if exists payments_method_check;
alter table public.payments add constraint payments_method_check
  check (method in ('easypaisa','sadapay','bank_transfer','cod','payoneer','nsave'));

create table if not exists public.currencies (
  code text primary key, symbol text not null, name text not null,
  exponent int not null default 2, rounding_step_minor int not null default 100,
  active boolean not null default true
);
create table if not exists public.markets (
  id text primary key, name text not null, active boolean not null default false,
  is_default boolean not null default false, default_currency text not null references public.currencies(code),
  language text not null default 'en' check (language in ('en','ur')),
  price_adjustment_bps int not null default 0, packaging_minor_pkr bigint not null default 0,
  discount_bps int not null default 0, announcement text, tax_note text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.market_countries (
  market_id text not null references public.markets(id) on delete cascade,
  country_code text not null, primary key (market_id, country_code)
);
create table if not exists public.exchange_rates (
  currency text primary key references public.currencies(code),
  micro_pkr_per_unit bigint not null check (micro_pkr_per_unit > 0),
  source text not null default 'manual' check (source in ('sample','manual','api')),
  is_sample boolean not null default true, updated_at timestamptz not null default now()
);
create table if not exists public.product_market_prices (
  market_id text not null references public.markets(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  price_minor bigint not null check (price_minor >= 0),
  primary key (market_id, product_id)
);
create table if not exists public.market_payment_methods (
  method_id text primary key, name text not null, active boolean not null default false,
  countries text[] not null default '{}', currencies text[] not null default '{}',
  payment_currency text not null, min_minor_pkr bigint not null default 0,
  max_minor_pkr bigint not null default 0, instructions text not null default '',
  receiving_details text not null default '',
  verification text not null default 'manual' check (verification in ('manual','automated')),
  reference_required boolean not null default true, expiry_hours int not null default 0,
  note text, updated_at timestamptz not null default now()
);
create table if not exists public.shipping_zones (
  id text primary key, name text not null, countries text[] not null default '{}',
  active boolean not null default false, customs_note text not null default ''
);
create table if not exists public.shipping_rates (
  id text primary key, zone_id text not null references public.shipping_zones(id) on delete cascade,
  service text not null check (service in ('standard','express')),
  kind text not null check (kind in ('flat','weight')),
  flat_minor_pkr bigint not null default 0, base_minor_pkr bigint not null default 0,
  per_kg_minor_pkr bigint not null default 0, free_threshold_minor_pkr bigint not null default 0,
  min_days int not null default 0, max_days int not null default 0,
  active boolean not null default false, is_sample boolean not null default true
);
create table if not exists public.order_currency_snapshots (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  market_id text, shipping_country text not null,
  display_currency text not null, payment_currency text not null,
  exchange_rate_micro_pkr_per_unit bigint not null, rate_is_sample boolean not null default true,
  snapshot jsonb not null, created_at timestamptz not null default now()
);

-- RLS: config is publicly readable (storefront needs it), writable ONLY by
-- admin staff. Snapshots: owner/admin read, inserts via service role only.
do $$
declare tbl text;
begin
  foreach tbl in array array['currencies','markets','market_countries','exchange_rates',
    'product_market_prices','market_payment_methods','shipping_zones','shipping_rates',
    'order_currency_snapshots']
  loop
    execute format('alter table public.%I enable row level security', tbl);
  end loop;
end $$;

drop policy if exists "markets public read" on public.markets;
create policy "markets public read" on public.markets for select using (true);
drop policy if exists "markets admin write" on public.markets;
create policy "markets admin write" on public.markets for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "market countries public read" on public.market_countries;
create policy "market countries public read" on public.market_countries for select using (true);
drop policy if exists "market countries admin write" on public.market_countries;
create policy "market countries admin write" on public.market_countries for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "currencies public read" on public.currencies;
create policy "currencies public read" on public.currencies for select using (true);
drop policy if exists "currencies admin write" on public.currencies;
create policy "currencies admin write" on public.currencies for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "rates public read" on public.exchange_rates;
create policy "rates public read" on public.exchange_rates for select using (true);
drop policy if exists "rates admin write" on public.exchange_rates;
create policy "rates admin write" on public.exchange_rates for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "fixed prices public read" on public.product_market_prices;
create policy "fixed prices public read" on public.product_market_prices for select using (true);
drop policy if exists "fixed prices admin write" on public.product_market_prices;
create policy "fixed prices admin write" on public.product_market_prices for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "payment methods public read" on public.market_payment_methods;
create policy "payment methods public read" on public.market_payment_methods for select using (true);
drop policy if exists "payment methods admin write" on public.market_payment_methods;
create policy "payment methods admin write" on public.market_payment_methods for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "zones public read" on public.shipping_zones;
create policy "zones public read" on public.shipping_zones for select using (true);
drop policy if exists "zones admin write" on public.shipping_zones;
create policy "zones admin write" on public.shipping_zones for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "ship rates public read" on public.shipping_rates;
create policy "ship rates public read" on public.shipping_rates for select using (true);
drop policy if exists "ship rates admin write" on public.shipping_rates;
create policy "ship rates admin write" on public.shipping_rates for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "snapshots read own or admin" on public.order_currency_snapshots;
create policy "snapshots read own or admin" on public.order_currency_snapshots for select using (
  public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

-- ---------- Seed (SAMPLE rates/shipping, labelled) ----------
insert into public.currencies (code, symbol, name) values
  ('PKR','Rs','Pakistani Rupee'),('USD','$','US Dollar'),('GBP','£','British Pound'),
  ('EUR','€','Euro'),('AED','د.إ','UAE Dirham'),('CAD','CA$','Canadian Dollar'),
  ('AUD','A$','Australian Dollar'),('SAR','ر.س','Saudi Riyal')
on conflict (code) do nothing;

insert into public.markets (id, name, active, is_default, default_currency, packaging_minor_pkr, tax_note) values
  ('pk','Pakistan',true,true,'PKR',0,'Prices include applicable local charges where stated.'),
  ('us','United States',true,false,'USD',150000,'Import duties/taxes are the buyer''s responsibility unless stated otherwise.'),
  ('gb','United Kingdom',true,false,'GBP',150000,'Import VAT/duties may apply on delivery.'),
  ('eu','Europe',true,false,'EUR',150000,'Import VAT/duties may apply on delivery.'),
  ('gulf','Gulf (UAE & Saudi Arabia)',true,false,'AED',100000,null),
  ('ca','Canada',true,false,'CAD',150000,null),
  ('au','Australia & New Zealand',true,false,'AUD',150000,null)
on conflict (id) do nothing;

insert into public.market_countries (market_id, country_code) values
  ('pk','PK'),('us','US'),('gb','GB'),
  ('eu','DE'),('eu','FR'),('eu','IT'),('eu','ES'),('eu','NL'),('eu','BE'),('eu','AT'),('eu','IE'),('eu','PT'),('eu','FI'),('eu','GR'),
  ('gulf','AE'),('gulf','SA'),('ca','CA'),('au','AU'),('au','NZ')
on conflict do nothing;

-- SAMPLE exchange rates (micro-PKR per unit) — admin must confirm live rates.
insert into public.exchange_rates (currency, micro_pkr_per_unit, source, is_sample) values
  ('PKR',1000000,'sample',true),('USD',278500000,'sample',true),('GBP',353000000,'sample',true),
  ('EUR',301000000,'sample',true),('AED',75800000,'sample',true),('CAD',199000000,'sample',true),
  ('AUD',181000000,'sample',true),('SAR',74300000,'sample',true)
on conflict (currency) do nothing;

insert into public.shipping_zones (id, name, countries, active, customs_note) values
  ('zone-pk','Pakistan',array['PK'],true,''),
  ('zone-us','United States',array['US'],true,'Customs/import charges may apply and are payable by the buyer.'),
  ('zone-gb','United Kingdom',array['GB'],true,'Import VAT/duties may apply and are payable by the buyer.'),
  ('zone-eu','Europe',array['DE','FR','IT','ES','NL','BE','AT','IE','PT','FI','GR'],true,'Import VAT/duties may apply and are payable by the buyer.'),
  ('zone-gulf','Gulf',array['AE','SA'],true,'Customs/import charges may apply and are payable by the buyer.'),
  ('zone-ca-au','Canada / Australia / NZ',array['CA','AU','NZ'],true,'Customs/import charges may apply and are payable by the buyer.')
on conflict (id) do nothing;

insert into public.shipping_rates (id, zone_id, service, kind, flat_minor_pkr, base_minor_pkr, per_kg_minor_pkr, free_threshold_minor_pkr, min_days, max_days, active, is_sample) values
  ('pk-std','zone-pk','standard','flat',35000,0,0,1500000,2,5,true,false),
  ('pk-exp','zone-pk','express','flat',70000,0,0,0,1,2,true,true),
  ('us-std','zone-us','standard','weight',0,450000,180000,0,10,21,true,true),
  ('us-exp','zone-us','express','weight',0,800000,320000,0,5,10,true,true),
  ('gb-std','zone-gb','standard','weight',0,420000,170000,0,9,18,true,true),
  ('eu-std','zone-eu','standard','weight',0,420000,170000,0,9,20,true,true),
  ('gulf-std','zone-gulf','standard','weight',0,300000,120000,0,5,12,true,true),
  ('caau-std','zone-ca-au','standard','weight',0,500000,200000,0,12,25,true,true)
on conflict (id) do nothing;

insert into public.market_payment_methods
  (method_id, name, active, countries, currencies, payment_currency, instructions, receiving_details, reference_required, expiry_hours, note) values
  ('easypaisa','Easypaisa',true,array['PK'],array['PKR'],'PKR','Send payment to Easypaisa: +92 344 1940911. After paying, submit your transaction ID for verification.','+92 344 1940911',true,48,null),
  ('sadapay','SadaPay',true,array['PK'],array['PKR'],'PKR','Send payment to SadaPay: +92 342 7462360. After paying, submit your transaction ID for verification.','+92 342 7462360',true,48,null),
  ('bank_transfer','Bank transfer',true,array['PK'],array['PKR'],'PKR','Bank transfer details will be shared on WhatsApp after order confirmation. Manual transfer, not an automated gateway.','',true,72,null),
  ('cod','Cash on Delivery',true,array['PK'],array['PKR'],'PKR','Pay in cash when your order is delivered.','',false,0,null),
  ('payoneer','Payoneer',false,array['*'],array['USD','GBP','EUR'],'USD','Payoneer receiving details shared after confirmation (subject to business account eligibility).','',true,72,'Inactive until business eligibility is confirmed by admin.'),
  ('nsave','nsave (USD bank transfer)',false,array['*'],array['USD'],'USD','USD bank transfer details shared after confirmation (subject to business account eligibility).','',true,72,'Inactive until business eligibility is confirmed by admin.'),
  ('binance','Binance / crypto',false,array[]::text[],array[]::text[],'USD','','',true,0,'Kept inactive. Cryptocurrency transfers are not implemented.')
on conflict (method_id) do nothing;
