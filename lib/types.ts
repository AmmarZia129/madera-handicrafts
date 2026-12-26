export type Availability = 'one_of_a_kind' | 'made_to_order' | 'in_stock';

export interface Category { id: string; name: string; slug: string; description?: string }

export interface Product {
  id: string; slug: string; name: string; description: string;
  price: number; compareAtPrice?: number | null;
  categorySlug: string; categoryName: string;
  images: string[]; stock: number; availability: Availability;
  dimensions: string; woodType: string; finish: string;
  productionTime: string; care: string; featured: boolean;
  published: boolean; isSample?: boolean;
  packedWeightGrams?: number; packedDimensions?: string; oversized?: boolean;
}

export interface CartItem { productId: string; slug: string; name: string; price: number; image: string; qty: number; availability: Availability }

export type PaymentMethod = 'easypaisa' | 'sadapay' | 'bank_transfer' | 'cod' | 'payoneer' | 'nsave';
export type PaymentStatus = 'Pending' | 'Under review' | 'Paid' | 'Refunded';
export type OrderStatus = 'Placed' | 'Confirmed' | 'In production' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled';

export interface OrderItem { productId: string; name: string; unitPrice: number; qty: number; lineTotal: number }

export interface Order {
  id: string; orderNumber: string; createdAt: string;
  customerName: string; phone: string; email?: string;
  address: string; city: string; notes?: string;
  items: OrderItem[]; subtotal: number; discount: number; shipping: number; total: number;
  couponCode?: string | null;
  paymentMethod: PaymentMethod; paymentStatus: PaymentStatus;
  transactionReference?: string | null;
  status: OrderStatus;
  utm?: Record<string, string>;
  demo?: boolean;
  country?: string; currency?: string;
  snapshot?: import('./markets').OrderSnapshot | null;
}

export interface StoreSettings {
  shippingFlat: number; freeShippingThreshold: number;
  paymentInstructions: Record<PaymentMethod, string>;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  shippingFlat: 350,
  freeShippingThreshold: 15000,
  paymentInstructions: {
    easypaisa: 'Send payment to our Easypaisa account (number shared on confirmation / set in Admin → Settings), then submit your transaction reference below.',
    sadapay: 'Send payment to our SadaPay account (details set in Admin → Settings), then submit your transaction reference below.',
    bank_transfer: 'Transfer to our bank account (details set in Admin → Settings), then submit your transaction reference below.',
    cod: 'Pay in cash when your order is delivered. Please keep the exact amount ready.',
    payoneer: 'Payoneer details shared after confirmation (subject to eligibility).',
    nsave: 'USD bank transfer details shared after confirmation (subject to eligibility).',
  },
};
