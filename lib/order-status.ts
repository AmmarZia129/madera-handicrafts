// Pure order / payment status rules. Payment is NEVER auto-marked Paid from a
// submitted transaction reference — an admin verifies it manually.

export const ORDER_FLOW = ['Placed', 'Confirmed', 'In production', 'Packed', 'Shipped', 'Delivered'] as const;
export type OrderFlowStatus = (typeof ORDER_FLOW)[number];
export type AnyOrderStatus = OrderFlowStatus | 'Cancelled';
export const PAYMENT_STATUSES = ['Pending', 'Under review', 'Paid', 'Refunded'] as const;
export type AnyPaymentStatus = (typeof PAYMENT_STATUSES)[number];

export function nextOrderStatus(current: AnyOrderStatus): OrderFlowStatus | null {
  const i = ORDER_FLOW.indexOf(current as OrderFlowStatus);
  if (i < 0 || i === ORDER_FLOW.length - 1) return null;
  return ORDER_FLOW[i + 1];
}

export function canTransitionOrder(from: AnyOrderStatus, to: AnyOrderStatus): boolean {
  if (from === to) return false;
  if (to === 'Cancelled') return from === 'Placed' || from === 'Confirmed';
  const fi = ORDER_FLOW.indexOf(from as OrderFlowStatus);
  const ti = ORDER_FLOW.indexOf(to as OrderFlowStatus);
  if (fi < 0 || ti < 0) return false;
  // Forward only, one step at a time (no skipping production/packing stages).
  return ti === fi + 1;
}

export function canTransitionPayment(from: AnyPaymentStatus, to: AnyPaymentStatus): boolean {
  if (from === to) return false;
  const allowed: Record<AnyPaymentStatus, AnyPaymentStatus[]> = {
    Pending: ['Under review', 'Paid'],
    'Under review': ['Paid', 'Pending'],
    Paid: ['Refunded'],
    Refunded: [],
  };
  return allowed[from].includes(to);
}

/** Initial payment status for a new order. A reference only moves it to review. */
export function initialPaymentStatus(method: string, transactionReference?: string | null): AnyPaymentStatus {
  if (method === 'cod') return 'Pending';
  return transactionReference && transactionReference.trim() ? 'Under review' : 'Pending';
}

export function makeOrderNumber(seed?: number): string {
  const n = seed ?? Math.floor(10000 + Math.random() * 90000);
  return `MD-${String(n).padStart(5, '0')}`;
}
