import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server-auth';
import { notifyStatusChange } from '@/lib/email';
// Admin-only order status/payment update + customer email alert (labelled
// skipped if email provider not configured; never fake-sent).
export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Admin only.' }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const { orderId, status, paymentStatus } = body;
  if (!orderId || (!status && !paymentStatus)) return NextResponse.json({ error: 'Nothing to update.' }, { status: 400 });
  const { service } = admin;
  if (status === 'Cancelled') {
    const { error } = await service.rpc('cancel_order_restore_stock', { p_order_id: orderId });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else if (status || paymentStatus) {
    const row: Record<string,string> = {};
    if (status) row.status = status; if (paymentStatus) row.payment_status = paymentStatus;
    const { error } = await service.from('orders').update(row).eq('id', orderId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (paymentStatus) await service.from('payments').update({ status: paymentStatus }).eq('order_id', orderId);
  const { data: order } = await service.from('orders').select('id,order_number,customer_name,email,status,payment_status').eq('id', orderId).maybeSingle();
  const email = order ? await notifyStatusChange(order) : { status: 'skipped', detail: 'Order not found after update.' };
  return NextResponse.json({ ok: true, email });
}
