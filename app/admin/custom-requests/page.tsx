'use client';
import { MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminIsDemo, loadCustomRequests, updateCustomRequest, type CustomRequest } from '@/lib/admin-data';
const STATUSES=['New','Quoted','Confirmed','In production','Done','Declined'];
export default function AdminCustomRequests(){
 const [rows,setRows]=useState<CustomRequest[]>([]);const [filter,setFilter]=useState('all');const [msg,setMsg]=useState('');
 useEffect(()=>{loadCustomRequests().then(setRows);},[]);
 const visible=rows.filter(r=>filter==='all'||r.status===filter);
 return <div><div className="flex flex-wrap justify-between gap-3"><h2 className="text-2xl">Custom requests{adminIsDemo&&<span className="ml-2 text-xs font-bold text-gold-dark">DEMO — needs Supabase</span>}</h2>
 <select aria-label="Filter" className="w-auto" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All</option>{STATUSES.map(s=><option key={s}>{s}</option>)}</select></div>
 {msg&&<p className="mt-3 rounded-xl bg-sand p-3 text-sm">{msg}</p>}
 {visible.length===0?<p className="card mt-5 p-8 text-center text-walnut-muted">No custom requests{filter!=='all'?' with that status':''} yet.</p>:
 <div className="mt-5 space-y-4">{visible.map(r=><article key={r.id} className="card p-5">
  <div className="flex flex-wrap justify-between gap-2"><h3 className="text-xl">{r.name} <span className="text-sm text-walnut-muted">· {r.requestType} · {new Date(r.createdAt).toLocaleString('en-PK')}</span></h3>
  <span className="rounded-full bg-cream px-3 py-1 text-xs font-bold">{r.status}</span></div>
  <p className="mt-1 text-sm text-walnut-muted">{r.phone}{r.email?` · ${r.email}`:''}{r.budget?` · Budget Rs ${r.budget.toLocaleString()}`:''}{r.dimensions?` · ${r.dimensions}`:''}</p>
  <p className="mt-2 text-sm">{r.description}</p>
  {r.engravingText&&<p className="mt-1 text-sm">Engraving: <strong>{r.engravingText}</strong></p>}
  {r.referenceUrl&&<p className="mt-1 text-sm"><a className="font-semibold text-gold-dark" href={r.referenceUrl} target="_blank" rel="noreferrer">Reference link</a></p>}
  <div className="mt-4 flex flex-wrap gap-3">
   <a className="btn-gold !px-4 !py-2 text-xs" target="_blank" rel="noreferrer" href={`https://wa.me/${r.phone.replace(/\D/g,'').replace(/^0/,'92')}?text=${encodeURIComponent(`Assalam-o-Alaikum ${r.name}, Madera Handicrafts here about your custom request: ${r.description.slice(0,120)}`)}`}><MessageCircle size={14}/> Reply on WhatsApp</a>
   <select aria-label="Status" className="w-auto !py-1.5 text-xs" value={r.status} onChange={async e=>{try{await updateCustomRequest(r.id,e.target.value);setRows(x=>x.map(y=>y.id===r.id?{...y,status:e.target.value}:y));setMsg('Updated.');}catch(err){setMsg(err instanceof Error?err.message:'Failed.');}}}>
   {STATUSES.map(s=><option key={s}>{s}</option>)}</select></div></article>)}</div>}
 </div>;
}
