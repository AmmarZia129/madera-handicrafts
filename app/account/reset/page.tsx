'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getBrowserSupabase, isSupabaseConfigured, SITE_URL } from '@/lib/supabase';
export default function ResetPage(){
 const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [msg,setMsg]=useState('');const [recovery,setRecovery]=useState(false);
 useEffect(()=>{ const sb=getBrowserSupabase(); if(!sb)return;
   if(window.location.hash.includes('type=recovery')||window.location.search.includes('code=')) setRecovery(true);
   sb.auth.onAuthStateChange((e)=>{ if(e==='PASSWORD_RECOVERY') setRecovery(true); });
 },[]);
 if(!isSupabaseConfigured) return <div className="mx-auto max-w-md px-4 py-16 text-center"><h1 className="text-3xl">Password reset needs Supabase</h1><p className="mt-3 text-walnut-muted">Demo mode has no accounts.</p></div>;
 async function request(e:React.FormEvent){e.preventDefault();const sb=getBrowserSupabase()!;
   const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:`${window.location.origin}/account/reset`});
   setMsg(error?error.message:'If an account exists for that email, a reset link is on its way. Check inbox/spam.');}
 async function update(e:React.FormEvent){e.preventDefault();const sb=getBrowserSupabase()!;
   const {error}=await sb.auth.updateUser({password});
   setMsg(error?error.message:'Password updated. You can now sign in.');}
 return <div className="mx-auto max-w-md px-4 py-14"><h1 className="text-center text-4xl">{recovery?'Set a new password':'Forgot password?'}</h1>
 {recovery?<form onSubmit={update} className="card mt-6 space-y-4 p-6"><div><label>New password</label><input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)}/></div>
 <button className="btn-primary w-full">Update password</button>{msg&&<p className="rounded-lg bg-cream p-3 text-sm">{msg}</p>}<Link href="/account" className="block text-center text-sm font-semibold text-gold-dark">Back to sign in</Link></form>
 :<form onSubmit={request} className="card mt-6 space-y-4 p-6"><div><label>Email</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></div>
 <button className="btn-primary w-full">Send reset link</button>{msg&&<p className="rounded-lg bg-cream p-3 text-sm">{msg}</p>}<Link href="/account" className="block text-center text-sm font-semibold text-gold-dark">Back to sign in</Link></form>}
 </div>;
}
