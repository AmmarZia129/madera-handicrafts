import { NextResponse } from 'next/server';
import { loadMarketConfig } from '@/lib/market-config-server';

// Public market configuration (markets, rates, shipping, payment eligibility).
// Receiving details for inactive methods are stripped; active manual-payment
// instructions are meant to be shown at checkout.
export async function GET() {
  const { config, source } = await loadMarketConfig();
  const safe = {
    ...config,
    paymentMethods: config.paymentMethods.map((m) => (m.active ? m : { ...m, receivingDetails: '', instructions: '' })),
  };
  return NextResponse.json({ config: safe, source }, { headers: { 'Cache-Control': 'public, max-age=60' } });
}
