# Madera Handicrafts — E-commerce Store (Stage 1)

**Where Wood Becomes Art.** A mobile-first Next.js (App Router, TypeScript,
Tailwind, Lucide) storefront + admin for handmade wooden products in Pakistan,
backed by Supabase (Postgres + Auth + Storage) with row-level security.

Brand: warm ivory background, walnut-brown text, muted gold accent, cream —
serif display headings, premium handmade feel. Logos live in `public/`
(`logo-mark.png`, `logo-full.jpg`).

## Quick start (demo mode — no setup)

```bash
npm install
npm run dev        # http://localhost:3000
```

With **no environment variables** the store runs in clearly labelled
**demo/sample mode**:

- Sample products (badged **SAMPLE**, with placeholder images) and sample
  reviews, all labelled as such.
- Demo admin at `/admin` (labelled DEMO): product edits, orders, settings and
  stats live only in your browser's localStorage. Stats are computed from the
  demo orders actually placed in that browser — there are no fake sales numbers.
- Checkout works end-to-end and produces demo orders (`MD-xxxxx`) you can track
  and manage in the demo admin. Sample coupon: `MADERA10` (10% off over Rs 2,000).

Demo mode is for previewing/testing. It is **not** a live store: orders are not
sent anywhere.

## Going live with Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, run `supabase/migrations/0001_madera.sql`. This creates
   `profiles` (with `role`), `categories`, `products`, `product_images`,
   `orders`, `order_items`, `payments`, `coupons`, `custom_requests`,
   `settings`, `admin_activity`, the `is_admin()` security-definer helper, all
   RLS policies (public reads published products; customers read their own
   orders; admin full access), the public `product-images` storage bucket with
   admin-only writes, seed categories, the `MADERA10` coupon and default
   shipping settings. **No sample products are seeded into the database.**
3. Copy `.env.example` to `.env.local` and fill in:

   | Variable | Where to get it |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API (anon/public) |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API (service_role) — **server-only, never expose** |
   | `NEXT_PUBLIC_SITE_URL` | Your public site URL, e.g. `https://madera.example.com` |
   | `NEXT_PUBLIC_WHATSAPP_NUMBER` | International format, no `+`/spaces, e.g. `923001234567` |

4. Restart (`npm run dev` / redeploy). The demo banners disappear.
5. **Create the first admin:** sign up once at `/account` with the owner's
   email, then in the Supabase SQL editor run:
   ```sql
   update public.profiles set role = 'admin' where email = 'owner@example.com';
   ```
   `/admin` is then protected by middleware (signed-in admin only) **and** by
   RLS in the database.
6. In **Admin → Products**, add real products (upload images to storage or
   paste URLs), set stock/availability, publish. In **Admin → Settings**, set
   the real Easypaisa / SadaPay / bank details shown at checkout and your
   shipping rates.

## How key flows work

- **Checkout (guest or account):** the browser sends only product IDs +
  quantities. `POST /api/orders` **recomputes every price, discount, shipping
  and total on the server** from product data — browser-sent prices are ignored.
  Order numbers look like `MD-12345`.
- **Payments (Pakistan):** Easypaisa, SadaPay, bank transfer, Cash on Delivery.
  Instructions come from Admin → Settings. Customers may submit a transaction
  reference; that only moves payment to **Under review** — it is **never**
  auto-marked Paid. An admin verifies the money arrived, then sets **Paid**
  (or Refunded) in Admin → Order book.
- **Order flow:** Placed → Confirmed → In production → Packed → Shipped →
  Delivered (one step at a time; cancellable only before production).
- **Tracking:** `/track` with order number + phone (both must match).
- **Availability types:** *One of a kind* (single piece, qty locked to 1),
  *Made to order* (production time shown, no stock limit), *In stock*.
- **Custom/engraving requests:** `/custom-order` form → `custom_requests`
  table (view in Supabase for Stage 1) or WhatsApp with a prefilled message.
- **WhatsApp:** prefilled inquiry links on product, cart, custom-order and
  footer (number from `NEXT_PUBLIC_WHATSAPP_NUMBER`).
- **TikTok / UTM attribution:** `utm_source/medium/campaign/content/term` and
  TikTok's `ttclid` are captured on landing, kept in the browser, and stored on
  the order. Admin → Campaigns groups real orders by source/campaign. Tag
  links like:
  `https://your-store/shop?utm_source=tiktok&utm_medium=video&utm_campaign=launch`
