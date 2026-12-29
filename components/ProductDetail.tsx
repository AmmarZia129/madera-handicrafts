'use client';
import Image from 'next/image';
import Link from 'next/link';
import { Check, Clock, HeartHandshake, MessageCircle, Minus, Plus, Ruler, ShoppingBag, TreePine } from 'lucide-react';
import { useState } from 'react';
import { AVAILABILITY_LABEL } from './ProductCard';
import { useCart } from '@/lib/local-store';
import { useMarket } from './MarketProvider';
import { whatsappLink } from '@/lib/supabase';
import type { Product } from '@/lib/types';
import { NotifyMe, WishlistButton } from './Phase2Widgets';

export default function ProductDetail({ product }: { product: Product }) {
  const cart = useCart();
  const { formatPkr } = useMarket();
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const soldOut = product.availability !== 'made_to_order' && product.stock <= 0;
  const maxQty = product.availability === 'one_of_a_kind' ? 1 : product.availability === 'in_stock' ? Math.max(1, product.stock) : 10;

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-gold/30 bg-sand">
          <Image src={product.images[img] || '/logo-mark.png'} alt={product.name} fill className="object-cover" sizes="(max-width:768px) 100vw, 50vw" priority />
          {product.isSample && <span className="absolute right-3 top-3 rounded-full bg-gold px-3 py-1 text-xs font-bold text-white">SAMPLE PRODUCT</span>}
        </div>
        {product.images.length > 1 && (
          <div className="mt-3 flex gap-3">
            {product.images.map((src, i) => (
              <button key={src + i} onClick={() => setImg(i)} aria-label={`View image ${i + 1}`}
                className={`relative h-20 w-24 overflow-hidden rounded-xl border-2 ${i === img ? 'border-gold' : 'border-transparent'}`}>
                <Image src={src} alt="" fill className="object-cover" sizes="96px" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-gold-dark">{product.categoryName} · {AVAILABILITY_LABEL[product.availability]}</p>
        <h1 className="mt-2 text-4xl leading-tight">{product.name}</h1>
        <p className="mt-3 text-2xl font-semibold">{formatPkr(product.price)}
          {product.compareAtPrice ? <span className="ml-2 text-base font-normal text-walnut-muted line-through">{formatPkr(product.compareAtPrice)}</span> : null}
        </p>
        <p className="mt-4 leading-relaxed text-walnut-muted">{product.description}</p>

        <div className="card mt-5 space-y-2.5 p-5 text-sm">
          {product.dimensions && (<p className="flex gap-2"><Ruler size={16} className="mt-0.5 shrink-0 text-gold-dark" /><span><strong>Dimensions:</strong> {product.dimensions}</span></p>)}
          <p className="flex gap-2"><TreePine size={16} className="mt-0.5 shrink-0 text-gold-dark" /><span><strong>Wood:</strong> {product.woodType || '—'} · <strong>Finish:</strong> {product.finish ? product.finish.replace(/laquer/gi, 'lacquer') : '—'}</span></p>
          <p className="flex gap-2"><Clock size={16} className="mt-0.5 shrink-0 text-gold-dark" /><span><strong>Production time:</strong> {product.productionTime || '—'}</span></p>
          <p className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-gold-dark" /><span><strong>Availability:</strong>{' '}
            {product.availability === 'one_of_a_kind'
              ? soldOut ? 'This one-of-a-kind piece has sold.' : 'One of a kind — only this single piece exists. When it sells, it is gone.'
              : product.availability === 'made_to_order'
                ? 'Made to order for you after confirmation — production time above applies before dispatch.'
                : soldOut ? 'Currently out of stock.' : product.stock <= 10 ? `${product.stock} in stock, ready to ship.` : 'In stock, ready to ship.'}
          </span></p>
          {product.care && (<p className="flex gap-2"><HeartHandshake size={16} className="mt-0.5 shrink-0 text-gold-dark" /><span><strong>Care:</strong> {product.care}</span></p>)}
        </div>

        <p className="mt-4 rounded-xl bg-cream/70 p-3 text-sm text-walnut-soft">
          Handmade notice: each piece is made by hand from natural wood, so grain, colour and small marks vary
          slightly from the photos. Your piece will be uniquely yours.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-full border border-gold/50">
            <button aria-label="Decrease quantity" className="p-2.5" onClick={() => setQty(Math.max(1, qty - 1))}><Minus size={16} /></button>
            <span className="w-8 text-center font-semibold">{qty}</span>
            <button aria-label="Increase quantity" className="p-2.5" onClick={() => setQty(Math.min(maxQty, qty + 1))}><Plus size={16} /></button>
          </div>
          <button disabled={soldOut} className="btn-primary" onClick={() => { cart.add(product, qty); setAdded(true); }}>
            <ShoppingBag size={16} /> {soldOut ? 'Sold out' : added ? 'Added to cart ✓' : 'Add to cart'}
          </button>
          <a className="btn-outline" target="_blank" rel="noreferrer"
            href={whatsappLink(`Hello Madera Handicrafts,

I am interested in this product:

Product: ${product.name}
Price: ${formatPkr(product.price)}
Quantity: ${qty}
Product link: https://madera-handicrafts.vercel.app/product/${product.slug}

Please confirm availability and delivery charges.`)}>
            <MessageCircle size={16} /> Ask on WhatsApp
          </a>
          <WishlistButton product={product} />
        </div>
        {soldOut && <NotifyMe product={product} />}
        {added && <Link href="/cart" className="mt-3 inline-block text-sm font-semibold text-gold-dark">Go to cart →</Link>}
        <p className="mt-4 text-sm text-walnut-muted">Want engraving or a custom size? <Link href="/custom-order" className="font-semibold text-gold-dark">Request a custom order</Link>.</p>
      </div>
    </div>
  );
}
