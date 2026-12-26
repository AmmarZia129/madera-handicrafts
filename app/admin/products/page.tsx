'use client';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminIsDemo, deleteAdminProduct, loadAdminProducts, saveAdminProduct, uploadProductImage } from '@/lib/admin-data';
import { formatPKR } from '@/lib/pricing';
import { SAMPLE_CATEGORIES } from '@/lib/sample-data';
import type { Product } from '@/lib/types';

const BLANK: Product = {
  id: '', slug: '', name: '', description: '', price: 0, compareAtPrice: null,
  categorySlug: SAMPLE_CATEGORIES[0].slug, categoryName: SAMPLE_CATEGORIES[0].name,
  images: [], stock: 0, availability: 'in_stock', dimensions: '', woodType: '', finish: '',
  productionTime: '', care: '', featured: false, published: true,
};
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [imagesText, setImagesText] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { loadAdminProducts().then(setProducts); }, []);
  const lowStock = products.filter((p) => p.availability !== 'made_to_order' && p.stock <= 3);

  function startEdit(p: Product | null) {
    const next = p ? { ...p } : { ...BLANK, id: `new-${Date.now()}` };
    setEditing(next); setImagesText(next.images.join('\n')); setMessage('');
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!editing) return;
    setBusy(true); setMessage('');
    const product: Product = {
      ...editing,
      slug: editing.slug || slugify(editing.name),
      categoryName: SAMPLE_CATEGORIES.find((c) => c.slug === editing.categorySlug)?.name || editing.categoryName,
      images: imagesText.split('\n').map((s) => s.trim()).filter(Boolean),
      isSample: false,
    };
    try {
      setProducts(await saveAdminProduct(product, products));
      setEditing(null);
      setMessage(adminIsDemo ? 'Saved to this browser (demo). Note: the public shop still shows the built-in sample catalogue until Supabase is connected.' : 'Product saved.');
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Could not save.'); }
    setBusy(false);
  }

  async function remove(p: Product) {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try { setProducts(await deleteAdminProduct(p.id, products)); } catch (err) { setMessage(err instanceof Error ? err.message : 'Could not delete.'); }
  }

  async function onUpload(file: File | undefined) {
    if (!file) return;
    try { const url = await uploadProductImage(file); setImagesText((t) => (t ? `${t}\n${url}` : url)); }
    catch (err) { setMessage(err instanceof Error ? err.message : 'Upload failed.'); }
  }

  const f = editing;
  const set = (patch: Partial<Product>) => editing && setEditing({ ...editing, ...patch });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">Products &amp; inventory{adminIsDemo && <span className="ml-2 align-middle font-sans text-xs font-bold text-gold-dark">SAMPLES — replace with real products</span>}</h2>
        <button className="btn-gold" onClick={() => startEdit(null)}><Plus size={16} /> Add product</button>
      </div>
      {lowStock.length > 0 && <p className="mt-3 rounded-xl bg-cream p-3 text-sm">Low stock: {lowStock.map((p) => `${p.name} (${p.stock})`).join(' · ')}</p>}
      {message && <p className="mt-3 rounded-xl bg-sand p-3 text-sm">{message}</p>}

      {f && (
        <form onSubmit={save} className="card mt-5 grid gap-4 p-5 sm:grid-cols-2">
          <h3 className="text-xl sm:col-span-2">{f.id.startsWith('new-') ? 'New product' : `Edit: ${f.name}`}</h3>
          <div><label>Name *</label><input required value={f.name} onChange={(e) => set({ name: e.target.value, slug: f.slug || slugify(e.target.value) })} /></div>
          <div><label>Slug (URL)</label><input value={f.slug} onChange={(e) => set({ slug: slugify(e.target.value) })} /></div>
          <div><label>Price (Rs) *</label><input type="number" min={0} required value={f.price} onChange={(e) => set({ price: Number(e.target.value) })} /></div>
          <div><label>Compare-at price (Rs, optional)</label><input type="number" min={0} value={f.compareAtPrice || ''} onChange={(e) => set({ compareAtPrice: e.target.value ? Number(e.target.value) : null })} /></div>
          <div><label>Category</label>
            <select value={f.categorySlug} onChange={(e) => set({ categorySlug: e.target.value })}>
              {SAMPLE_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </div>
          <div><label>Availability</label>
            <select value={f.availability} onChange={(e) => set({ availability: e.target.value as Product['availability'] })}>
              <option value="in_stock">In stock</option><option value="one_of_a_kind">One of a kind</option><option value="made_to_order">Made to order</option>
            </select>
          </div>
          <div><label>Stock quantity</label><input type="number" min={0} value={f.stock} onChange={(e) => set({ stock: Number(e.target.value) })} /></div>
          <div><label>Dimensions</label><input value={f.dimensions} onChange={(e) => set({ dimensions: e.target.value })} placeholder="40 × 25 × 2 cm" /></div>
          <div><label>Wood type</label><input value={f.woodType} onChange={(e) => set({ woodType: e.target.value })} placeholder="Sheesham / Walnut / Mango" /></div>
          <div><label>Finish</label><input value={f.finish} onChange={(e) => set({ finish: e.target.value })} placeholder="Natural oil / Matte lacquer" /></div>
          <div><label>Production time</label><input value={f.productionTime} onChange={(e) => set({ productionTime: e.target.value })} placeholder="Made to order in 7–10 days" /></div>
          <div><label>Care instructions</label><input value={f.care} onChange={(e) => set({ care: e.target.value })} /></div>
          <div className="sm:col-span-2"><label>Description</label><textarea rows={3} value={f.description} onChange={(e) => set({ description: e.target.value })} /></div>
          <div className="sm:col-span-2">
            <label>Image URLs (one per line)</label>
            <textarea rows={3} value={imagesText} onChange={(e) => setImagesText(e.target.value)} placeholder="/products/my-piece-1.jpg or https://…" />
            <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-full border border-gold/50 px-4 py-2 text-xs font-semibold normal-case tracking-normal">
              <Upload size={14} /> Upload image{adminIsDemo ? ' (needs Supabase)' : ' to storage'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => onUpload(e.target.files?.[0])} />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm normal-case tracking-normal"><input type="checkbox" className="w-auto" checked={f.featured} onChange={(e) => set({ featured: e.target.checked })} /> Featured on home page</label>
          <label className="flex items-center gap-2 text-sm normal-case tracking-normal"><input type="checkbox" className="w-auto" checked={f.published} onChange={(e) => set({ published: e.target.checked })} /> Published (visible in shop)</label>
          <div className="flex gap-3 sm:col-span-2">
            <button disabled={busy} className="btn-primary">{busy ? 'Saving…' : 'Save product'}</button>
            <button type="button" className="btn-outline" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="card mt-5 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead><tr className="border-b border-gold/30 text-walnut-muted"><th className="p-3">Product</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3">Type</th><th className="p-3">Published</th><th className="p-3">Actions</th></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b border-gold/15">
                <td className="p-3"><span className="font-semibold">{p.name}</span>{p.isSample && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-white">SAMPLE</span>}<span className="block text-xs text-walnut-muted">{p.categoryName} · /product/{p.slug}</span></td>
                <td className="p-3">{formatPKR(p.price)}</td>
                <td className={`p-3 font-semibold ${p.availability !== 'made_to_order' && p.stock <= 3 ? 'text-red-700' : ''}`}>{p.availability === 'made_to_order' ? '—' : p.stock}</td>
                <td className="p-3">{p.availability.replace(/_/g, ' ')}</td>
                <td className="p-3">{p.published ? 'Yes' : 'Hidden'}</td>
                <td className="p-3"><div className="flex gap-2">
                  <button aria-label={`Edit ${p.name}`} className="rounded-full p-2 hover:bg-sand" onClick={() => startEdit(p)}><Pencil size={15} /></button>
                  <button aria-label={`Delete ${p.name}`} className="rounded-full p-2 hover:bg-red-50 hover:text-red-700" onClick={() => remove(p)}><Trash2 size={15} /></button>
                </div></td>
              </tr>
            ))}
            {products.length === 0 && <tr><td className="p-4 text-walnut-muted" colSpan={6}>No products yet — add your first real piece.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
