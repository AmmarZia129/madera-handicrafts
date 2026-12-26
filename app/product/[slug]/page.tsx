export const dynamic = 'force-dynamic';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import ProductDetail from '@/components/ProductDetail';
import { getApprovedReviews, getProductBySlug, getProducts } from '@/lib/data';
import { ReviewForm } from '@/components/Phase2Widgets';
import { Star } from 'lucide-react';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { product } = await getProductBySlug(params.slug);
  if (!product) return { title: 'Product not found' };
  return {
    title: product.name,
    description: product.description.slice(0, 160),
    openGraph: { title: `${product.name} | Madera Handicrafts`, description: product.description.slice(0, 160), images: product.images.slice(0, 1) },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const { product } = await getProductBySlug(params.slug);
  if (!product) notFound();
  const { products } = await getProducts();
  const reviews = await getApprovedReviews(product.id);
  const related = products.filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug).slice(0, 3);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/shop" className="text-sm font-semibold text-gold-dark">← Back to shop</Link>
      <div className="mt-5"><ProductDetail product={product} /></div>
      <section className="mt-14"><h2 className="text-3xl">Customer reviews</h2>
        {reviews.length === 0 ? <p className="mt-3 text-walnut-muted">No approved reviews yet for this piece.</p> :
        <div className="mt-5 grid gap-4 md:grid-cols-3">{reviews.map(r=>(<figure key={r.id} className="card p-5">
          <div className="flex gap-0.5 text-gold">{Array.from({length:r.rating}).map((_,i)=><Star key={i} size={15} fill="currentColor"/>)}</div>
          <blockquote className="mt-3 text-sm">“{r.body}”</blockquote><figcaption className="mt-3 text-xs font-semibold text-walnut-muted">{r.customerName} · verified delivered order</figcaption></figure>))}</div>}
        <ReviewForm product={product} /></section>
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="text-3xl">You may also like</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </div>
  );
}
