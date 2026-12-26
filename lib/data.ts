import { SAMPLE_CATEGORIES, SAMPLE_PRODUCTS } from './sample-data';
import { getServerSupabase, getServiceSupabase, isSupabaseConfigured } from './supabase';
import type { Category, Product } from './types';

// Server-side catalogue reads. With Supabase configured, published products
// come from the database; otherwise clearly-labelled sample data is used.
export async function getCategories(): Promise<Category[]> {
  const sb = getServiceSupabase() || getServerSupabase();
  if (sb) {
    const { data, error } = await sb.from('categories').select('id,name,slug,description').order('name');
    if (!error && data) return data as Category[];
    return []; // configured: never fall back to sample categories
  }
  return SAMPLE_CATEGORIES;
}

function mapProduct(row: Record<string, unknown>): Product {
  const images = (row.product_images as { url: string; sort_order: number }[] | undefined) || [];
  const cat = row.categories as { slug: string; name: string } | null;
  return {
    id: String(row.id), slug: String(row.slug), name: String(row.name),
    description: String(row.description || ''), price: Number(row.price),
    compareAtPrice: row.compare_at_price ? Number(row.compare_at_price) : null,
    categorySlug: cat?.slug || '', categoryName: cat?.name || '',
    images: images.sort((a, b) => a.sort_order - b.sort_order).map((i) => i.url),
    stock: Number(row.stock || 0),
    availability: (row.availability as Product['availability']) || 'in_stock',
    dimensions: String(row.dimensions || ''), woodType: String(row.wood_type || ''),
    finish: String(row.finish || ''), productionTime: String(row.production_time || ''),
    care: String(row.care || ''), featured: Boolean(row.featured),
    published: Boolean(row.published), isSample: false,
    packedWeightGrams: row.packed_weight_grams ? Number(row.packed_weight_grams) : undefined,
    packedDimensions: row.packed_dimensions ? String(row.packed_dimensions) : undefined,
    oversized: Boolean(row.oversized),
  };
}

const PRODUCT_SELECT = '*, categories(slug,name), product_images(url,sort_order)';

export async function getProducts(): Promise<{ products: Product[]; demo: boolean }> {
  const sb = getServiceSupabase() || getServerSupabase();
  if (sb) {
    const { data, error } = await sb.from('products').select(PRODUCT_SELECT).eq('published', true).order('created_at', { ascending: false });
    if (!error && data) return { products: data.map((r) => mapProduct(r as Record<string, unknown>)), demo: false };
  }
  if (isSupabaseConfigured) return { products: [], demo: false }; // never samples in production
  return { products: SAMPLE_PRODUCTS, demo: true };
}

export async function getProductBySlug(slug: string): Promise<{ product: Product | null; demo: boolean }> {
  const { products, demo } = await getProducts();
  return { product: products.find((p) => p.slug === slug) || null, demo };
}

export interface PublicReview { id:string; customerName:string; rating:number; title?:string; body:string; productName?:string; createdAt:string }
export async function getApprovedReviews(productId?: string, limit = 6): Promise<PublicReview[]> {
  const sb = getServerSupabase(); if (!sb) return [];
  let q = sb.from('reviews').select('id,customer_name,rating,title,body,created_at,products(name)').eq('status','approved').order('created_at',{ascending:false}).limit(limit);
  if (productId) q = q.eq('product_id', productId);
  const { data, error } = await q; if (error || !data) return [];
  return data.map((r: Record<string,unknown>) => ({ id:String(r.id), customerName:String(r.customer_name), rating:Number(r.rating),
    title:r.title?String(r.title):undefined, body:String(r.body), createdAt:String(r.created_at),
    productName:String((r.products as {name:string}|null)?.name||'') }));
}
