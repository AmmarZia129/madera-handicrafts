import { createHash } from 'crypto';
import { getServiceSupabase } from './supabase';
// Serverless-compatible: Postgres-backed fixed window via RPC when Supabase
// is configured (shared across instances); in-memory fallback for demo only.
// IPs are hashed, never stored raw.
const mem = new Map<string, { count: number; reset: number }>();
export function clientKey(req: Request, scope: string): string {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';
  return scope + ':' + createHash('sha256').update(ip).digest('hex').slice(0, 32);
}
export async function rateLimit(req: Request, scope: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = clientKey(req, scope);
  const service = getServiceSupabase();
  if (service) {
    const { data, error } = await service.rpc('check_rate_limit', { p_key: key, p_limit: limit, p_window_seconds: windowSeconds });
    if (!error) return data === true;
    // fail closed on DB error for abuse-prone endpoints is too harsh; fall through to memory
  }
  const now = Date.now();
  const cur = mem.get(key);
  if (!cur || cur.reset < now) { mem.set(key, { count: 1, reset: now + windowSeconds * 1000 }); return true; }
  cur.count += 1;
  return cur.count <= limit;
}
