export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 254;
export function httpUrl(v: unknown): string | null {
  if (!v) return null;
  try { const u = new URL(String(v).trim()); return (u.protocol === 'http:' || u.protocol === 'https:') && u.href.length <= 500 ? u.href : null; }
  catch { return null; }
}
export const bounded = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
