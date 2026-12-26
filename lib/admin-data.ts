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

export async function updateAdminOrder(order: Order, patch: Partial<Order>): Promise<void> {
  const sb = getBrowserSupabase();
  if (!sb) { demoOrders.update(order.orderNumber, patch); return; }
  if (patch.status === 'Cancelled') {
    const { error } = await sb.rpc('cancel_order_restore_stock', { p_order_id: order.id });
    if (error) throw new Error(error.message);
    if (patch.paymentStatus) await sb.from('payments').update({ status: patch.paymentStatus }).eq('order_id', order.id);
    await logActivity('order_cancelled_stock_restored', order.orderNumber);
    return;
  }
  const row: Record<string, unknown> = {};
  if (patch.status) row.status = patch.status;
  if (patch.paymentStatus) row.payment_status = patch.paymentStatus;
  if (Object.keys(row).length) {
    const { error } = await sb.from('orders').update(row).eq('id', order.id);
    if (error) throw new Error(error.message);
  }
  if (patch.paymentStatus) await sb.from('payments').update({ status: patch.paymentStatus }).eq('order_id', order.id);
  await logActivity('order_updated', `${order.orderNumber} ${JSON.stringify(patch)}`);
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
