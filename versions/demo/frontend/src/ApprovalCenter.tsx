import {resourceName,useResourceNames} from './ResourceNames';
import {approvalThreshold,institutionNames} from './approval-policy';
import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {id} from 'ethers';
import {ShieldCheck,CheckCircle2,Clock3,Building2,Copy,MinusCircle,Landmark,School,Search,SlidersHorizontal} from 'lucide-react';
import './approval-center.css';
import {api,ApprovalView,User,Workspace} from './api';
import {signer,relay,transact} from './wallet';
const paymentBindingSubject=id('PAYMENT_BINDING');
const actions:Record<string,{title:string;description:string}>=Object.fromEntries([
 ['PROJECT_PROPOSAL','Persetujuan proposal proyek','Tinjau rencana kegiatan dan anggaran sebelum menyetujui.'],
 ['REGISTER','Pendaftaran lembaga','Meninjau pendaftaran lembaga pada jaringan.'],['PROCUREMENT','Pengajuan pengadaan','Meninjau pengadaan sebelum kebutuhan dicatat.'],
 ['PAYMENT','Otorisasi pembayaran','Memeriksa izin pembayaran setelah prasyarat distribusi terpenuhi.'],['BUDGET','Alokasi anggaran','Meninjau perubahan alokasi anggaran.'],
 ['GOVERN','Perubahan hak dan tata kelola','Meninjau perubahan izin atau konfigurasi aplikasi.'],['CORRECTION','Perbaikan catatan distribusi','Meninjau pengajuan perbaikan tanpa menghapus riwayat sebelumnya.']
].map(([action,title,description])=>[id(action),{title,description}]));
const institutionIcons = [Landmark,Building2,ShieldCheck,School];

function ApprovalReference({requestId}:{requestId:string}){
 const [copyStatus,setCopyStatus]=useState<'idle'|'copied'|'failed'>('idle');
 async function copy(){
  try{await navigator.clipboard.writeText(requestId);setCopyStatus('copied');}
  catch{setCopyStatus('failed');}
 }

 return <div className="approval-reference">
  <div className="approval-reference-label">
   <span>ID persetujuan</span>
   <code title={requestId}>{copyStatus==='failed'?requestId:<>{requestId.slice(0,10)}&hellip;{requestId.slice(-8)}</>}</code>
  </div>
  <button type="button" className="secondary approval-copy" data-copied={copyStatus==='copied'} onClick={()=>void copy()}>
   {copyStatus==='copied'?<CheckCircle2 size={16} aria-hidden="true"/>:<Copy size={16} aria-hidden="true"/>}
   {copyStatus==='copied'?'ID tersalin':'Salin ID persetujuan'}
  </button>
  <span role="status" className={copyStatus==='failed'?'approval-copy-help':'loading-sr-only'}>
   {copyStatus==='copied'?'ID persetujuan tersalin.':copyStatus==='failed'?'Gagal menyalin otomatis. Pilih ID lengkap di atas dan salin secara manual.':''}
  </span>
 </div>;
}

