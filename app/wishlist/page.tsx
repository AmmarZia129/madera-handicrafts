'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import ProductCard from '@/components/ProductCard';
import { useWishlist } from '@/lib/local-store';
import { getBrowserSupabase } from '@/lib/supabase';
import type { Product } from '@/lib/types';
export default function WishlistPage(){
 const w=useWishlist(); const [products,setProducts]=useState<Product[]>([]);
 useEffect(()=>{ fetch('/api/markets').catch(()=>{}); // warm
   // fetch catalogue via shop API-less approach: use Supabase or sample through products endpoint fallback
   (async()=>{ const sb=getBrowserSupabase();
     if(sb){ const {data}=await sb.from('products').select('*,categories(slug,name),product_images(url,sort_order)').eq('published',true);
       setProducts((data||[]).map((r:Record<string,unknown>)=>({id:String(r.id),slug:String(r.slug),name:String(r.name),description:String(r.description||''),price:Number(r.price),compareAtPrice:r.compare_at_price?Number(r.compare_at_price):null,categorySlug:String((r.categories as {slug:string}|null)?.slug||''),categoryName:String((r.categories as {name:string}|null)?.name||''),images:((r.product_images as {url:string}[])||[]).map(i=>i.url),stock:Number(r.stock||0),availability:r.availability as Product['availability'],dimensions:String(r.dimensions||''),woodType:String(r.wood_type||''),finish:String(r.finish||''),productionTime:String(r.production_time||''),care:String(r.care||''),featured:Boolean(r.featured),published:true}))); }
     else { const m=await import('@/lib/sample-data'); setProducts(m.SAMPLE_PRODUCTS); }
   })(); },[]);
 const mine=products.filter(p=>w.ids.includes(p.id));
 return <div className="mx-auto max-w-6xl px-4 py-12"><h1 className="text-4xl">Your wishlist</h1>
 <p className="mt-2 text-walnut-muted">Saved on this device; signed-in customers also sync to their account.</p>
 {mine.length===0?<div className="card mt-6 p-10 text-center"><p className="text-walnut-muted">Nothing saved yet — tap the heart on any piece.</p><Link href="/shop" className="btn-primary mt-4">Browse shop</Link></div>
 :<div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{mine.map(p=><ProductCard key={p.id} product={p}/>)}</div>}</div>;
}
