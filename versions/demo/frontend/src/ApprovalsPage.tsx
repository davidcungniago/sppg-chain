import {useState} from 'react';
import {id} from 'ethers';
import {api,User,Workspace} from './api';
import {relay,signer,transact} from './wallet';
import {RecordCard,SectionIntro,StatePanel,StatusBadge} from './DashboardUI';

const institutions=['BGN','Pemda','Inspektorat','Kemendikdasmen'];
const short=(value:string)=>value.length>22?value.slice(0,10)+'…'+value.slice(-8):value;

export function ApprovalsPage({user,w,act,busy,progress}:{user:User;w:Workspace;act:(f:()=>Promise<unknown>)=>Promise<void>;busy:boolean;progress:(s:string)=>void}){
 const [showAll,setShowAll]=useState(false);
 const now=Date.now()/1000;
 const bit=user.institution?1<<(user.institution-1):0;
 const needsVote=(r:Workspace['requests'][number])=>r.state===0&&r.expiry>now&&!!(r.required&bit)&&!(r.voted&bit);
 const visible=showAll?w.requests:w.requests.filter(r=>user.institution?needsVote(r):r.state===0&&r.expiry>now);
 async function approve(requestId:string){const t=await api('/signing/approval',{requestId}),s=await signer(user),sig=await s.signTypedData(t.domain,t.types,t.value);return relay(user,'ApprovalWorkflow','approve',[requestId,t.value.institution,t.value.nonce,t.value.expiry,t.value.accountEpoch,sig],progress);}
 return <section><SectionIntro eyebrow={user.institution?'TINJAU SEBELUM TANDA TANGAN':'PANTAU STATUS PERSETUJUAN'} title="Antrean persetujuan" description="Periksa target, subject, payload, institusi wajib, dan masa berlaku. Persetujuan bisnis terpisah dari voting QBFT." aside={<label className="compact-toggle"><input type="checkbox" checked={showAll} onChange={e=>setShowAll(e.target.checked)}/> Tampilkan seluruh riwayat</label>}/>
  {visible.length?<div className="record-grid">{visible.map(r=>{
   const expired=r.expiry<=now;
   const label=r.state===1?'Selesai':r.state===2?'Ditolak':expired?'Kedaluwarsa':r.approved?'Siap dieksekusi':'Menunggu persetujuan';
   const tone=r.state===2||expired?'danger':r.state===1||r.approved?'good':'warning';
   const voted=institutions.filter((_,i)=>r.voted&(1<<i));
   return <RecordCard key={r.id} title={<span title={r.id}>{short(r.id)}</span>} status={<StatusBadge tone={tone}>{label}</StatusBadge>} meta={`Versi ${r.version} · Berlaku sampai ${new Date(r.expiry*1000).toLocaleString('id-ID')}`} details={<><dl className="record-data"><div><dt>Target</dt><dd>{r.target}</dd></div><div><dt>Subject</dt><dd>{r.subject}</dd></div><div><dt>Payload</dt><dd>{r.payload}</dd></div><div><dt>Institusi wajib</dt><dd>{institutions.filter((_,i)=>r.required&(1<<i)).join(', ')}</dd></div><div><dt>Request ID</dt><dd>{r.id}</dd></div></dl><pre>{JSON.stringify(r,null,2)}</pre></>} actions={user.institution?<><button disabled={busy||!needsVote(r)} onClick={()=>act(()=>approve(r.id))}>Setujui dengan wallet</button><button className="secondary" disabled={busy||r.state!==0||expired} onClick={()=>act(()=>transact(user,'ApprovalWorkflow','reject',[r.id,id('Ditolak setelah review institusi')],progress))}>Tolak</button></>:<small>Eksekusi dilakukan pada halaman workflow terkait.</small>}><dl className="approval-preview"><div><dt>Target</dt><dd title={r.target}>{short(r.target)}</dd></div><div><dt>Subject</dt><dd title={r.subject}>{short(r.subject)}</dd></div><div><dt>Institusi wajib</dt><dd>{institutions.filter((_,i)=>r.required&(1<<i)).join(', ')}</dd></div></dl><p>Disetujui oleh: {voted.length?voted.join(', '):'belum ada institusi'}.</p></RecordCard>;
  })}</div>:<StatePanel title={showAll?'Belum ada request':'Tidak ada persetujuan yang menunggu'}>Request aktif dalam lingkup akun ini akan muncul di sini.</StatePanel>}
 </section>;
}