- **SEO:** per-page metadata, Open Graph/Twitter cards, `sitemap.xml`
  (including product pages) and `robots.txt` (admin/api/checkout excluded).

## Scripts

```bash
npm run dev         # develop
npm run build       # production build
npm run start       # serve production build
npm run typecheck   # tsc --noEmit
npm test            # node test runner: pricing/coupon + status-transition tests
```

## Test checklist

Demo mode (no env):
- [ ] Home, shop filters/search/sort, product gallery all render; SAMPLE badges visible.
- [ ] Add a one-of-a-kind piece — quantity stays 1 in cart.
- [ ] Cart: apply `MADERA10` over Rs 2,000 (10% off); shipping estimate updates; free over Rs 15,000.
- [ ] Checkout as guest with Easypaisa + a transaction reference → success page shows `MD-xxxxx`, payment **Under review** (not Paid).
- [ ] Track that order at `/track` with number + phone; wrong phone is rejected.
- [ ] `/admin` shows the DEMO banner; dashboard stats reflect exactly the demo orders you placed.
- [ ] Order book: advance Placed → Confirmed → …; set payment Under review → Paid.
- [ ] Visit `/?utm_source=tiktok&utm_campaign=test`, place an order, check Admin → Campaigns.
- [ ] Custom order form + WhatsApp buttons open with prefilled text.

With Supabase configured:
- [ ] Demo banners gone; shop shows only real published products (empty until you add some).
- [ ] `/admin` redirects signed-out visitors to `/account`; non-admin users cannot enter or read admin data (RLS).
- [ ] First admin created via the SQL update above; product create + image upload works.
- [ ] Place a real test order; confirm rows in `orders`, `order_items`, `payments`; tampering with browser prices does not change the server total.
- [ ] Settings changes (shipping/payment instructions) appear at checkout.
- [ ] Sign up as a customer; order while signed in; confirm the order is linked to the account.

## Honest limits (Stage 1)

- Payments are **manual verification** by design (no Easypaisa/SadaPay gateway
  integration yet); references are proof to check, not proof of payment.
- Custom requests are stored but have no admin screen yet (read them in
  Supabase table editor); reviews are labelled samples until real ones exist.
- No email/SMS notifications, no courier integration, no automated stock
  reservation beyond decrementing on order placement.
- Demo-mode admin edits do not change the public sample catalogue (it is
  built-in); real catalogue management starts once Supabase is connected.
- Not deployed: this folder is the complete app, ready for your host of choice
  (set the env vars above wherever you deploy).

## Section 29 — International Markets

- **Detection:** `/api/geo` reads trusted hosting headers (`x-vercel-ip-country`,
  `cf-ipcountry`) only — no GPS, no raw IP stored. Manual selection (cookie +
  localStorage) always wins; default market Pakistan. No IP redirects.
- **Selector:** desktop nav, mobile menu, footer and checkout; searchable
  flags/countries, separate currency (PKR/USD/GBP/EUR/AED/CAD/AUD/SAR),
  English/Urdu (RTL) toggle. Cart is preserved across switches.
- **Pricing:** base PKR; integer minor units everywhere, integer micro-PKR
  exchange rates (no float money); fixed market prices override conversion;
  market adjustment/packaging/discount; per-currency rounding. Orders store an
  immutable `order_currency_snapshots` row (display vs payment currency
  disclosed at checkout when they differ).
- **Payments:** admin-configured eligibility (countries/currencies/min/max/
  instructions/expiry). Easypaisa/SadaPay/bank/COD active for PK; Payoneer and
  nsave seeded **inactive** until business eligibility is confirmed; Binance
  inactive, no crypto. Manual payments never auto-mark Paid.
- **Shipping:** zones + flat/weight standard/express rates, free thresholds,
  customs notes; unsupported/oversized destinations blocked with a WhatsApp
  quote request — prices are never invented.
- **Admin:** `/admin/markets` (markets, rates, shipping, payments — activate
  without redeploy) and `/admin/analytics` (country/market/currency/source/
  campaign/product, revenue converted at the reporting rate with original
  currencies preserved).
- **Database:** run `supabase/migrations/0002_markets.sql` after 0001. Seed
  exchange/shipping values are **SAMPLE** (`is_sample=true`) — confirm live
  rates in Admin → Markets and untick sample before treating them as live.
  Until 0002 runs, the app falls back to the labelled seed config.
<!-- redeploy -->