function InstitutionProgress({request,activeBit}:{request:ApprovalView;activeBit:number}){
 const eligibleCount=institutionNames.filter((_,index)=>request.required&(1<<index)).length;
 const count=institutionNames.filter((_,index)=>request.required&request.voted&(1<<index)).length;
 const minimum=approvalThreshold(request);
 const open=request.state===0&&!request.approved&&request.expiry>Date.now()/1000;

 return <div className="approval-institutions">
  <div className="approval-institutions-heading">
   <div><strong>Persetujuan institusi</strong><small>Minimum {minimum} persetujuan <span aria-hidden="true">&middot;</span> {eligibleCount} institusi berhak</small></div>
   <span className="approval-count" aria-label={count+' persetujuan tercatat dari '+institutionNames.length+' institusi jaringan'}>
    <strong>{count}</strong><span> / {institutionNames.length}</span>
   </span>
  </div>
  {request.rejected!==undefined&&<p className="approval-rejection-rule">Satu penolakan masih memungkinkan persetujuan. Dua penolakan menutup pengajuan.</p>}
  <div className="approval-vote-track" aria-hidden="true">
   {institutionNames.map((name,index)=>{
    const bit=1<<index;
    return <span key={name} data-institution={index} data-voted={Boolean(request.required&request.voted&bit)} data-rejected={Boolean((request.rejected??0)&bit)} data-eligible={Boolean(request.required&bit)}/>;
   })}
  </div>
  <ul className="approval-institution-grid">
   {institutionNames.map((name,index)=>{
    const bit=1<<index;
    const eligible=Boolean(request.required&bit);
    const voted=eligible&&Boolean(request.voted&bit);
    const rejected=Boolean((request.rejected??0)&bit);
    const state=rejected?'rejected':voted?'approved':eligible?'eligible':'excluded';
    const Icon=institutionIcons[index];
    const StatusIcon=rejected?MinusCircle:voted?CheckCircle2:eligible?Clock3:MinusCircle;
    return <li key={name} className={'approval-institution '+state} data-current={activeBit===bit} data-institution={index}>
     <span className="approval-institution-icon" aria-hidden="true"><Icon size={17}/></span>
     <span className="approval-institution-label"><strong>{name}</strong><small><StatusIcon size={11} aria-hidden="true"/>{rejected?'Menolak':voted?'Disetujui':!eligible?'Tidak diminta':open?'Menunggu persetujuan':'Tidak memilih'}</small></span>
    </li>;
   })}
  </ul>
 </div>;
}

