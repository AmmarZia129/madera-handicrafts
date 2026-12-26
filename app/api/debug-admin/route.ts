import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!; const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const c = await cookies();
  const sb = createServerClient(url, anon, { cookies: { getAll: () => c.getAll(), setAll: () => {} } });
  const { data: { user }, error: ue } = await sb.auth.getUser();
  const anonQ = user ? await sb.from('profiles').select('role,email').eq('id', user.id).maybeSingle() : null;
  const svc = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const svcQ = user && svc ? await createClient(url, svc).from('profiles').select('role,email').eq('id', user.id).maybeSingle() : null;
  return NextResponse.json({ user: user?.email ?? null, userError: ue?.message ?? null, anonProfile: anonQ?.data ?? null, anonError: anonQ?.error?.message ?? null, svcProfile: svcQ?.data ?? null, svcError: svcQ?.error?.message ?? null, hasService: !!svc, urlHost: new URL(url).host });
}
