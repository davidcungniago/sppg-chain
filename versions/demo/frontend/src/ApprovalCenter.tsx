import {approvalThreshold,institutionNames} from './approval-policy';
import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {id} from 'ethers';
import {ShieldCheck,CheckCircle2,Clock3,Building2,MinusCircle} from 'lucide-react';
import {api,ApprovalView,User,Workspace} from './api';
import {signer,relay,transact} from './wallet';
const actions:Record<string,{title:string;description:string}>=Object.fromEntries([
 ['PROJECT_PROPOSAL','Persetujuan proposal proyek','Tinjau rencana kegiatan dan anggaran sebelum menyetujui.'],
 ['REGISTER','Pendaftaran lembaga','Meninjau pendaftaran lembaga pada jaringan.'],['PROCUREMENT','Pengajuan pengadaan','Meninjau pengadaan sebelum kebutuhan dicatat.'],
 ['PAYMENT','Otorisasi pembayaran','Memeriksa izin pembayaran setelah prasyarat distribusi terpenuhi.'],['BUDGET','Alokasi anggaran','Meninjau perubahan alokasi anggaran.'],
 ['GOVERN','Perubahan hak dan tata kelola','Meninjau perubahan izin atau konfigurasi aplikasi.'],['CORRECTION','Perbaikan catatan distribusi','Meninjau pengajuan perbaikan tanpa menghapus riwayat sebelumnya.']
].map(([action,title,description])=>[id(action),{title,description}]));
function InstitutionProgress({request,activeBit}:{request:ApprovalView;activeBit:number}){
 const eligibleCount=institutionNames.filter((_,index)=>request.required&(1<<index)).length;
 const count=institutionNames.filter((_,index)=>request.required&request.voted&(1<<index)).length;
 const minimum=approvalThreshold(request);
 const open=request.state===0&&!request.approved&&request.expiry>Date.now()/1000;

 return <div className="approval-institutions">
  <div className="approval-institutions-heading">
   <div><strong>Persetujuan institusi</strong><small>Minimum {minimum} persetujuan ? {eligibleCount} institusi berhak</small></div>
   <span className="approval-count" aria-label={count+' persetujuan tercatat dari '+institutionNames.length+' institusi jaringan'}>
    <strong>{count}</strong><span> / {institutionNames.length}</span>
   </span>
  </div>
  <ul className="approval-institution-grid">
   {institutionNames.map((name,index)=>{
    const bit=1<<index;
    const eligible=Boolean(request.required&bit);
    const voted=eligible&&Boolean(request.voted&bit);
    const state=voted?'approved':eligible?'eligible':'excluded';
    const Icon=voted?CheckCircle2:eligible?Building2:MinusCircle;
    return <li key={name} className={'approval-institution '+state} data-current={activeBit===bit}>
     <span className="approval-institution-icon" aria-hidden="true"><Icon size={17}/></span>
     <span><strong>{name}</strong><small>{voted?'Disetujui':!eligible?'Tidak diminta':open?'Menunggu persetujuan':'Tidak memilih'}</small></span>
    </li>;
   })}
  </ul>
 </div>;
}

