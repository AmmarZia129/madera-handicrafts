'use client';
import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminIsDemo, loadAdminSettings, saveAdminSettings } from '@/lib/admin-data';
import { DEFAULT_SETTINGS, type PaymentMethod, type StoreSettings } from '@/lib/types';

const METHODS: { id: PaymentMethod; label: string; hint: string }[] = [
  { id: 'easypaisa', label: 'Easypaisa instructions', hint: 'Include account title + number customers should pay, and ask for the transaction ID.' },
  { id: 'sadapay', label: 'SadaPay instructions', hint: 'Include account title + number / IBAN.' },
  { id: 'bank_transfer', label: 'Bank transfer instructions', hint: 'Bank name, account title, account number / IBAN.' },
  { id: 'cod', label: 'Cash on Delivery note', hint: 'Shown when COD is selected at checkout.' },
];

export default function AdminSettings() {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { loadAdminSettings().then(setSettings); }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      await saveAdminSettings(settings);
      setMessage(adminIsDemo ? 'Saved in this browser (demo). Checkout in this browser will use these rates/instructions.' : 'Settings saved — checkout now uses them.');
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Could not save settings.'); }
    setBusy(false);
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <h2 className="text-2xl">Store settings{adminIsDemo && <span className="ml-2 align-middle font-sans text-xs font-bold text-gold-dark">DEMO — LOCAL ONLY</span>}</h2>
      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <h3 className="text-xl sm:col-span-2">Shipping</h3>
        <div><label>Flat shipping rate (Rs)</label>
          <input type="number" min={0} value={settings.shippingFlat} onChange={(e) => setSettings({ ...settings, shippingFlat: Number(e.target.value) })} /></div>
        <div><label>Free shipping from (Rs, 0 = never)</label>
          <input type="number" min={0} value={settings.freeShippingThreshold} onChange={(e) => setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })} /></div>
      </section>
      <section className="card space-y-4 p-5">
        <h3 className="text-xl">Payment instructions (shown at checkout)</h3>
        {METHODS.map((m) => (
          <div key={m.id}>
            <label>{m.label}</label>
            <textarea rows={2} value={settings.paymentInstructions[m.id]}
              onChange={(e) => setSettings({ ...settings, paymentInstructions: { ...settings.paymentInstructions, [m.id]: e.target.value } })} />
            <p className="mt-1 text-xs text-walnut-muted">{m.hint}</p>
          </div>
        ))}
      </section>
      {message && <p className="rounded-xl bg-sand p-3 text-sm">{message}</p>}
      <button disabled={busy} className="btn-primary"><Save size={16} /> {busy ? 'Saving…' : 'Save settings'}</button>
    </form>
  );
}
