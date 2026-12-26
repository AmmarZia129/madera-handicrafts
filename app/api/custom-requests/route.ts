import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { rateLimit } from '@/lib/rate-limit';
import { bounded, httpUrl, isEmail } from '@/lib/validation';

// POST /api/custom-requests — custom / engraving order requests.
export async function POST(req: Request) {
  if (!(await rateLimit(req, 'custom', 5, 600))) return NextResponse.json({ error: 'Too many requests. Please wait a few minutes.' }, { status: 429 });
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  const name = bounded(body.name, 120);
  const phone = bounded(body.phone, 32);
  const description = bounded(body.description, 2000);
  if (!name || phone.replace(/\D/g, '').length < 10 || description.length < 10) {
    return NextResponse.json({ error: 'Please add your name, a valid phone number and a short description of your piece.' }, { status: 400 });
  }
  if (body.email && !isEmail(bounded(body.email,254))) return NextResponse.json({ error: 'Please enter a valid email.' }, { status: 400 });
  const referenceUrl = body.referenceUrl ? httpUrl(body.referenceUrl) : null;
  if (body.referenceUrl && !referenceUrl) return NextResponse.json({ error: 'Reference link must be a valid http/https URL.' }, { status: 400 });
  const budget = body.budget ? Number(body.budget) : null;
  if (budget !== null && (!Number.isFinite(budget) || budget < 0 || budget > 100000000)) return NextResponse.json({ error: 'Please enter a valid budget.' }, { status: 400 });
  const service = getServiceSupabase();
  if (service) {
    const { error } = await service.from('custom_requests').insert({
      name, phone, email: body.email ? bounded(body.email,254) : null,
      request_type: ['custom','engraving','wholesale'].includes(String(body.requestType)) ? String(body.requestType) : 'custom', description: description.slice(0, 2000),
      engraving_text: body.engravingText ? String(body.engravingText).slice(0, 300) : null,
      dimensions: body.dimensions ? String(body.dimensions).slice(0, 200) : null,
      budget,
      reference_url: referenceUrl,
      status: 'New',
    });
    if (error) return NextResponse.json({ error: 'Could not send your request. Please try WhatsApp instead.' }, { status: 500 });
    return NextResponse.json({ ok: true, demo: false });
  }
  return NextResponse.json({ ok: true, demo: true });
}
