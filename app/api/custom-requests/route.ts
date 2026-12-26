import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

// POST /api/custom-requests — custom / engraving order requests.
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  const name = String(body.name || '').trim();
  const phone = String(body.phone || '').trim();
  const description = String(body.description || '').trim();
  if (!name || phone.replace(/\D/g, '').length < 10 || description.length < 10) {
    return NextResponse.json({ error: 'Please add your name, a valid phone number and a short description of your piece.' }, { status: 400 });
  }
  const service = getServiceSupabase();
  if (service) {
    const { error } = await service.from('custom_requests').insert({
      name, phone, email: body.email ? String(body.email) : null,
      request_type: String(body.requestType || 'custom'), description: description.slice(0, 2000),
      engraving_text: body.engravingText ? String(body.engravingText).slice(0, 300) : null,
      dimensions: body.dimensions ? String(body.dimensions).slice(0, 200) : null,
      budget: body.budget ? Number(body.budget) || null : null,
      reference_url: body.referenceUrl ? String(body.referenceUrl).slice(0, 500) : null,
      status: 'New',
    });
    if (error) return NextResponse.json({ error: 'Could not send your request. Please try WhatsApp instead.' }, { status: 500 });
    return NextResponse.json({ ok: true, demo: false });
  }
  return NextResponse.json({ ok: true, demo: true });
}
