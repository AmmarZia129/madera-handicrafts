import type { Metadata } from 'next';
import Link from 'next/link';
import DemoBanner from '@/components/DemoBanner';
import { isSupabaseConfigured } from '@/lib/supabase';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

const NAV = [
  { href: '/admin', label: 'Dashboard' }, { href: '/admin/products', label: 'Products' },
  { href: '/admin/orders', label: 'Order book' }, { href: '/admin/campaigns', label: 'Campaigns (TikTok/UTM)' },
  { href: '/admin/markets', label: 'Markets' }, { href: '/admin/analytics', label: 'Analytics' },
  { href: '/admin/custom-requests', label: 'Custom requests' }, { href: '/admin/reviews', label: 'Reviews' },
  { href: '/admin/wishlist', label: 'Notify-me' }, { href: '/admin/settings', label: 'Settings' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {!isSupabaseConfigured && <div className="mb-5 overflow-hidden rounded-xl"><DemoBanner admin /></div>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Madera Admin{!isSupabaseConfigured && <span className="ml-2 align-middle font-sans text-sm font-bold text-gold-dark">DEMO</span>}</h1>
        <Link href="/" className="text-sm font-semibold text-gold-dark">← View store</Link>
      </div>
      <nav className="mt-4 flex flex-wrap gap-2">
        {NAV.map((n) => <Link key={n.href} href={n.href} className="rounded-full border border-gold/40 px-4 py-2 text-sm font-semibold hover:bg-cream/70">{n.label}</Link>)}
      </nav>
      <div className="mt-6">{children}</div>
    </div>
  );
}
