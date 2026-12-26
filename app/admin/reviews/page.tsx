'use client';
import { Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminIsDemo, loadAdminReviews, updateReview, type AdminReview } from '@/lib/admin-data';
export default function AdminReviews(){
 const [rows,setRows]=useState<AdminReview[]>([]);const [filter,setFilter]=useState('pending');const [msg,setMsg]=useState('');
 useEffect(()=>{loadAdminReviews().then(setRows);},[]);
 const visible=rows.filter(r=>filter==='all'||r.status===filter);
 async function act(r:AdminReview,status:string){try{await updateReview(r.id,status);setRows(x=>x.map(y=>y.id===r.id?{...y,status}:y));setMsg(`Review ${status}.`);}catch(e){setMsg(e instanceof Error?e.message:'Failed.');}}
 return <div><div className="flex flex-wrap justify-between gap-3"><h2 className="text-2xl">Reviews{adminIsDemo&&<span className="ml-2 text-xs font-bold text-gold-dark">DEMO — needs Supabase</span>}</h2>
 <select aria-label="Filter" className="w-auto" value={filter} onChange={e=>setFilter(e.target.value)}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="all">All</option></select></div>
 <p className="mt-2 text-sm text-walnut-muted">Only customers with a delivered order can submit. Nothing shows publicly until you approve it.</p>
 {msg&&<p className="mt-3 rounded-xl bg-sand p-3 text-sm">{msg}</p>}
 {visible.length===0?<p className="card mt-5 p-8 text-center text-walnut-muted">No {filter} reviews.</p>:
 <div className="mt-5 space-y-4">{visible.map(r=><article key={r.id} className="card p-5">
  <div className="flex gap-0.5 text-gold">{Array.from({length:r.rating}).map((_,i)=><Star key={i} size={15} fill="currentColor"/>)}</div>
  <p className="mt-2 text-sm">“{r.body}”</p><p className="mt-2 text-xs text-walnut-muted">{r.customerName} · {r.productName} · {r.status}</p>
  <div className="mt-3 flex gap-2">{r.status!=='approved'&&<button className="btn-gold !px-4 !py-2 text-xs" onClick={()=>act(r,'approved')}>Approve & publish</button>}
  {r.status!=='rejected'&&<button className="btn-outline !px-4 !py-2 text-xs" onClick={()=>act(r,'rejected')}>Reject</button>}</div></article>)}</div>}
 </div>;
}
