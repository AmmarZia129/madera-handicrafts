import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import ProductDetail from '@/components/ProductDetail';
import { getProductBySlug, getProducts } from '@/lib/data';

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
  const related = products.filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug).slice(0, 3);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/shop" className="text-sm font-semibold text-gold-dark">← Back to shop</Link>
      <div className="mt-5"><ProductDetail product={product} /></div>
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="text-3xl">You may also like</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </div>
  );
}
