import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { getServiceSupabase } from './supabase';
export async function sessionUser() {
  try {
    const jar = cookies();
    const c = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { getAll: () => jar.getAll(), setAll: () => {} } });
    const { data } = await c.auth.getUser(); return data.user;
  } catch { return null; }
}
export async function requireAdmin() {
  const user = await sessionUser(); const service = getServiceSupabase();
  if (!user || !service) return null;
  const { data } = await service.from('profiles').select('role').eq('id', user.id).maybeSingle();
  return data?.role === 'admin' ? { user, service } : null;
}
export const phoneTail = (p: string) => p.replace(/\D/g,'').slice(-10);
