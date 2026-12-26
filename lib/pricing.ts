// Pure pricing logic — shared by cart UI, checkout UI and the server API route.
// The server always recomputes totals from product data; browser prices are never trusted.

export interface PricedLine { unitPrice: number; qty: number }
export interface CouponDef { code: string; type: 'percent' | 'fixed'; value: number; minSubtotal?: number; active: boolean }

// Sample coupon. In production, coupons live in the `coupons` table and the
// API route validates against the database when Supabase is configured.
export const SAMPLE_COUPONS: CouponDef[] = [
  { code: 'MADERA10', type: 'percent', value: 10, minSubtotal: 2000, active: true },
];

export function findCoupon(code: string | null | undefined, coupons: CouponDef[] = SAMPLE_COUPONS): CouponDef | null {
  if (!code) return null;
  const c = coupons.find((x) => x.code.toUpperCase() === code.trim().toUpperCase());
  return c && c.active ? c : null;
}

export function subtotalOf(lines: PricedLine[]): number {
  return lines.reduce((sum, l) => sum + Math.max(0, l.unitPrice) * Math.max(0, Math.floor(l.qty)), 0);
}

export function discountOf(subtotal: number, coupon: CouponDef | null): number {
  if (!coupon || subtotal <= 0) return 0;
  if (coupon.minSubtotal && subtotal < coupon.minSubtotal) return 0;
  const raw = coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  return Math.min(raw, subtotal);
}

export function shippingOf(subtotalAfterDiscount: number, flatRate: number, freeThreshold: number): number {
  if (subtotalAfterDiscount <= 0) return 0;
  if (freeThreshold > 0 && subtotalAfterDiscount >= freeThreshold) return 0;
  return flatRate;
}

export interface Totals { subtotal: number; discount: number; shipping: number; total: number; couponApplied: boolean }

export function computeTotals(
  lines: PricedLine[],
  opts: { couponCode?: string | null; coupons?: CouponDef[]; shippingFlat: number; freeShippingThreshold: number },
): Totals {
  const subtotal = subtotalOf(lines);
  const coupon = findCoupon(opts.couponCode, opts.coupons);
  const discount = discountOf(subtotal, coupon);
  const shipping = shippingOf(subtotal - discount, opts.shippingFlat, opts.freeShippingThreshold);
  return { subtotal, discount, shipping, total: subtotal - discount + shipping, couponApplied: discount > 0 };
}

export function formatPKR(amount: number): string {
  return 'Rs ' + Math.round(amount).toLocaleString('en-PK');
}
