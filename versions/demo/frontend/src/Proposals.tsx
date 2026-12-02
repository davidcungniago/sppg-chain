import {useQuery} from '@tanstack/react-query';
import {id} from 'ethers';
import {api,ApprovalView,User,explain} from './api';
import {identifier,request,transact} from './wallet';
import {SectionIntro,StatePanel,StatusBadge} from './DashboardUI';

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
 return <><section><SectionIntro eyebrow="VERSI DEMONSTRASI · BUKAN BASELINE EKSPERIMEN" title={user.role==='SPPG'?'Buat proposal proyek':'Tinjau proposal proyek'} description="Setiap proposal memerlukan persetujuan BGN, Pemda, dan Inspektorat. Persetujuan bisnis terpisah dari konsensus QBFT."/>
 {user.role==='SPPG'&&<form onSubmit={e=>{e.preventDefault();if(!q.data)return;const f=Object.fromEntries(new FormData(e.currentTarget));act(()=>transact(user,'ProjectProposal','createProposal',[identifier(String(f.id)),user.scope,identifier(String(f.digest)),user.scope,String(f.budget),q.data.nextRevision,Math.floor(Date.now()/1000)+86400],progress));}}><label>Identitas proposal<input required name="id" autoComplete="off"/></label><label>Digest payload sintetis<input required name="digest" autoComplete="off"/></label><label>Anggaran usulan (unit simulasi)<input required type="number" min="1" step="1" name="budget"/></label><button type="submit" disabled={busy||!q.data}>Buat proposal proyek</button></form>}</section>
 <section aria-labelledby="proposal-list-heading"><div className="section-heading"><h2 id="proposal-list-heading">Daftar dan status proposal</h2>{q.isFetching&&!q.isPending&&<small role="status">Memperbarui status…</small>}</div>
 {q.isPending?<StatePanel kind="loading" title="Memuat proposal dari blockchain…"/>:q.isError?<StatePanel kind="error" title="Proposal tidak tersedia">{explain(q.error)} <button type="button" className="secondary" onClick={()=>q.refetch()}>Coba lagi</button></StatePanel>:!q.data.proposals.length?<StatePanel title="Belum ada proposal pada lingkup ini">Proposal muncul setelah transaksi pembuatan dikonfirmasi.</StatePanel>:<div className="proposal-list">{q.data.proposals.map(p=>{
 const approval=matchingRequest(p,requests),[status,tone]=approvalStatus(p,approval),pending=p.status===1&&p.expiry>Date.now()/1000,active=approval?.state===0&&approval.expiry>Date.now()/1000,ready=active&&approval.approved;
 return <article className="proposal-card" key={p.id} aria-labelledby={'proposal-'+p.id}><div className="proposal-card-heading"><h3 id={'proposal-'+p.id} className="proposal-id" title={p.id}>{p.id.slice(0,10)}…{p.id.slice(-8)}</h3><StatusBadge tone={tone as 'good'|'warning'|'danger'}>{status}</StatusBadge></div><p>Anggaran: {p.budget} unit simulasi · Revisi {p.revision}</p>{pending&&approval&&<><p className="muted">Permintaan persetujuan: <span className="proposal-request-id" title={approval.id}>{approval.id.slice(0,10)}…{approval.id.slice(-8)}</span></p><ul className="proposal-votes" aria-label="Status persetujuan institusi">{institutions.filter(([,bit])=>approval.required&bit).map(([name,bit])=><li key={name}><StatusBadge tone={approval.voted&bit?'good':'warning'}>{name}: {approval.voted&bit?'Disetujui':'Menunggu'}</StatusBadge></li>)}</ul></>}
 {pending&&!approval&&<p className="muted">Ajukan permintaan untuk memulai persetujuan BGN, Pemda, dan Inspektorat.</p>}{pending&&approval&&!active&&<p className="muted">Permintaan ini tidak dapat digunakan. Ajukan permintaan baru jika proposal masih berlaku.</p>}
 {user.role==='SPPG'&&pending&&<div className="proposal-actions"><button type="button" disabled={busy||!!active} onClick={()=>act(()=>request(user,'ProjectProposal','PROJECT_PROPOSAL',p.id,p.payload,progress))}>Ajukan persetujuan institusional</button><button type="button" className="secondary" disabled={busy||!ready} onClick={()=>act(()=>transact(user,'ProjectProposal','executeProposal',[p.id,approval!.id],progress))}>Eksekusi proposal yang disetujui</button></div>}<details><summary>Payload dan referensi blockchain</summary><dl className="record-data"><div><dt>Proposal ID</dt><dd>{p.id}</dd></div><div><dt>Request ID</dt><dd>{approval?.id||'Belum ada'}</dd></div></dl><pre>{JSON.stringify(p,null,2)}</pre></details></article>;
 })}</div>}</section></>;
}
