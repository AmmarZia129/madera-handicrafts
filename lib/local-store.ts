'use client';
import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, type CartItem, type Order, type Product, type StoreSettings } from './types';

// Local (browser) persistence: cart always; demo orders/settings/product
// overrides only in demo mode, where they are clearly labelled as local-only.
const KEYS = { cart: 'madera_cart', orders: 'madera_demo_orders', settings: 'madera_settings', products: 'madera_demo_products', utm: 'madera_utm', wishlist: 'madera_wishlist' };

function read<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : fallback; } catch { return fallback; }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); window.dispatchEvent(new Event('madera-store')); } catch { /* ignore */ }
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => {
    const load = () => setItems(read<CartItem[]>(KEYS.cart, []));
    load(); window.addEventListener('madera-store', load);
    return () => window.removeEventListener('madera-store', load);
  }, []);
  const save = (next: CartItem[]) => { setItems(next); write(KEYS.cart, next); };
  return {
    items,
    count: items.reduce((s, i) => s + i.qty, 0),
    add(product: Product, qty = 1) {
      const max = product.availability === 'one_of_a_kind' ? 1 : 99;
      const existing = items.find((i) => i.productId === product.id);
      if (existing) save(items.map((i) => i.productId === product.id ? { ...i, qty: Math.min(max, i.qty + qty) } : i));
      else save([...items, { productId: product.id, slug: product.slug, name: product.name, price: product.price, image: product.images[0] || '/logo-mark.png', qty: Math.min(max, qty), availability: product.availability }]);
    },
    setQty(productId: string, qty: number) {
      save(qty <= 0 ? items.filter((i) => i.productId !== productId) : items.map((i) => i.productId === productId ? { ...i, qty: i.availability === 'one_of_a_kind' ? 1 : qty } : i));
    },
    remove(productId: string) { save(items.filter((i) => i.productId !== productId)); },
    clear() { save([]); },
  };
}

export const demoOrders = {
  list: (): Order[] => read<Order[]>(KEYS.orders, []),
  add(order: Order) { write(KEYS.orders, [order, ...demoOrders.list()]); },
  update(orderNumber: string, patch: Partial<Order>) {
    write(KEYS.orders, demoOrders.list().map((o) => o.orderNumber === orderNumber ? { ...o, ...patch } : o));
  },
};

export const localSettings = {
  get: (): StoreSettings => ({ ...DEFAULT_SETTINGS, ...read<Partial<StoreSettings>>(KEYS.settings, {}) }),
  set(s: StoreSettings) { write(KEYS.settings, s); },
};

export const demoProducts = {
  get: (): Product[] | null => read<Product[] | null>(KEYS.products, null),
  set(p: Product[]) { write(KEYS.products, p); },
};

export function captureUtm() {
  try {
    const params = new URLSearchParams(window.location.search);
    const utm: Record<string, string> = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach((k) => {
      const v = params.get(k); if (v) utm[k] = v.slice(0, 120);
    });
    // TikTok click id is a strong signal of TikTok traffic.
    const ttclid = params.get('ttclid');
    if (ttclid) { utm.ttclid = ttclid.slice(0, 120); if (!utm.utm_source) utm.utm_source = 'tiktok'; }
    if (Object.keys(utm).length) localStorage.setItem(KEYS.utm, JSON.stringify(utm));
  } catch { /* ignore */ }
}
export function storedUtm(): Record<string, string> { return read<Record<string, string>>(KEYS.utm, {}); }

import { toggleWishlist } from './phase2';
export function useWishlist() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => { const load=()=>setIds(read<string[]>(KEYS.wishlist,[])); load(); window.addEventListener('madera-store',load); return ()=>window.removeEventListener('madera-store',load); },[]);
  return { ids, has:(id:string)=>ids.includes(id),
    toggle(id:string){ const next=toggleWishlist(ids,id); setIds(next); write(KEYS.wishlist,next);
      // sync to account when signed in (RLS own rows); guest wishlist stays local
      import('./supabase').then(async ({getBrowserSupabase})=>{ const sb=getBrowserSupabase(); if(!sb)return;
        const {data}=await sb.auth.getUser(); if(!data.user)return;
        if(next.includes(id)) await sb.from('wishlist_items').upsert({user_id:data.user.id,product_id:id},{onConflict:'user_id,product_id'});
        else await sb.from('wishlist_items').delete().eq('user_id',data.user.id).eq('product_id',id);
      }).catch(()=>{}); } };
}
