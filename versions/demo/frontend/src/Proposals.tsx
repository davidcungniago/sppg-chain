import React from 'react';
import {useQuery} from '@tanstack/react-query';
import {api,User} from './api';
import {identifier,request,transact} from './wallet';
export function Proposals({user,act,busy,progress}:{user:User;act:(f:()=>Promise<unknown>)=>Promise<void>;busy:boolean;progress:(s:string)=>void}){
 const q=useQuery({queryKey:['proposals',user.id],queryFn:()=>api('/proposals'),refetchInterval:10000});
 if(q.isPending)return <p>Memuat proposal dari blockchain demonstrasi…</p>;
 if(q.isError)return <div role="alert">Proposal tidak dapat dimuat. Tidak ada data pengganti.</div>;
 const rows=q.data.proposals;
 return <><section><p className="eyebrow">VERSI DEMONSTRASI FINAL — BUKAN BASELINE EKSPERIMEN</p><h2>Proposal proyek</h2><p>Setiap proposal memerlukan tanda tangan institusi BGN, Pemda, dan Inspektorat. Persetujuan bisnis terpisah dari konsensus QBFT.</p>
 {user.role==='SPPG'&&<form onSubmit={e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));act(()=>transact(user,'ProjectProposal','createProposal',[identifier(String(f.id)),user.scope,identifier(String(f.digest)),user.scope,String(f.budget),q.data.nextRevision,Math.floor(Date.now()/1000)+86400],progress));}}><label>Identitas proposal<input required name="id"/></label><label>Digest payload sintetis<input required name="digest"/></label><label>Anggaran usulan (unit simulasi)<input required type="number" min="1" name="budget"/></label><button disabled={busy}>Buat proposal proyek</button></form>}</section>
 <section><h2>Daftar dan status proposal</h2>{!rows.length?<p>Belum ada proposal pada lingkup ini.</p>:rows.map((p:any)=><article key={p.id}><h3 className="proposal-id">{p.id}</h3><p>Anggaran: {p.budget} unit simulasi · Revisi {p.revision} · {['Tidak ada','Menunggu persetujuan','Disetujui','Dibatalkan'][p.status]}</p><details><summary>Payload dan referensi blockchain</summary><pre>{JSON.stringify(p,null,2)}</pre></details>{user.role==='SPPG'&&p.status===1&&<><button disabled={busy} onClick={()=>act(()=>request(user,'ProjectProposal','PROJECT_PROPOSAL',p.id,p.payload,progress))}>Ajukan tiga persetujuan institusional</button><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act(()=>transact(user,'ProjectProposal','executeProposal',[p.id,f.get('request')],progress));}}><label>ID permintaan yang sudah disetujui<input name="request" list="approved-workflow-requests" required/></label><button disabled={busy}>Eksekusi proposal yang disetujui</button></form></>}</article>)}</section></>;
}
