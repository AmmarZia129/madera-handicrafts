import type { Metadata } from 'next';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import DemoBanner from '@/components/DemoBanner';
import { MarketProvider } from '@/components/MarketProvider';
import { isSupabaseConfigured, SITE_URL } from '@/lib/supabase';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Madera Handicrafts — Where Wood Becomes Art', template: '%s | Madera Handicrafts' },
  description: 'Handmade wooden decor, kitchen pieces, furniture and engraved gifts from Pakistan. One-of-a-kind and made-to-order pieces in sheesham, walnut and mango wood. Easypaisa, SadaPay, bank transfer and COD.',
  keywords: ['handmade wooden products Pakistan', 'sheesham wood decor', 'wooden gifts', 'engraved wood', 'Madera Handicrafts'],
  openGraph: {
    title: 'Madera Handicrafts — Where Wood Becomes Art',
    description: 'Handmade wooden pieces from Pakistan — one of a kind, made to order, made to keep.',
    type: 'website', siteName: 'Madera Handicrafts',
    images: [{ url: '/logo-full.jpg', alt: 'Madera Handicrafts' }],
  },
  twitter: { card: 'summary_large_image', title: 'Madera Handicrafts — Where Wood Becomes Art', images: ['/logo-full.jpg'] },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MarketProvider>
        {!isSupabaseConfigured && <DemoBanner />}
        <Header />
        <main className="min-h-[60vh]">{children}</main>
        <Footer />
        </MarketProvider>
      </body>
    </html>
  );
}
