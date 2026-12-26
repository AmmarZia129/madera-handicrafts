import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

// POST /api/track { orderNumber, phone } — both must match. In demo mode the
// client falls back to orders stored in this browser.
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  const orderNumber = String(body.orderNumber || '').trim().toUpperCase();
  const phoneDigits = String(body.phone || '').replace(/\D/g, '');
  const service = getServiceSupabase();
  if (!service) return NextResponse.json({ demo: true });
  const { data, error } = await service.from('orders')
    .select('order_number,status,payment_status,payment_method,total,created_at,city,order_items(product_name,qty,line_total)')
    .eq('order_number', orderNumber).maybeSingle();
  if (error || !data) return NextResponse.json({ error: 'No order found with that number. Please check and try again.' }, { status: 404 });
  // Verify phone matches (compare last 10 digits to tolerate +92 / 0 prefixes).
  const { data: phoneRow } = await service.from('orders').select('phone').eq('order_number', orderNumber).maybeSingle();
  const stored = String(phoneRow?.phone || '').replace(/\D/g, '');
  if (!stored || stored.slice(-10) !== phoneDigits.slice(-10)) {
    return NextResponse.json({ error: 'Order number and phone do not match.' }, { status: 404 });
  }
  return NextResponse.json({ order: data });
}
