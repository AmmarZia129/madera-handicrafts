import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { rateLimit } from '@/lib/rate-limit';
import { bounded } from '@/lib/validation';
import { reviewEligible, validRating } from '@/lib/phase2';
import { phoneTail, sessionUser } from '@/lib/server-auth';
// POST: review only for a product in a DELIVERED order (verified by
// order number + phone). Status pending until admin approval.
export async function POST(req: Request) {
  if (!(await rateLimit(req, 'reviews', 10, 600))) return NextResponse.json({ error: 'Too many reviews. Please wait.' }, { status: 429 });
  const service = getServiceSupabase();
  if (!service) return NextResponse.json({ error: 'Reviews need the live store database (demo mode).', demo: true }, { status: 400 });
  const body = await req.json().catch(() => ({}));
  const orderNumber = bounded(body.orderNumber, 20).toUpperCase(), phone = bounded(body.phone, 32);
  const productId = bounded(body.productId, 60), name = bounded(body.customerName, 80);
  const text = bounded(body.body, 2000), title = bounded(body.title, 120);
  if (!name || text.length < 5 || !validRating(body.rating)) return NextResponse.json({ error: 'Please add your name, a 1–5 star rating and a short review.' }, { status: 400 });
  const { data: order } = await service.from('orders').select('id,phone,status,order_items(product_id)').eq('order_number', orderNumber).maybeSingle();
  const itemIds = ((order?.order_items as {product_id:string}[]) || []).map(i => i.product_id);
  if (!order || phoneTail(order.phone) !== phoneTail(phone) || !reviewEligible(order.status, itemIds, productId))
    return NextResponse.json({ error: 'Reviews are only for products from a delivered order. Check the order number and phone.' }, { status: 403 });
  const user = await sessionUser();
  const { error } = await service.from('reviews').insert({ product_id: productId, order_id: order.id, user_id: user?.id || null,
    customer_name: name, rating: Number(body.rating), title: title || null, body: text, status: 'pending' });
  if (error) return NextResponse.json({ error: error.code === '23505' ? 'You already reviewed this product for this order.' : 'Could not save review.' }, { status: 400 });
  return NextResponse.json({ ok: true, message: 'Shukriya! Your review will appear after admin approval.' });
}
