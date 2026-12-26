'use client';
import { demoOrders, demoProducts, localSettings } from './local-store';
import { SAMPLE_PRODUCTS } from './sample-data';
import { getBrowserSupabase, isSupabaseConfigured } from './supabase';
import { DEFAULT_SETTINGS, type Order, type Product, type StoreSettings } from './types';

// Admin data access. Demo mode: localStorage only (labelled in the UI).
// Supabase mode: browser client with the admin's session; RLS (is_admin())
// enforces access in the database, not just in this UI.
export const adminIsDemo = !isSupabaseConfigured;

export async function loadAdminProducts(): Promise<Product[]> {
  const sb = getBrowserSupabase();
  if (!sb) return demoProducts.get() ?? SAMPLE_PRODUCTS;
  const { data, error } = await sb.from('products')
    .select('*, categories(slug,name), product_images(url,sort_order)')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data.map((row: Record<string, unknown>) => {
    const cat = row.categories as { slug: string; name: string } | null;
    const imgs = ((row.product_images as { url: string; sort_order: number }[]) || []).sort((a, b) => a.sort_order - b.sort_order);
    return {
      id: String(row.id), slug: String(row.slug), name: String(row.name), description: String(row.description || ''),
      price: Number(row.price), compareAtPrice: row.compare_at_price ? Number(row.compare_at_price) : null,
      categorySlug: cat?.slug || '', categoryName: cat?.name || '', images: imgs.map((i) => i.url),
      stock: Number(row.stock || 0), availability: row.availability as Product['availability'],
      dimensions: String(row.dimensions || ''), woodType: String(row.wood_type || ''), finish: String(row.finish || ''),
      productionTime: String(row.production_time || ''), care: String(row.care || ''),
      featured: Boolean(row.featured), published: Boolean(row.published), isSample: false,
    };
  });
}

export async function saveAdminProduct(product: Product, all: Product[]): Promise<Product[]> {
  const sb = getBrowserSupabase();
  if (!sb) {
    const next = all.some((p) => p.id === product.id) ? all.map((p) => p.id === product.id ? product : p) : [product, ...all];
    demoProducts.set(next);
    return next;
  }
  const { data: cat } = await sb.from('categories').select('id').eq('slug', product.categorySlug).maybeSingle();
  const row = {
    slug: product.slug, name: product.name, description: product.description, price: product.price,
    compare_at_price: product.compareAtPrice || null, category_id: cat?.id || null, stock: product.stock,
    availability: product.availability, dimensions: product.dimensions, wood_type: product.woodType,
    finish: product.finish, production_time: product.productionTime, care: product.care,
    featured: product.featured, published: product.published,
  };
  const isNew = product.id.startsWith('new-');
  const { data, error } = isNew
    ? await sb.from('products').insert(row).select('id').single()
    : await sb.from('products').update(row).eq('id', product.id).select('id').single();
  if (error || !data) throw new Error(error?.message || 'Could not save product.');
  await sb.from('product_images').delete().eq('product_id', data.id);
  if (product.images.length) {
    await sb.from('product_images').insert(product.images.map((url, i) => ({ product_id: data.id, url, sort_order: i })));
  }
  await logActivity(isNew ? 'product_created' : 'product_updated', product.name);
  return loadAdminProducts();
}

export async function deleteAdminProduct(id: string, all: Product[]): Promise<Product[]> {
  const sb = getBrowserSupabase();
  if (!sb) { const next = all.filter((p) => p.id !== id); demoProducts.set(next); return next; }
  const { error } = await sb.from('products').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await logActivity('product_deleted', id);
  return loadAdminProducts();
}

/** Upload a product image to Supabase Storage (bucket: product-images). */
export async function uploadProductImage(file: File): Promise<string> {
  const sb = getBrowserSupabase();
  if (!sb) throw new Error('Image upload needs Supabase. In demo mode, paste an image URL instead.');
  const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
  const { error } = await sb.storage.from('product-images').upload(path, file);
  if (error) throw new Error(error.message);
  return sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}

export async function loadAdminOrders(): Promise<Order[]> {
  const sb = getBrowserSupabase();
  if (!sb) return demoOrders.list();
  const { data, error } = await sb.from('orders')
    .select('*, order_items(product_id,product_name,unit_price,qty,line_total), payments(transaction_reference), order_currency_snapshots(snapshot)')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data.map((o: Record<string, unknown>) => ({
    id: String(o.id), orderNumber: String(o.order_number), createdAt: String(o.created_at),
    customerName: String(o.customer_name), phone: String(o.phone), email: o.email ? String(o.email) : undefined,
    address: String(o.address), city: String(o.city), notes: o.notes ? String(o.notes) : undefined,
    items: ((o.order_items as Record<string, unknown>[]) || []).map((i) => ({
      productId: String(i.product_id || ''), name: String(i.product_name), unitPrice: Number(i.unit_price), qty: Number(i.qty), lineTotal: Number(i.line_total),
    })),
    subtotal: Number(o.subtotal), discount: Number(o.discount), shipping: Number(o.shipping), total: Number(o.total),
    couponCode: o.coupon_code ? String(o.coupon_code) : null,
    paymentMethod: o.payment_method as Order['paymentMethod'], paymentStatus: o.payment_status as Order['paymentStatus'],
    transactionReference: ((o.payments as { transaction_reference: string }[]) || [])[0]?.transaction_reference || null,
    status: o.status as Order['status'], utm: (o.utm as Record<string, string>) || {},
    country: o.country ? String(o.country) : undefined, currency: o.currency ? String(o.currency) : undefined,
    snapshot: ((o.order_currency_snapshots as { snapshot: Order['snapshot'] }[]) || [])[0]?.snapshot || null,
  }));
}

