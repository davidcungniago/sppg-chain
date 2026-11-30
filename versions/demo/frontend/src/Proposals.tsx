import {useQuery} from '@tanstack/react-query';
import {id} from 'ethers';
import {api,ApprovalView,User,explain} from './api';
import {identifier,request,transact} from './wallet';

type Proposal={id:string;budget:string;revision:string;expiry:number;status:number;requestId:string;payload:string};
type ProposalResponse={proposals:Proposal[];nextRevision:string};
const proposalAction=id('PROJECT_PROPOSAL').toLowerCase();
const institutions=[['BGN',1],['Pemda',2],['Inspektorat',4]] as const;
const same=(a:string,b:string)=>a.toLowerCase()===b.toLowerCase();

function matchingRequest(proposal:Proposal,requests:ApprovalView[]){
 const matches=requests.filter(r=>same(r.action,proposalAction)&&same(r.subject,proposal.id)&&same(r.payload,proposal.payload));
 return matches.slice().reverse().find(r=>r.state===0&&r.expiry>Date.now()/1000)||matches.at(-1);
}

function approvalStatus(proposal:Proposal,approval:ApprovalView|undefined){
 if(proposal.status===2)return ['Disetujui dan dieksekusi','good'];
 if(proposal.status===3)return ['Dibatalkan','danger'];
 if(proposal.status!==1)return ['Status tidak dikenal','warning'];
 if(proposal.expiry<=Date.now()/1000)return ['Proposal kedaluwarsa','danger'];
 if(!approval)return ['Belum diajukan untuk persetujuan','warning'];
 if(approval.state===2)return ['Permintaan ditolak','danger'];
 if(approval.state===3||approval.expiry<=Date.now()/1000)return ['Permintaan kedaluwarsa','danger'];
 if(approval.state!==0)return ['Permintaan ditutup','warning'];
 return approval.approved?['Siap dieksekusi','good']:['Menunggu persetujuan institusi','warning'];
}

export function Proposals({user,requests,act,busy,progress}:{user:User;requests:ApprovalView[];act:(f:()=>Promise<unknown>)=>Promise<void>;busy:boolean;progress:(s:string)=>void}){
 const q=useQuery<ProposalResponse>({queryKey:['proposals',user.id],queryFn:()=>api('/proposals'),refetchInterval:10000});
 return <><section aria-labelledby="proposal-heading"><p className="eyebrow">VERSI DEMONSTRASI FINAL — BUKAN BASELINE EKSPERIMEN</p><h2 id="proposal-heading">Proposal proyek</h2><p>Setiap proposal memerlukan tanda tangan institusi BGN, Pemda, dan Inspektorat. Persetujuan bisnis terpisah dari konsensus QBFT.</p>
 {user.role==='SPPG'&&<form onSubmit={e=>{e.preventDefault();if(!q.data)return;const f=Object.fromEntries(new FormData(e.currentTarget));act(()=>transact(user,'ProjectProposal','createProposal',[identifier(String(f.id)),user.scope,identifier(String(f.digest)),user.scope,String(f.budget),q.data.nextRevision,Math.floor(Date.now()/1000)+86400],progress));}}><label>Identitas proposal<input required name="id" autoComplete="off"/></label><label>Digest payload sintetis<input required name="digest" autoComplete="off"/></label><label>Anggaran usulan (unit simulasi)<input required type="number" min="1" step="1" name="budget"/></label><button type="submit" disabled={busy||!q.data}>Buat proposal proyek</button></form>}</section>
 <section aria-labelledby="proposal-list-heading"><div className="section-heading"><h2 id="proposal-list-heading">Daftar dan status proposal</h2>{q.isFetching&&!q.isPending&&<small role="status">Memperbarui status…</small>}</div>
 {q.isPending?<p role="status">Memuat proposal dari blockchain demonstrasi…</p>:q.isError?<div className="error" role="alert">{explain(q.error)} <button type="button" className="secondary" onClick={()=>q.refetch()}>Coba lagi</button></div>:!q.data.proposals.length?<div className="empty"><p>Belum ada proposal pada lingkup ini.</p><small>Proposal muncul setelah transaksi pembuatan dikonfirmasi.</small></div>:<div className="proposal-list">{q.data.proposals.map(p=>{
 const approval=matchingRequest(p,requests),[status,tone]=approvalStatus(p,approval),pending=p.status===1&&p.expiry>Date.now()/1000,active=approval?.state===0&&approval.expiry>Date.now()/1000,ready=active&&approval.approved;
 return <article className="proposal-card" key={p.id} aria-labelledby={'proposal-'+p.id}><div className="proposal-card-heading"><h3 id={'proposal-'+p.id} className="proposal-id">{p.id}</h3><span className={'status '+tone}>{status}</span></div><p>Anggaran: {p.budget} unit simulasi · Revisi {p.revision}</p>{pending&&approval&&<><p className="muted">Permintaan persetujuan: <span className="proposal-request-id">{approval.id}</span></p><ul className="proposal-votes" aria-label="Status persetujuan institusi">{institutions.filter(([,bit])=>approval.required&bit).map(([name,bit])=><li key={name}><span className={'status '+(approval.voted&bit?'good':'warning')}>{name}: {approval.voted&bit?'Disetujui':'Menunggu'}</span></li>)}</ul></>}
 {pending&&!approval&&<p className="muted">Ajukan permintaan untuk memulai persetujuan BGN, Pemda, dan Inspektorat.</p>}{pending&&approval&&!active&&<p className="muted">Permintaan ini tidak dapat digunakan. Ajukan permintaan baru jika proposal masih berlaku.</p>}
 <details><summary>Payload dan referensi blockchain</summary><pre>{JSON.stringify(p,null,2)}</pre></details>{user.role==='SPPG'&&pending&&<div className="proposal-actions"><button type="button" disabled={busy||!!active} onClick={()=>act(()=>request(user,'ProjectProposal','PROJECT_PROPOSAL',p.id,p.payload,progress))}>Ajukan persetujuan institusional</button><button type="button" className="secondary" disabled={busy||!ready} onClick={()=>act(()=>transact(user,'ProjectProposal','executeProposal',[p.id,approval!.id],progress))}>Eksekusi proposal yang disetujui</button></div>}</article>;
 })}</div>}</section></>;
}