export function ApprovalCenter({user,w,act,busy,progress}:{user:User;w:Workspace;act:(fn:()=>Promise<unknown>)=>Promise<void>;busy:boolean;progress:(message:string)=>void}){
 const query=new URLSearchParams(location.hash.split('?')[1]);
 const [filter,setFilter]=useState(()=>query.has('request')||query.get('view')==='all'?'all':'pending');
 const [search,setSearch]=useState(()=>query.get('request')??'');
 const names=useResourceNames();
 const budgetName=(r:ApprovalView)=>r.action===id('BUDGET')?resourceName(names.data?.names,'budget-request',r.id):undefined;
 const proposals=useQuery({queryKey:['proposals',user.id],queryFn:()=>api('/proposals'),refetchInterval:10000});
 const defs=useQuery({queryKey:['proposal-contracts',user.id],queryFn:()=>api('/contracts')});
 const target=defs.data?.contracts.find((c:any)=>c.name==='ProjectProposal')?.address,bit=user.institution?1<<(user.institution-1):0;
 const needs=(r:ApprovalView)=>r.state===0&&!r.approved&&r.expiry>Date.now()/1000&&(r.required&bit)!==0&&((r.voted|(r.rejected??0))&bit)===0;
 function linked(r:any){return r.action===id('PROJECT_PROPOSAL')&&r.target.toLowerCase()===target?.toLowerCase()?proposals.data?.proposals.find((p:any)=>p.id===r.subject&&p.payload===r.payload):null;}
 const rows=w.requests.filter(r=>(filter!=='pending'||needs(r))&&[actions[r.action]?.title,r.action===id('GOVERN')&&r.subject===paymentBindingSubject?'Konfigurasi pembayaran simulasi':undefined,budgetName(r),linked(r)?.content?.title,linked(r)?.content?.description,r.id,r.subject].join(' ').toLowerCase().includes(search.toLowerCase()));
 return <section className="approval-center">
 <div className="approval-hero">
  <span className="approval-hero-mark" aria-hidden="true"><ShieldCheck size={44}/></span>
  <div><h2>Antrean persetujuan institusional</h2><p>Tinjau rincian pengajuan sebelum memberikan keputusan atas nama institusi Anda.</p></div>
 </div>
 <div className="form-grid approval-filters"><label><span><SlidersHorizontal size={15} aria-hidden="true"/> Tampilkan</span><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="pending">Menunggu tindakan saya</option><option value="all">Semua permintaan dalam lingkup</option></select></label><label><span><Search size={15} aria-hidden="true"/> Cari pengajuan</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nama, jenis pengajuan, atau referensi"/></label></div>
 {!rows.length?<div className="empty"><ShieldCheck size={30}/><p>Tidak ada pengajuan yang sesuai.</p><button type="button" className="secondary" onClick={()=>{setFilter('all');setSearch('');}}>Lihat semua permintaan</button></div>:<div className="approval-list">{rows.map(r=>{const p=linked(r),name=budgetName(r),info=(r.action===id('GOVERN')&&r.subject===paymentBindingSubject?{title:'Konfigurasi pembayaran simulasi',description:'Hubungkan kontrak pembayaran ke sistem agar pembayaran yang sudah diotorisasi dapat diselesaikan.'}:actions[r.action])||{title:'Pengajuan untuk ditinjau',description:'Periksa referensi dan isi lengkap sebelum memberikan persetujuan.'},expired=r.expiry<Date.now()/1000,contentPending=r.action===id('PROJECT_PROPOSAL')&&(!target||proposals.isPending||proposals.isError||!p),canApprove=needs(r)&&!contentPending;return <article className="approval-record" data-review={r.state===2||expired?'closed':r.approved||r.state===1?'ready':'pending'} key={r.id}><div className="section-heading approval-card-heading"><div className="approval-record-title"><span className="approval-record-icon" aria-hidden="true"><ShieldCheck size={21}/></span><div>{(p?.content?.verified||name)&&<span className="approval-kind">{info.title}</span>}<h3>{p?.content?.verified?p.content.title:name||info.title}</h3></div></div><span className={'status '+(r.approved||r.state===1?'good':r.state===2||expired?'danger':'warning')}>{r.state===1?'Selesai':r.state===2?'Ditolak':expired?'Kedaluwarsa':r.approved?'Siap dijalankan':'Menunggu persetujuan'}</span></div><p>{p?.content?.verified?p.content.description:info.description}</p>{p&&<div className="approval-budget">Anggaran yang diajukan <strong>{BigInt(p.budget).toLocaleString('id-ID')} unit simulasi</strong></div>}
 {p&&!p.content&&<p className="legacy-note">Rincian deskriptif belum tersedia untuk proposal lama ini. Periksa isi teknis sebelum menandatangani.</p>}{contentPending&&<p className="error">Rincian proposal belum dapat diverifikasi. Persetujuan ditahan sampai datanya tersedia.</p>}
 <InstitutionProgress request={r} activeBit={bit}/>
 <div className="approval-deadline"><Clock3 size={14} aria-hidden="true"/> Berlaku sampai {new Date(r.expiry*1000).toLocaleString('id-ID')}</div>
 <ApprovalReference requestId={r.id}/>
 <details className="technical-details"><summary>Lihat rincian lengkap dan referensi</summary>{p?.content?.verified&&<p className="content-verified">Nama, rincian, anggaran dan lingkup cocok dengan sidik jari proposal.</p>}<pre>{JSON.stringify({request:r,proposal:p||undefined},null,2)}</pre></details>
 {user.institution&&<div className="section-actions"><span className="approval-next">{(r.rejected??0)&bit?'Institusi Anda sudah menolak.':r.voted&bit?'Institusi Anda sudah menyetujui.':!(r.required&bit)?'Institusi Anda tidak diminta untuk pengajuan ini.':expired?'Masa berlaku pengajuan telah berakhir.':r.approved?'Jumlah persetujuan minimum sudah terpenuhi.':'Tinjau rincian sebelum membuka MetaMask.'}</span><button className="secondary" disabled={busy||r.state!==0||expired||!(r.required&bit)} onClick={()=>act(()=>transact(user,'ApprovalWorkflow','reject',[r.id,id('Ditolak setelah review institusi')],progress))}>Tolak</button><button disabled={busy||!canApprove} onClick={()=>act(async()=>{const t=await api('/signing/approval',{requestId:r.id}),s=await signer(user);progress('Menunggu tanda tangan wallet');const signature=await s.signTypedData(t.domain,t.types,t.value);return relay(user,'ApprovalWorkflow','approve',[r.id,t.value.institution,t.value.nonce,t.value.expiry,t.value.accountEpoch,signature],progress);})}>Setujui</button></div>}</article>;})}</div>}</section>;
}
