'use client';
import { Bell, Heart, Star, Upload } from 'lucide-react';
import { useState } from 'react';
import { useWishlist } from '@/lib/local-store';
import type { Product } from '@/lib/types';

export function WishlistButton({ product, small }: { product: Product; small?: boolean }) {
  const w = useWishlist(); const active = w.has(product.id);
  return <button aria-label={active ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={active}
    onClick={() => w.toggle(product.id)}
    className={small ? 'rounded-full bg-ivory/95 p-2 shadow' : 'btn-outline'}>
    <Heart size={16} className={active ? 'fill-gold text-gold' : ''} />{!small && (active ? ' Wishlisted' : ' Wishlist')}
  </button>;
}
export function NotifyMe({ product }: { product: Product }) {
  const [contact, setContact] = useState(''); const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent) { e.preventDefault();
    const isEmail = contact.includes('@');
    const res = await fetch('/api/notify-me', { method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ productId: product.id, email: isEmail ? contact : '', phone: isEmail ? '' : contact }) });
    const d = await res.json().catch(()=>({})); setMsg(d.message || d.error || 'Saved.');
  }
  return <form onSubmit={submit} className="card mt-4 p-4">
    <p className="flex items-center gap-2 font-semibold"><Bell size={16} className="text-gold-dark"/> Notify me when available</p>
    <div className="mt-2 flex gap-2"><input aria-label="Email or phone" required placeholder="Email or WhatsApp number" value={contact} onChange={e=>setContact(e.target.value)} />
    <button className="btn-gold shrink-0">Notify me</button></div>{msg && <p className="mt-2 text-sm">{msg}</p>}
  </form>;
}
export function ReviewForm({ product }: { product: Product }) {
  const [f, setF] = useState({ orderNumber:'', phone:'', customerName:'', rating:5, title:'', body:'' });
  const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent) { e.preventDefault();
    const res = await fetch('/api/reviews', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ ...f, productId: product.id }) });
    const d = await res.json().catch(()=>({})); setMsg(d.message || d.error || 'Saved.');
  }
  const set=(k:string,v:unknown)=>setF(x=>({...x,[k]:v}));
  return <form onSubmit={submit} className="card mt-4 grid gap-3 p-5 sm:grid-cols-2">
    <h3 className="text-xl sm:col-span-2">Review this piece (delivered orders only)</h3>
    <div><label>Order number</label><input required placeholder="MD-12345" value={f.orderNumber} onChange={e=>set('orderNumber',e.target.value)}/></div>
    <div><label>Phone used for order</label><input required value={f.phone} onChange={e=>set('phone',e.target.value)}/></div>
    <div><label>Your name</label><input required value={f.customerName} onChange={e=>set('customerName',e.target.value)}/></div>
    <div><label>Rating</label><select value={f.rating} onChange={e=>set('rating',Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{'★'.repeat(n)} ({n})</option>)}</select></div>
    <div className="sm:col-span-2"><label>Review</label><textarea required rows={3} value={f.body} onChange={e=>set('body',e.target.value)} placeholder="How is the piece in your home?"/></div>
    <button className="btn-primary sm:col-span-2"><Star size={16}/> Submit for approval</button>
    {msg && <p className="rounded-lg bg-cream p-3 text-sm sm:col-span-2">{msg}</p>}
  </form>;
}
export function ScreenshotUpload({ orderNumber, phone }: { orderNumber: string; phone: string }) {
  const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) { e.preventDefault();
    const fd = new FormData(e.currentTarget); fd.set('orderNumber', orderNumber); fd.set('phone', phone);
    const res = await fetch('/api/payment-screenshot', { method:'POST', body: fd });
    const d = await res.json().catch(()=>({})); setMsg(d.message || d.error || 'Uploaded.');
  }
  return <form onSubmit={submit} className="card mx-auto mt-5 max-w-md p-5 text-left">
    <p className="font-semibold">Upload payment screenshot</p>
    <p className="mt-1 text-xs text-walnut-muted">PNG/JPG/WebP, max 5 MB. Stored privately, admin-only. It does not mark payment as paid — we verify manually.</p>
    <input className="mt-3" type="file" name="file" accept="image/png,image/jpeg,image/webp" required aria-label="Payment screenshot" />
    <button className="btn-gold mt-3"><Upload size={15}/> Upload screenshot</button>
    {msg && <p className="mt-2 text-sm">{msg}</p>}
  </form>;
}
