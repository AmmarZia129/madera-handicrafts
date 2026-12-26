import { getServiceSupabase } from './supabase';
// Server-only email via Resend REST API. Graceful labelled no-op if absent:
// returns status 'skipped', never claims sent. Env: RESEND_API_KEY,
// EMAIL_FROM, ADMIN_NOTIFICATION_EMAIL.
export interface EmailResult { status: 'sent'|'skipped'|'failed'; detail: string }
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export async function sendEmail(kind: string, to: string | null | undefined, subject: string, html: string, orderId?: string): Promise<EmailResult> {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  let result: EmailResult;
  if (!to) result = { status: 'skipped', detail: 'No recipient email.' };
  else if (!key || !from) result = { status: 'skipped', detail: 'Email provider not configured (RESEND_API_KEY / EMAIL_FROM missing). No email sent.' };
  else {
    try {
      const res = await fetch('https://api.resend.com/emails', { method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [to], subject, html }) });
      result = res.ok ? { status: 'sent', detail: 'Accepted by Resend.' }
        : { status: 'failed', detail: `Resend returned ${res.status}.` };
    } catch { result = { status: 'failed', detail: 'Email provider request failed.' }; }
  }
  try { await getServiceSupabase()?.from('email_log').insert({ kind, recipient: to || '', subject, status: result.status, detail: result.detail, order_id: orderId || null }); } catch {}
  return result;
}
export async function notifyNewOrder(order: {id:string;orderNumber:string;customerName:string;phone:string;email?:string;total:number;paymentMethod:string;paymentStatus:string}) {
  const admin = process.env.ADMIN_NOTIFICATION_EMAIL;
  const lines = `<p>Order <strong>${esc(order.orderNumber)}</strong> — Rs ${esc(order.total.toLocaleString())}</p><p>${esc(order.customerName)} · ${esc(order.phone)}</p><p>Payment: ${esc(order.paymentMethod)} (${esc(order.paymentStatus)})</p>`;
  const a = await sendEmail('new_order_admin', admin, `New order ${order.orderNumber} — Madera Handicrafts`, `<h2>New order received</h2>${lines}`, order.id);
  const c = order.email ? await sendEmail('new_order_customer', order.email, `Your Madera Handicrafts order ${order.orderNumber}`,
    `<h2>Shukriya! Order placed</h2>${lines}<p>Track it with your order number and phone on our website. Payment is verified manually — a transaction reference alone does not mark it paid.</p>`, order.id)
    : { status: 'skipped' as const, detail: 'Customer gave no email.' };
  return { admin: a, customer: c };
}
export async function notifyStatusChange(order: {id:string;order_number:string;customer_name:string;email?:string|null;status:string;payment_status:string}) {
  if (!order.email) return { status: 'skipped' as const, detail: 'Customer gave no email.' };
  return sendEmail('status_change', order.email, `Order ${order.order_number} update — Madera Handicrafts`,
    `<h2>Order update</h2><p>Assalam-o-Alaikum ${esc(order.customer_name)}, your order <strong>${esc(order.order_number)}</strong> is now: <strong>${esc(order.status)}</strong>.</p><p>Payment status: ${esc(order.payment_status)}.</p>`, order.id);
}
