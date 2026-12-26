'use client';
import { MessageCircle, PenTool, Send } from 'lucide-react';
import { useState } from 'react';
import { whatsappLink } from '@/lib/supabase';

export default function CustomOrderPage() {
  const [form, setForm] = useState({ name: '', phone: '', email: '', requestType: 'custom', description: '', engravingText: '', dimensions: '', budget: '', referenceUrl: '' });
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setState('busy');
    try {
      const res = await fetch('/api/custom-requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send your request.');
      setMessage(data.demo
        ? 'Demo mode: your request was validated but not saved anywhere (no Supabase configured). Use the WhatsApp button to send it for real.'
        : 'Request received! We will reply on your phone/WhatsApp with a quote and timeline.');
      setState('done');
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Something went wrong.'); setState('error'); }
  }

  const waText = `Assalam-o-Alaikum Madera Handicrafts, I would like a ${form.requestType === 'engraving' ? 'engraving' : 'custom'} order.\nName: ${form.name}\n${form.description}${form.engravingText ? `\nEngraving text: ${form.engravingText}` : ''}${form.dimensions ? `\nSize: ${form.dimensions}` : ''}${form.budget ? `\nBudget: Rs ${form.budget}` : ''}`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs font-bold uppercase tracking-[0.3em] text-gold-dark"><PenTool size={14} className="mr-1 inline" />Made only for you</p>
      <h1 className="mt-2 text-4xl">Custom &amp; engraving orders</h1>
      <p className="mt-3 text-walnut-muted">A name plate with your family name, a table sized for your corner, a gift engraved with a date that matters — tell us the idea and we will reply with a quote, wood options and a timeline before you commit to anything.</p>
      <form onSubmit={submit} className="card mt-6 grid gap-4 p-6 sm:grid-cols-2">
        <div><label htmlFor="name">Your name *</label><input id="name" required value={form.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div><label htmlFor="phone">Phone / WhatsApp *</label><input id="phone" required placeholder="03xx xxxxxxx" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></div>
        <div><label htmlFor="email">Email (optional)</label><input id="email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></div>
        <div><label htmlFor="type">Request type</label>
          <select id="type" value={form.requestType} onChange={(e) => set('requestType', e.target.value)}>
            <option value="custom">Custom piece</option><option value="engraving">Engraving / personalisation</option><option value="furniture">Custom furniture</option><option value="bulk">Bulk / corporate gifts</option>
          </select>
        </div>
        <div className="sm:col-span-2"><label htmlFor="desc">Describe your piece *</label>
          <textarea id="desc" required rows={4} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="What should it be, which wood or colour tone, where will it live…" /></div>
        <div><label htmlFor="eng">Engraving text (if any)</label><input id="eng" value={form.engravingText} onChange={(e) => set('engravingText', e.target.value)} placeholder="e.g. Ahmed & Fatima — 12.12.2026" /></div>
        <div><label htmlFor="dims">Approximate size</label><input id="dims" value={form.dimensions} onChange={(e) => set('dimensions', e.target.value)} placeholder="e.g. 60 × 40 cm" /></div>
        <div><label htmlFor="budget">Budget (Rs, optional)</label><input id="budget" type="number" min={0} value={form.budget} onChange={(e) => set('budget', e.target.value)} /></div>
        <div><label htmlFor="ref">Reference image link (optional)</label><input id="ref" value={form.referenceUrl} onChange={(e) => set('referenceUrl', e.target.value)} placeholder="Link to a photo you like" /></div>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button disabled={state === 'busy'} className="btn-primary"><Send size={16} /> {state === 'busy' ? 'Sending…' : 'Send request'}</button>
          <a target="_blank" rel="noreferrer" className="btn-outline" href={whatsappLink(waText)}><MessageCircle size={16} /> Send via WhatsApp instead</a>
        </div>
        {message && <p className={`rounded-lg p-3 text-sm sm:col-span-2 ${state === 'error' ? 'bg-red-50 text-red-800' : 'bg-cream text-walnut-soft'}`}>{message}</p>}
      </form>
    </div>
  );
}
