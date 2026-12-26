import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { rateLimit } from '@/lib/rate-limit';
const NOT_FOUND = { error: 'No order found with that number and phone. Please check both and try again.' };
export async function POST(req: Request) {
  if (!(await rateLimit(req, 'track', 20, 600))) return NextResponse.json({ error: 'Too many attempts. Please wait a few minutes.' }, { status: 429 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  const orderNumber = String(body.orderNumber || '').trim().toUpperCase().slice(0, 32);
  const phoneDigits = String(body.phone || '').replace(/\D/g, '').slice(0, 20);
  const service = getServiceSupabase();
  if (!service) return NextResponse.json({ demo: true });
  if (!orderNumber || phoneDigits.length < 7) return NextResponse.json(NOT_FOUND, { status: 404 });
  const { data, error } = await service.from('orders')
    .select('order_number,status,payment_status,payment_method,total,created_at,city,phone,order_items(product_name,qty,line_total)')
    .eq('order_number', orderNumber).maybeSingle();
  const stored = String(data?.phone || '').replace(/\D/g, '');
  // Same error for wrong number or wrong phone — no enumeration oracle.
  if (error || !data || stored.slice(-10) !== phoneDigits.slice(-10)) {
    return NextResponse.json(NOT_FOUND, { status: 404 });
  }
  const { phone: _phone, ...order } = data as Record<string, unknown>;
  return NextResponse.json({ order });
}
