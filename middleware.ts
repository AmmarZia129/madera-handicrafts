import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';

// Protects /admin when Supabase is configured: must be signed in AND have
// profiles.role = 'admin'. In demo mode (no env) the admin is openly
// accessible but clearly labelled as demo, with local-only data.
export async function middleware(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) {
    if (process.env.NODE_ENV === 'production') return new NextResponse('Admin unavailable: Supabase is not configured.', { status: 503 });
    return NextResponse.next();
  }

  const res = NextResponse.next();
  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (cookies: { name: string; value: string; options: CookieOptions }[]) =>
        cookies.forEach(({ name, value, options }) => res.cookies.set(name, value, options)),
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    const login = new URL('/account', req.url);
    login.searchParams.set('next', '/admin');
    return NextResponse.redirect(login);
  }
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const db = service ? createClient(url, service) : supabase;
  const { data: profile } = await db.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (profile?.role !== 'admin') return NextResponse.redirect(new URL('/', req.url));
  return res;
}

export const config = { matcher: ['/admin/:path*'] };
