export const dynamic = 'force-dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { Hammer, Leaf, MessageCircle, ShieldCheck, Star, Truck } from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import { getApprovedReviews, getCategories, getProducts } from '@/lib/data';
import { SAMPLE_REVIEWS } from '@/lib/sample-data';
import { whatsappLink } from '@/lib/supabase';

export default async function HomePage() {
  const [{ products, demo }, categories, realReviews] = await Promise.all([getProducts(), getCategories(), getApprovedReviews(undefined, 3)]);
  const featured = products.filter((p) => p.featured).slice(0, 4);
  return (
    <div>
      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2 md:py-20">
        <div className="rise">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-gold-dark">Handmade in Pakistan</p>
          <h1 className="mt-3 text-4xl leading-tight md:text-6xl">Where Wood<br />Becomes <span className="text-gold-dark">Art</span></h1>
          <p className="mt-4 max-w-md text-walnut-muted">
            Small-batch pieces in sheesham, walnut and mango wood — carved, sanded and finished by hand.
            One-of-a-kind pieces, made-to-order furniture, and engraved gifts made to be kept.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/shop" className="btn-primary">Shop the collection</Link>
            <Link href="/custom-order" className="btn-outline">Request a custom piece</Link>
          </div>
          <div className="mt-8 grid max-w-md grid-cols-3 gap-3 text-center text-xs text-walnut-muted">
            <span className="flex flex-col items-center gap-1"><Hammer size={18} className="text-gold-dark" />Hand-finished</span>
            <span className="flex flex-col items-center gap-1"><Truck size={18} className="text-gold-dark" />Nationwide delivery</span>
            <span className="flex flex-col items-center gap-1"><ShieldCheck size={18} className="text-gold-dark" />COD available</span>
          </div>
        </div>
        <div className="rise relative mx-auto w-full max-w-md">
          <div className="overflow-hidden rounded-[2rem] border border-gold/30 shadow-soft">
            <Image src="/logo-full.jpg" alt="Madera Handicrafts — Where Wood Becomes Art" width={720} height={720} className="h-auto w-full object-cover" priority />
          </div>
          <p className="mt-3 text-center text-xs text-walnut-muted">Every grain tells its own story — no two pieces are ever identical.</p>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-4 py-8">
        <h2 className="text-3xl">Browse by category</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.slug} href={`/shop?category=${c.slug}`} className="card p-5 transition hover:border-gold">
              <Leaf className="text-gold-dark" size={20} />
              <h3 className="mt-2 text-xl">{c.name}</h3>
              <p className="mt-1 text-sm text-walnut-muted">{c.description}</p>
              <span className="mt-3 inline-block text-sm font-semibold text-gold-dark">Explore →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex items-end justify-between">
          <h2 className="text-3xl">Featured pieces{demo && <span className="ml-2 align-middle text-sm font-sans font-semibold text-gold-dark">(sample products)</span>}</h2>
          <Link href="/shop" className="text-sm font-semibold text-gold-dark">View all →</Link>
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(featured.length ? featured : products.slice(0, 4)).map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* Story */}
      <section className="mt-10 bg-sand/70 py-14">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 md:grid-cols-[auto,1fr]">
          <Image src="/logo-mark.png" alt="Madera Handicrafts mark" width={180} height={180} className="mx-auto h-40 w-40 object-contain" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-gold-dark">Our story</p>
            <h2 className="mt-2 text-3xl">From a single plank to a piece with a past</h2>
            <p className="mt-3 max-w-2xl text-walnut-muted">
              Madera began with a simple belief: wood already carries art inside it — the maker&apos;s job is to reveal it.
              Each board is chosen for its grain, shaped slowly, and finished with natural oils and waxes so the piece
              ages gracefully in your home. Small imperfections are not flaws; they are the signature of a human hand.
            </p>
            <a href={whatsappLink('Assalam-o-Alaikum Madera Handicrafts, I would like to ask about a custom piece.')} target="_blank" rel="noreferrer" className="btn-gold mt-5">
              <MessageCircle size={16} /> Ask on WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* Reviews — sample reviews only in demo mode */}
      {!demo && realReviews.length > 0 && (
      <section className="mx-auto max-w-6xl px-4 py-12"><h2 className="text-3xl">Kind words from customers</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">{realReviews.map(r=>(<figure key={r.id} className="card p-5">
          <div className="flex gap-0.5 text-gold">{Array.from({length:r.rating}).map((_,i)=><Star key={i} size={15} fill="currentColor"/>)}</div>
          <blockquote className="mt-3 text-sm text-walnut-soft">“{r.body}”</blockquote>
          <figcaption className="mt-3 text-xs font-semibold text-walnut-muted">{r.customerName}{r.productName ? ` · ${r.productName}` : ''} · verified delivered order</figcaption></figure>))}</div></section>)}
      {demo && (
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-3xl">Kind words{ <span className="ml-2 align-middle font-sans text-sm font-semibold text-gold-dark">(sample reviews — replace with real ones)</span>}</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {SAMPLE_REVIEWS.map((r) => (
            <figure key={r.name} className="card p-5">
              <div className="flex gap-0.5 text-gold">{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={15} fill="currentColor" />)}</div>
              <blockquote className="mt-3 text-sm text-walnut-soft">“{r.text}”</blockquote>
              <figcaption className="mt-3 text-xs font-semibold text-walnut-muted">{r.name} · {r.product}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      )}
    </div>
  );
}
