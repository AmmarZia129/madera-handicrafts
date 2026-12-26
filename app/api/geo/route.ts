import { NextResponse } from 'next/server';

// Approximate country from trusted hosting geo headers only (Vercel /
// Cloudflare). No GPS, no raw IP read or stored. Missing/VPN/wrong values
// are handled client-side: manual selection always wins, default is PK.
export function GET(req: Request) {
  const country = req.headers.get('x-vercel-ip-country') || req.headers.get('cf-ipcountry') || null;
  return NextResponse.json(
    { country: country && /^[A-Za-z]{2}$/.test(country) && country !== 'XX' ? country.toUpperCase() : null },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
