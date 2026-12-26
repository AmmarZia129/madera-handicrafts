import type { MetadataRoute } from 'next';
import { getProducts } from '@/lib/data';
import { SITE_URL } from '@/lib/supabase';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getProducts();
  const staticPages = ['', '/shop', '/custom-order', '/track'].map((p) => ({
    url: `${SITE_URL}${p}`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.7,
  }));
  return [...staticPages, ...products.map((p) => ({
    url: `${SITE_URL}/product/${p.slug}`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.8,
  }))];
}
