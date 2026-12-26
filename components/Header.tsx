'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart, Menu, PackageSearch, ShoppingBag, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { captureUtm, useCart } from '@/lib/local-store';
import MarketSelector from './MarketSelector';

const NAV = [
  { href: '/', label: 'Home' }, { href: '/shop', label: 'Shop' },
  { href: '/custom-order', label: 'Custom Order' }, { href: '/track', label: 'Track Order' },
];

export default function Header() {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => { captureUtm(); }, []);
  return (
    <header className="sticky top-0 z-40 border-b border-gold/25 bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/logo-mark.png" alt="Madera Handicrafts logo" width={44} height={44} className="h-11 w-11 object-contain" priority />
          <span className="leading-tight">
            <span className="block font-display text-xl font-bold tracking-wide">Madera</span>
            <span className="block text-[11px] uppercase tracking-[0.22em] text-gold-dark">Handicrafts</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={pathname === n.href ? 'text-gold-dark' : 'hover:text-gold-dark'}>{n.label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <span className="hidden lg:block"><MarketSelector /></span>
          <Link href="/wishlist" aria-label="Wishlist" className="rounded-full p-2 hover:bg-sand"><Heart size={20} /></Link>
          <Link href="/account" aria-label="Account" className="rounded-full p-2 hover:bg-sand"><User size={20} /></Link>
          <Link href="/track" aria-label="Track order" className="hidden rounded-full p-2 hover:bg-sand sm:block"><PackageSearch size={20} /></Link>
          <Link href="/cart" aria-label="Cart" className="relative rounded-full p-2 hover:bg-sand">
            <ShoppingBag size={20} />
            {count > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-gold text-[11px] font-bold text-white">{count}</span>}
          </Link>
          <button aria-label="Menu" className="rounded-full p-2 hover:bg-sand md:hidden" onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-gold/20 px-4 py-3 md:hidden">
          {NAV.map((n) => <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="block py-2 text-sm font-medium">{n.label}</Link>)}
          <div className="py-2"><MarketSelector /></div>
        </nav>
      )}
    </header>
  );
}
