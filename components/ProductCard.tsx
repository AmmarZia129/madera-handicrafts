'use client';
import Image from 'next/image';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '@/lib/local-store';
import { useMarket } from './MarketProvider';
import type { Product } from '@/lib/types';
import { WishlistButton } from './Phase2Widgets';

export const AVAILABILITY_LABEL: Record<Product['availability'], string> = {
  one_of_a_kind: 'One of a kind', made_to_order: 'Made to order', in_stock: 'In stock',
};

export default function ProductCard({ product }: { product: Product }) {
  const cart = useCart();
  const { formatPkr } = useMarket();
  const [added, setAdded] = useState(false);
  const soldOut = product.availability !== 'made_to_order' && product.stock <= 0;
  return (
    <article className="card rise overflow-hidden">
      <Link href={`/product/${product.slug}`} className="relative block aspect-[4/3] bg-sand">
        <Image src={product.images[0] || '/logo-mark.png'} alt={product.name} fill className="object-cover" sizes="(max-width:640px) 100vw, 33vw" />
        <span className="absolute left-3 top-3 rounded-full bg-ivory/95 px-2.5 py-1 text-[11px] font-semibold text-walnut">{AVAILABILITY_LABEL[product.availability]}</span>
        <span className="absolute bottom-3 right-3"><WishlistButton product={product} small /></span>
        {product.isSample && <span className="absolute right-3 top-3 rounded-full bg-gold px-2.5 py-1 text-[11px] font-bold text-white">SAMPLE</span>}
      </Link>
      <div className="p-4">
        <p className="text-[11px] uppercase tracking-widest text-gold-dark">{product.categoryName}</p>
        <Link href={`/product/${product.slug}`} className="mt-1 block font-display text-lg leading-snug hover:text-gold-dark">{product.name}</Link>
        <p className="mt-1 text-sm text-walnut-muted">{product.woodType} · {product.productionTime}</p>
        <div className="mt-3 flex items-center justify-between">
          <p className="font-semibold">{formatPkr(product.price)}
            {product.compareAtPrice ? <span className="ml-2 text-sm font-normal text-walnut-muted line-through">{formatPkr(product.compareAtPrice)}</span> : null}
          </p>
          <button disabled={soldOut} onClick={() => { cart.add(product); setAdded(true); setTimeout(() => setAdded(false), 1600); }}
            className="inline-flex items-center gap-1.5 rounded-full bg-walnut px-3.5 py-2 text-xs font-semibold text-ivory hover:bg-walnut-soft disabled:opacity-40">
            <ShoppingBag size={14} /> {soldOut ? 'Sold out' : added ? 'Added ✓' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
