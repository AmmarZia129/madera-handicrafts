import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { rateLimit } from '@/lib/rate-limit';
import { bounded } from '@/lib/validation';
import { validateScreenshot } from '@/lib/phase2';
import { phoneTail, requireAdmin } from '@/lib/server-auth';
// POST multipart: orderNumber, phone, file. Verifies order ownership by
// number+phone (same as tracking), uploads to PRIVATE bucket via service
// role. GET ?orderId= admin-only -> short-lived signed URL.
export async function POST(req: Request) {
  if (!(await rateLimit(req, 'screenshot', 10, 600))) return NextResponse.json({ error: 'Too many uploads. Please wait.' }, { status: 429 });
  const service = getServiceSupabase();
  if (!service) return NextResponse.json({ error: 'Screenshot upload needs the live store database (demo mode: share it on WhatsApp instead).', demo: true }, { status: 400 });
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: 'Invalid upload.' }, { status: 400 });
  const orderNumber = bounded(form.get('orderNumber'), 20).toUpperCase();
  const phone = bounded(form.get('phone'), 32);
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Please choose an image.' }, { status: 400 });
  const err = validateScreenshot(file.type, file.size);
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const { data: order } = await service.from('orders').select('id,phone,payment_status').eq('order_number', orderNumber).maybeSingle();
  if (!order || phoneTail(order.phone) !== phoneTail(phone)) return NextResponse.json({ error: 'Order not found. Check the order number and phone.' }, { status: 404 });
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${order.id}/${Date.now()}.${ext}`;
  const { error: upErr } = await service.storage.from('payment-screenshots').upload(path, file, { contentType: file.type });
  if (upErr) return NextResponse.json({ error: 'Upload failed. Please try again or share on WhatsApp.' }, { status: 500 });
  await service.from('payments').update({ screenshot_path: path, screenshot_mime: file.type, screenshot_size: file.size,
    screenshot_uploaded_at: new Date().toISOString(), status: order.payment_status === 'Paid' ? 'Paid' : 'Under review' }).eq('order_id', order.id);
  if (order.payment_status !== 'Paid') await service.from('orders').update({ payment_status: 'Under review' }).eq('id', order.id);
  return NextResponse.json({ ok: true, message: 'Screenshot received for manual verification. This does not mark the order paid by itself.' });
}
export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Admin only.' }, { status: 403 });
  const orderId = new URL(req.url).searchParams.get('orderId') || '';
  const { data: pay } = await admin.service.from('payments').select('screenshot_path').eq('order_id', orderId).maybeSingle();
  if (!pay?.screenshot_path) return NextResponse.json({ error: 'No screenshot for this order.' }, { status: 404 });
  const { data, error } = await admin.service.storage.from('payment-screenshots').createSignedUrl(pay.screenshot_path, 300);
  if (error || !data) return NextResponse.json({ error: 'Could not create view link.' }, { status: 500 });
  return NextResponse.json({ url: data.signedUrl, expiresInSeconds: 300 });
}
