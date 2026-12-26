import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { rateLimit } from '@/lib/rate-limit';
import { bounded, isEmail } from '@/lib/validation';
export async function POST(req: Request) {
  if (!(await rateLimit(req, 'notify', 10, 600))) return NextResponse.json({ error: 'Too many requests. Please wait.' }, { status: 429 });
  const service = getServiceSupabase();
  if (!service) return NextResponse.json({ error: 'Notify-me needs the live store database (demo mode).', demo: true }, { status: 400 });
  const body = await req.json().catch(() => ({}));
  const productId = bounded(body.productId, 60), email = bounded(body.email, 254), phone = bounded(body.phone, 32);
  if (!productId || (!email && phone.replace(/\D/g,'').length < 10)) return NextResponse.json({ error: 'Please add an email or a valid phone number.' }, { status: 400 });
  if (email && !isEmail(email)) return NextResponse.json({ error: 'Please enter a valid email.' }, { status: 400 });
  const { data: product } = await service.from('products').select('id').eq('id', productId).maybeSingle();
  if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
  const { error } = await service.from('stock_notifications').insert({ product_id: productId, email: email || null, phone: phone || null });
  if (error && error.code !== '23505') return NextResponse.json({ error: 'Could not save. Please try again.' }, { status: 500 });
  return NextResponse.json({ ok: true, message: 'Saved — we will contact you when this piece is available again.' });
}