export async function updateAdminOrder(order: Order, patch: Partial<Order>): Promise<string> {
  const sb = getBrowserSupabase();
  if (!sb) { demoOrders.update(order.orderNumber, patch); return 'Demo: updated locally, no email sent.'; }
  const res = await fetch('/api/admin/order-update', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: order.id, status: patch.status, paymentStatus: patch.paymentStatus }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Update failed.');
  await logActivity('order_updated', `${order.orderNumber} ${JSON.stringify(patch)}`);
  return data.email?.status === 'sent' ? 'Customer emailed.' : `Email ${data.email?.status || 'skipped'}: ${data.email?.detail || ''}`;
}

export async function loadAdminSettings(): Promise<StoreSettings> {
  const sb = getBrowserSupabase();
  if (!sb) return localSettings.get();
  const { data } = await sb.from('settings').select('key,value');
  const settings: StoreSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  for (const row of data || []) {
    if (row.key === 'shipping_flat') settings.shippingFlat = Number(row.value) || settings.shippingFlat;
    if (row.key === 'free_shipping_threshold') settings.freeShippingThreshold = Number(row.value) || settings.freeShippingThreshold;
    if (row.key === 'payment_instructions' && row.value && typeof row.value === 'object') {
      settings.paymentInstructions = { ...settings.paymentInstructions, ...(row.value as object) };
    }
  }
  return settings;
}

export async function saveAdminSettings(settings: StoreSettings): Promise<void> {
  const sb = getBrowserSupabase();
  if (!sb) { localSettings.set(settings); return; }
  const rows = [
    { key: 'shipping_flat', value: settings.shippingFlat },
    { key: 'free_shipping_threshold', value: settings.freeShippingThreshold },
    { key: 'payment_instructions', value: settings.paymentInstructions },
  ];
  const { error } = await sb.from('settings').upsert(rows, { onConflict: 'key' });
  if (error) throw new Error(error.message);
  await logActivity('settings_updated', 'shipping/payment instructions');
}

async function logActivity(action: string, detail: string) {
  const sb = getBrowserSupabase();
  if (!sb) return;
  const { data } = await sb.auth.getUser();
  await sb.from('admin_activity').insert({ admin_id: data.user?.id || null, action, detail: detail.slice(0, 300) });
}

export interface CustomRequest { id:string; name:string; phone:string; email?:string; requestType:string; description:string; engravingText?:string; dimensions?:string; budget?:number; referenceUrl?:string; status:string; createdAt:string }
export async function loadCustomRequests(): Promise<CustomRequest[]> {
  const sb=getBrowserSupabase(); if(!sb) return [];
  const {data}=await sb.from('custom_requests').select('*').order('created_at',{ascending:false});
  return (data||[]).map((r:Record<string,unknown>)=>({id:String(r.id),name:String(r.name),phone:String(r.phone),email:r.email?String(r.email):undefined,requestType:String(r.request_type),description:String(r.description),engravingText:r.engraving_text?String(r.engraving_text):undefined,dimensions:r.dimensions?String(r.dimensions):undefined,budget:r.budget?Number(r.budget):undefined,referenceUrl:r.reference_url?String(r.reference_url):undefined,status:String(r.status),createdAt:String(r.created_at)}));
}
export async function updateCustomRequest(id:string,status:string){const sb=getBrowserSupabase();if(!sb)return;const{error}=await sb.from('custom_requests').update({status}).eq('id',id);if(error)throw new Error(error.message);await logActivity('custom_request_updated',`${id} ${status}`);}
export interface AdminReview{id:string;productName:string;customerName:string;rating:number;title?:string;body:string;status:string;createdAt:string}
export async function loadAdminReviews():Promise<AdminReview[]>{const sb=getBrowserSupabase();if(!sb)return[];const{data}=await sb.from('reviews').select('*,products(name)').order('created_at',{ascending:false});return(data||[]).map((r:Record<string,unknown>)=>({id:String(r.id),productName:String((r.products as {name:string}|null)?.name||''),customerName:String(r.customer_name),rating:Number(r.rating),title:r.title?String(r.title):undefined,body:String(r.body),status:String(r.status),createdAt:String(r.created_at)}));}
export async function updateReview(id:string,status:string){const sb=getBrowserSupabase();if(!sb)return;const{data}=await sb.auth.getUser();const{error}=await sb.from('reviews').update({status,approved_by:status==='approved'?data.user?.id||null:null,approved_at:status==='approved'?new Date().toISOString():null}).eq('id',id);if(error)throw new Error(error.message);await logActivity('review_'+status,id);}
export interface NotifyRow{id:string;productName:string;email?:string;phone?:string;createdAt:string;notifiedAt?:string}
export async function loadStockNotifications():Promise<NotifyRow[]>{const sb=getBrowserSupabase();if(!sb)return[];const{data}=await sb.from('stock_notifications').select('*,products(name)').order('created_at',{ascending:false});return(data||[]).map((r:Record<string,unknown>)=>({id:String(r.id),productName:String((r.products as {name:string}|null)?.name||''),email:r.email?String(r.email):undefined,phone:r.phone?String(r.phone):undefined,createdAt:String(r.created_at),notifiedAt:r.notified_at?String(r.notified_at):undefined}));}
export async function markNotified(id:string){const sb=getBrowserSupabase();if(!sb)return;await sb.from('stock_notifications').update({notified_at:new Date().toISOString()}).eq('id',id);}
