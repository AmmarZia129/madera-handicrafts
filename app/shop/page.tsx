export const dynamic = 'force-dynamic';
import type { Metadata } from 'next';
import ShopClient from '@/components/ShopClient';
import { getCategories, getProducts } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Shop Handmade Wooden Pieces',
  description: 'Browse handmade wooden decor, kitchen pieces, furniture and engraved gifts — one-of-a-kind and made to order, delivered across Pakistan.',
};

export default async function ShopPage({ searchParams }: { searchParams: { category?: string } }) {
  const [{ products, demo }, categories] = await Promise.all([getProducts(), getCategories()]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl">Shop{demo && <span className="ml-2 align-middle font-sans text-sm font-semibold text-gold-dark">(sample products in demo mode)</span>}</h1>
      <p className="mt-2 max-w-2xl text-walnut-muted">Every piece is handmade — grain, tone and tiny marks will vary slightly from the photos. That is the point.</p>
      <div className="mt-6"><ShopClient products={products} categories={categories} initialCategory={searchParams.category || 'all'} /></div>
    </div>
  );
}
