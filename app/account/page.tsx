'use client';
import Link from 'next/link';
import { LogOut, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getBrowserSupabase, isSupabaseConfigured } from '@/lib/supabase';

export default function AccountPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sb = getBrowserSupabase();
    if (!sb) return;
    sb.auth.getUser().then(({ data }) => setUserEmail(data.user?.email || null));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const sb = getBrowserSupabase();
    if (!sb) return;
    setBusy(true); setMessage('');
    const { data, error } = mode === 'signin'
      ? await sb.auth.signInWithPassword({ email, password })
      : await sb.auth.signUp({ email, password });
    setBusy(false);
    if (error) setMessage(error.message);
    else if (data.user && !data.session) setMessage('Account created — please check your email to confirm, then sign in.');
    else { setUserEmail(data.user?.email || email); setMessage(mode === 'signup' ? 'Welcome to Madera Handicrafts!' : 'Signed in.'); }
  }

  if (!isSupabaseConfigured) return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <User size={40} className="mx-auto text-gold-dark" />
      <h1 className="mt-3 text-3xl">Accounts need Supabase</h1>
      <p className="mt-3 text-walnut-muted">Demo mode is guest-only: you can browse, add to cart and place demo orders without an account. Connect Supabase (see README) to enable customer accounts — checkout stays guest-friendly either way.</p>
      <Link href="/shop" className="btn-primary mt-6">Continue shopping</Link>
    </div>
  );

  if (userEmail) return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <User size={40} className="mx-auto text-gold-dark" />
      <h1 className="mt-3 text-3xl">Assalam-o-Alaikum</h1>
      <p className="mt-2 text-walnut-muted">Signed in as <strong>{userEmail}</strong>. Orders placed while signed in are linked to your account; track any order with its number and phone.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/track" className="btn-primary">Track an order</Link>
        <button className="btn-outline" onClick={async () => { await getBrowserSupabase()?.auth.signOut(); setUserEmail(null); }}><LogOut size={16} /> Sign out</button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-center text-4xl">{mode === 'signin' ? 'Welcome back' : 'Create your account'}</h1>
      <p className="mt-2 text-center text-sm text-walnut-muted">Accounts are optional — guest checkout always works.</p>
      <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
        <div><label htmlFor="email">Email</label><input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label htmlFor="password">Password</label><input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {message && <p className="rounded-lg bg-cream p-3 text-sm">{message}</p>}
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}</button>
        <Link href="/account/reset" className="block w-full text-center text-sm font-semibold text-gold-dark">Forgot password?</Link>
        <button type="button" className="w-full text-center text-sm font-semibold text-gold-dark" onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
          {mode === 'signin' ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </button>
      </form>
    </div>
  );
}
