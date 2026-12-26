'use client';
import { useEffect, useState } from 'react';
import { adminIsDemo, loadStockNotifications, markNotified, type NotifyRow } from '@/lib/admin-data';
export default function AdminNotify(){
 const [rows,setRows]=useState<NotifyRow[]>([]);
 useEffect(()=>{loadStockNotifications().then(setRows);},[]);
 return <div><h2 className="text-2xl">Notify-me list{adminIsDemo&&<span className="ml-2 text-xs font-bold text-gold-dark">DEMO — needs Supabase</span>}</h2>
 <p className="mt-2 text-sm text-walnut-muted">Customers waiting for sold-out pieces. Contact them when stock returns, then mark notified.</p>
 {rows.length===0?<p className="card mt-5 p-8 text-center text-walnut-muted">Nobody waiting yet.</p>:
 <div className="mt-5 space-y-3">{rows.map(r=><article key={r.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
  <p className="text-sm"><strong>{r.productName}</strong> · {r.email||r.phone} · {new Date(r.createdAt).toLocaleDateString('en-PK')}{r.notifiedAt?' · notified':''}</p>
  {!r.notifiedAt&&<button className="btn-outline !px-4 !py-2 text-xs" onClick={async()=>{await markNotified(r.id);setRows(x=>x.map(y=>y.id===r.id?{...y,notifiedAt:new Date().toISOString()}:y));}}>Mark notified</button>}
 </article>)}</div>}</div>;
}