export function ApprovalCenter({user,w,act,busy,progress}:{user:User;w:Workspace;act:(fn:()=>Promise<unknown>)=>Promise<void>;busy:boolean;progress:(message:string)=>void}){
 const query=new URLSearchParams(location.hash.split('?')[1]);
 const [filter,setFilter]=useState(()=>query.has('request')||query.get('view')==='all'?'all':'pending');
 const [search,setSearch]=useState(()=>query.get('request')??'');
 const proposals=useQuery({queryKey:['proposals',user.id],queryFn:()=>api('/proposals'),refetchInterval:10000});
 const defs=useQuery({queryKey:['proposal-contracts',user.id],queryFn:()=>api('/contracts')});
 const target=defs.data?.contracts.find((c:any)=>c.name==='ProjectProposal')?.address,bit=user.institution?1<<(user.institution-1):0;
 const needs=(r:any)=>r.state===0&&!r.approved&&r.expiry>Date.now()/1000&&(r.required&bit)!==0&&(r.voted&bit)===0;
 function linked(r:any){return r.action===id('PROJECT_PROPOSAL')&&r.target.toLowerCase()===target?.toLowerCase()?proposals.data?.proposals.find((p:any)=>p.id===r.subject&&p.payload===r.payload):null;}
 const rows=w.requests.filter(r=>(filter!=='pending'||needs(r))&&[actions[r.action]?.title,linked(r)?.content?.title,linked(r)?.content?.description,r.id,r.subject].join(' ').toLowerCase().includes(search.toLowerCase()));
 return <section className="approval-center"><div className="section-heading"><div><p className="eyebrow">PENINJAUAN INSTITUSI</p><h2>Antrean persetujuan institusional</h2></div><span className="approval-emblem"><ShieldCheck size={28}/></span></div><p>Periksa rincian pengajuan. Persetujuan Anda mewakili institusi akun yang sedang digunakan.</p><div className="form-grid"><label>Tampilkan<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="pending">Menunggu tindakan saya</option><option value="all">Semua permintaan dalam lingkup</option></select></label><label>Cari pengajuan<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nama proposal, jenis pengajuan, atau referensi"/></label></div>
 {!rows.length?<div className="empty"><ShieldCheck size={30}/><p>Tidak ada pengajuan yang sesuai.</p><button type="button" className="secondary" onClick={()=>{setFilter('all');setSearch('');}}>Lihat semua permintaan</button></div>:<div className="approval-list">{rows.map(r=>{const p=linked(r),info=actions[r.action]||{title:'Pengajuan untuk ditinjau',description:'Periksa referensi dan isi lengkap sebelum memberikan persetujuan.'},expired=r.expiry<Date.now()/1000,contentPending=r.action===id('PROJECT_PROPOSAL')&&(!target||proposals.isPending||proposals.isError||!p),canApprove=needs(r)&&!contentPending;return <article className="approval-record" key={r.id}><div className="section-heading"><div className="approval-record-title"><span className="approval-record-icon" aria-hidden="true"><ShieldCheck size={21}/></span><div>{p?.content?.verified&&<span className="approval-kind">{info.title}</span>}<h3>{p?.content?.verified?p.content.title:info.title}</h3></div></div><span className={'status '+(r.approved||r.state===1?'good':r.state===2||expired?'danger':'warning')}>{r.state===1?'Selesai':r.state===2?'Ditolak':expired?'Kedaluwarsa':r.approved?'Siap dijalankan':'Menunggu persetujuan'}</span></div><p>{p?.content?.verified?p.content.description:info.description}</p>{p&&<div className="approval-budget">Anggaran yang diajukan <strong>{BigInt(p.budget).toLocaleString('id-ID')} unit simulasi</strong></div>}
 {p&&!p.content&&<p className="legacy-note">Rincian deskriptif belum tersedia untuk proposal lama ini. Periksa isi teknis sebelum menandatangani.</p>}{contentPending&&<p className="error">Rincian proposal belum dapat diverifikasi. Persetujuan ditahan sampai datanya tersedia.</p>}
 <InstitutionProgress request={r} activeBit={bit}/>
 <div className="approval-deadline"><Clock3 size={14} aria-hidden="true"/> Berlaku sampai {new Date(r.expiry*1000).toLocaleString('id-ID')}</div>
 <details className="technical-details"><summary>Lihat rincian lengkap dan referensi</summary>{p?.content?.verified&&<p className="content-verified">Nama, rincian, anggaran dan lingkup cocok dengan sidik jari proposal.</p>}<pre>{JSON.stringify({request:r,proposal:p||undefined},null,2)}</pre></details>
 {user.institution&&<div className="section-actions"><span className="approval-next">{r.voted&bit?'Institusi Anda sudah menyetujui.':!(r.required&bit)?'Institusi Anda tidak diminta untuk pengajuan ini.':expired?'Masa berlaku pengajuan telah berakhir.':r.approved?'Jumlah persetujuan minimum sudah terpenuhi.':'Tinjau rincian sebelum membuka MetaMask.'}</span><button className="secondary" disabled={busy||r.state!==0||expired||!(r.required&bit)} onClick={()=>act(()=>transact(user,'ApprovalWorkflow','reject',[r.id,id('Ditolak setelah review institusi')],progress))}>Tolak</button><button disabled={busy||!canApprove} onClick={()=>act(async()=>{const t=await api('/signing/approval',{requestId:r.id}),s=await signer(user),signature=await s.signTypedData(t.domain,t.types,t.value);return relay(user,'ApprovalWorkflow','approve',[r.id,t.value.institution,t.value.nonce,t.value.expiry,t.value.accountEpoch,signature],progress);})}>Setujui</button></div>}</article>;})}</div>}</section>;
}
