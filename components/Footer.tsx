'use client';
import Image from 'next/image';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { whatsappLink } from '@/lib/supabase';
import MarketSelector from './MarketSelector';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-gold/25 bg-sand/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <Image src="/logo-mark.png" alt="Madera Handicrafts" width={56} height={56} className="h-14 w-14 object-contain" />
          <p className="mt-2 font-display text-lg">Where Wood Becomes Art</p>
          <p className="mt-1 text-sm text-walnut-muted">Handmade wooden pieces from Pakistan — small batches, honest materials, grain no two pieces share.</p>
        </div>
        <div className="text-sm">
          <p className="mb-2 font-semibold uppercase tracking-wide text-walnut-muted">Explore</p>
          <Link className="block py-1 hover:text-gold-dark" href="/shop">Shop all</Link>
          <Link className="block py-1 hover:text-gold-dark" href="/custom-order">Custom &amp; engraving orders</Link>
          <Link className="block py-1 hover:text-gold-dark" href="/track">Track your order</Link>
          <Link className="block py-1 hover:text-gold-dark" href="/account">Your account</Link>
          <Link className="block py-1 text-xs opacity-70 hover:text-gold-dark" href="/admin">Admin</Link>
        </div>
        <div className="text-sm">
          <p className="mb-2 font-semibold uppercase tracking-wide text-walnut-muted">Talk to us</p>
          <a href={whatsappLink('Assalam-o-Alaikum Madera Handicrafts, I have a question about a product.')} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 font-semibold text-white">
            <MessageCircle size={16} /> WhatsApp inquiry
          </a>
          <p className="mt-3 text-walnut-muted">Payments: Easypaisa · SadaPay · Bank transfer · COD in Pakistan; international markets with local currency pricing and shipping estimates.</p>
        </div>
      </div>
      <div className="flex justify-center border-t border-gold/20 py-4"><MarketSelector /></div>
      <p className="py-2 text-center text-xs text-walnut-muted">© {new Date().getFullYear()} Madera Handicrafts — Where Wood Becomes Art</p>
    </footer>
  );
}
