import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {id} from 'ethers';
import {
  ArrowRight, Building2, ClipboardCheck, CookingPot, FileCheck, FlaskConical,
  PackageCheck, SearchCheck, ShieldCheck, ShoppingBasket,
  Truck,
} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {api} from './api';
import type {ApprovalView, DistributionView, User, Workspace} from './api';
import {approvalThreshold,institutionNames} from './approval-policy';
import {resourceName,useResourceNames} from './ResourceNames';
import {PresentationJourney,WalletStatus} from './Presentation';
import {overviewJourney} from './overview-journeys';
import './overview.css';
import './institution-overview.css';
import {OverviewHeroScene,OverviewLandscape} from './OverviewHeroScene';

const number = new Intl.NumberFormat('id-ID');
const deadlineFormat = new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short'});
const states = ['Belum tercatat','Menunggu sekolah','Dikonfirmasi','Ditolak sekolah','Dalam sengketa','Diselesaikan'];
const registrationAction = id('REGISTER');
const proposalAction = id('PROJECT_PROPOSAL');
const approvalTitles = new Map([
  ['REGISTER','Registrasi lembaga'], ['PROJECT_PROPOSAL','Proposal proyek'],
  ['PROCUREMENT','Pengadaan'], ['PAYMENT','Pembayaran simulasi'],
  ['BUDGET','Alokasi anggaran'], ['GOVERN','Tata kelola'], ['CORRECTION','Koreksi distribusi'],
].map(([action,label])=>[id(action),label]));

type Action = {title:string; description:string; route:string; label:string; icon:LucideIcon};
type ProposalList = {proposals:{id:string;payload:string;content?:{verified:boolean;title:string}}[]};
type Archive = {totals:{validRuns:number;pairedComparisonGroups:number;measuredRecords:number;measuredAnchoringTransactions:number}};

function References({value,label='Referensi blockchain'}:{value:string;label?:string}) {
  const [copyStatus,setCopyStatus]=useState('');
  return <details className="overview-reference">
    <summary>{label}</summary><code>{value}</code>
    <button type="button" className="secondary" onClick={async()=>{
      try { await navigator.clipboard.writeText(value);setCopyStatus('Tersalin'); }
      catch { setCopyStatus('Belum dapat disalin'); }
    }}>Salin ID</button>
    {copyStatus&&<small role="status"> {copyStatus}</small>}
  </details>;
}

function ApprovalRows({requests,proposals}:{requests:ApprovalView[];proposals:ProposalList['proposals']}) {
  if (!requests.length) return <p className="overview-empty">Tidak ada pengajuan yang menunggu persetujuan Anda.</p>;
  return <ul className="overview-worklist">
    {requests.slice(0,5).map(request=>{
      const title=approvalTitles.get(request.action)??'Pengajuan institusi';
      const proposal=request.action===proposalAction
        ?proposals.find(p=>p.id===request.subject&&p.payload===request.payload&&p.content?.verified):undefined;
      const eligible=institutionNames.filter((_,i)=>request.required&(1<<i));
      const recorded=institutionNames.filter((_,i)=>request.required&request.voted&(1<<i)).length;
      const threshold=approvalThreshold(request);
      return <li key={request.id}>
        <div className="overview-record">
          <strong>{proposal?.content?.title??title}</strong>
          {proposal&&<small>{title}</small>}
          <small>Berlaku sampai {deadlineFormat.format(request.expiry*1000)}</small>
          <References value={request.id} label="Referensi pengajuan"/>
        </div>
        <div className="overview-row-end">
          <span className="overview-count">{recorded} tercatat · minimum {threshold} dari {eligible.length}</span>
          <a href={'#approvals?request='+encodeURIComponent(request.id)}>Tinjau <ArrowRight size={15} aria-hidden="true"/></a>
        </div>
      </li>;
    })}
  </ul>;
}

function DistributionRows({records,user,getsName}:{records:DistributionView[];user:User;getsName:(kind:'school'|'distribution',value:string)=>string|undefined}) {
  if (!records.length) return <p className="overview-empty">{user.role==='SCHOOL'?'Tidak ada pengiriman yang menunggu konfirmasi.':'Belum ada distribusi pada daftar ini.'}</p>;
  return <ul className="overview-worklist">
    {records.slice(0,5).map(distribution=>{
      const {id,quantity,schoolId,state,anchoringMethod,settled}=distribution;
      const school=getsName('school',schoolId);
      const detail=state===1&&user.role==='SCHOOL'?{route:'receipt',label:'Konfirmasi penerimaan'}
        :state===2&&!anchoringMethod&&user.role==='SPPG'?{route:'evidence',label:'Kelola bukti'}
        :state===2&&anchoringMethod&&!settled&&user.role==='SPPG'?{route:'payment',label:'Buka pembayaran'}
        :{route:'distribution',label:'Lihat distribusi'};
      return <li key={id}>
        <div className="overview-record">
          <strong>{getsName('distribution',id)??(school?'Pengiriman ke '+school:'Pengiriman '+number.format(BigInt(quantity))+' porsi')}</strong>
          <small>{number.format(BigInt(quantity))} porsi{school?' · '+school:''}</small>
          <References value={id}/>
        </div>
        <div className="overview-row-end">
          <span className={'overview-count'+(state===3||state===4?' is-alert':'')}>{states[state]}</span>
          <a href={'#'+detail.route}>{detail.label} <ArrowRight size={15} aria-hidden="true"/></a>
        </div>
      </li>;
    })}
  </ul>;
}

function ProcurementRows({records,getsName}:{records:Workspace['procurements'];getsName:(key:string)=>string|undefined}) {
  if (!records.length) return <p className="overview-empty">Belum ada pengadaan untuk akun vendor ini.</p>;
  return <ul className="overview-worklist">
    {records.slice(0,5).map(({id,quantity,allocated})=><li key={id}>
      <div className="overview-record">
        <strong>{getsName(id)??('Pengadaan '+number.format(BigInt(quantity))+' porsi')}</strong>
        <small>{number.format(BigInt(allocated))} dari {number.format(BigInt(quantity))} porsi dialokasikan</small>
        <References value={id}/>
      </div>
      <div className="overview-row-end">
        <a href="#procurement">Lihat pengadaan <ArrowRight size={15} aria-hidden="true"/></a>
      </div>
    </li>)}
  </ul>;
}

export function RoleOverview({user,w}:{user:User;w:Workspace}) {
  const inst=user.institution?1<<(user.institution-1):0;
  const now=Date.now()/1000;
  const relevant=w.requests.filter(r=>inst&&(r.required&inst)!==0);
  const visibleWithoutVote=inst?w.requests.filter(r=>r.state===0&&!r.approved&&r.expiry>now&&!(r.required&inst)).length:0;
  const pending=relevant.filter(r=>r.state===0&&!r.approved&&r.expiry>now&&((r.voted|(r.rejected??0))&inst)===0)
    .sort((a,b)=>a.expiry-b.expiry);
  const policyRequest=w.requests.find(r=>r.action===proposalAction||r.action===registrationAction);
  const approverLabel=user.institution?institutionNames[user.institution-1]:undefined;
  const policyInstitutions=policyRequest
    ?institutionNames.filter((_,index)=>policyRequest.required&(1<<index)):institutionNames;
  const registeredSppg=w.entities.some(e=>e.active&&e.kind===1&&e.id.toLowerCase()===user.scope?.toLowerCase());
  const names=useResourceNames(!inst&&user.role!=='RESEARCH');
  const proposals=useQuery<ProposalList>({
    queryKey:['proposals',user.id], queryFn:()=>api('/proposals'),
    enabled:pending.some(r=>r.action===proposalAction),
  });
  const archive=useQuery<Archive>({
    queryKey:['research-home',user.id], queryFn:()=>api('/ui/research-archive'),
    enabled:user.role==='RESEARCH',staleTime:Infinity,retry:false,
  });

  const waiting=w.distributions.filter(d=>d.state===1);
  const disputed=w.distributions.filter(d=>d.state===3||d.state===4);
  const needsEvidence=w.distributions.filter(d=>d.state===2&&d.anchoringMethod===0);
  const anchored=w.distributions.filter(d=>d.anchoringMethod>0);
  const settled=w.distributions.filter(d=>d.settled);
  const totals=archive.data?.totals;
  const action:Action = inst ? {
    title:pending.length?number.format(pending.length)+' pengajuan perlu ditinjau':'Antrean Anda kosong',
    description:pending.length?'Buka pengajuan untuk memeriksa rincian dan persetujuan yang sudah tercatat.':visibleWithoutVote?'Ada pengajuan aktif yang tidak meminta persetujuan institusi Anda.':'Riwayat pengajuan tetap tersedia di Pusat Persetujuan.',
    route:pending.length?'approvals':'approvals?view=all',label:pending.length?'Buka antrean':'Lihat riwayat',icon:ShieldCheck,
  } : user.role==='SCHOOL' ? {
    title:waiting.length?number.format(waiting.length)+' pengiriman menunggu konfirmasi':'Tidak ada pengiriman yang menunggu',
    description:waiting.length?'Periksa jumlah porsi yang diterima sebelum menandatangani konfirmasi.':'Cek daftar distribusi untuk melihat pengiriman sebelumnya.',
    route:waiting.length?'receipt':'distribution',label:waiting.length?'Buka penerimaan':'Lihat distribusi',icon:ClipboardCheck,
  } : user.role==='AUDITOR' ? {
    title:'Telusuri catatan distribusi',description:'Cari peristiwa dan buka rujukan transaksi untuk pemeriksaan.',
    route:'audit',label:'Buka jejak audit',icon:SearchCheck,
  } : user.role==='INVESTIGATOR' ? {
    title:disputed.length?number.format(disputed.length)+' distribusi perlu peninjauan':'Tidak ada distribusi yang perlu ditinjau',
    description:'Buka daftar distribusi untuk melihat sengketa dan penolakan sekolah.',
    route:'distribution',label:'Buka distribusi',icon:SearchCheck,
  } : user.role==='RESEARCH' ? {
    title:'Hasil eksperimen tersimpan',description:'Bandingkan pengiriman individual dan Merkle batching dari arsip penelitian.',
    route:'research',label:'Buka Research Lab',icon:FlaskConical,
  } : user.role==='VENDOR' ? {
    title:'Pengadaan untuk vendor Anda',description:'Lihat jumlah porsi dan pengadaan yang tercatat untuk akun ini.',
    route:'procurement',label:'Buka pengadaan',icon:ShoppingBasket,
  } : !registeredSppg&&!w.truncated ? {
    title:'Daftarkan SPPG Anda',description:'Buka registrasi untuk mengajukan atau mengaktifkan lembaga sesuai status persetujuannya.',
    route:'registration',label:'Buka registrasi',icon:Building2,
  } : needsEvidence.length ? {
    title:number.format(needsEvidence.length)+' distribusi siap diperiksa buktinya',
    description:'Sekolah sudah mengonfirmasi. Periksa dokumen sebelum menambatkan bukti.',
    route:'evidence',label:'Kelola bukti',icon:PackageCheck,
  } : {
    title:w.procurements.length?'Lanjutkan distribusi':'Mulai dari pengadaan',
    description:w.procurements.length?'Buka daftar untuk melihat status pengiriman atau mencatat distribusi.':'Buka pengadaan untuk mengajukan kebutuhan dari vendor yang terdaftar.',
    route:w.procurements.length?'distribution':'procurement',label:w.procurements.length?'Buka distribusi':'Buka pengadaan',icon:CookingPot,
  };

  const records=user.role==='SCHOOL'?waiting:user.role==='INVESTIGATOR'?disputed:user.role==='SPPG'
    ? [...needsEvidence,...w.distributions.filter(d=>!needsEvidence.includes(d))] : w.distributions;
  const metrics:Array<[string,number|undefined]> = inst ? [
    ['Perlu tindakan Anda',pending.length], ['Disetujui institusi',relevant.filter(r=>(r.voted&inst)!==0).length],
    ['Pengajuan selesai',relevant.filter(r=>r.state===1).length],
  ] : user.role==='RESEARCH' ? [
    ['Run valid',totals?.validRuns], ['Kelompok berpasangan',totals?.pairedComparisonGroups],
    ['Record terukur',totals?.measuredRecords], ['Transaksi anchoring',totals?.measuredAnchoringTransactions],
  ] : user.role==='SCHOOL' ? [
    ['Menunggu penerimaan',waiting.length], ['Dikonfirmasi',w.distributions.filter(d=>d.state===2||d.state===5).length], ['Perlu peninjauan',disputed.length],
  ] : user.role==='AUDITOR'||user.role==='INVESTIGATOR' ? [
    ['Distribusi',w.distributions.length], ['Perlu peninjauan',disputed.length], ['Pembayaran selesai',settled.length],
  ] : user.role==='VENDOR' ? [
    ['Pengadaan terkait',w.procurements.length], ['Distribusi terkait',w.distributions.length], ['Menunggu sekolah',waiting.length],
  ] : [
    ['Pengadaan',w.procurements.length], ['Distribusi',w.distributions.length], ['Menunggu sekolah',waiting.length], ['Bukti tercatat',anchored.length],
  ];
  const journey=overviewJourney(user.role);
  const heroMode=inst?'approval':({
    SPPG:'operations', SCHOOL:'school', VENDOR:'vendor',
    AUDITOR:'audit', INVESTIGATOR:'investigation', RESEARCH:'research',
  } as Record<string,string>)[user.role];
  const queueTitle=inst?'Perlu persetujuan Anda'
    :user.role==='SCHOOL'?'Menunggu konfirmasi'
    :user.role==='INVESTIGATOR'?'Distribusi untuk ditinjau'
    :user.role==='RESEARCH'?'Cakupan arsip'
    :user.role==='VENDOR'?'Pengadaan dalam lingkup':'Distribusi dalam lingkup';

  return <div className="overview-desk" data-institution={inst?user.role.toLowerCase():undefined}>
    <section className="overview-hero" data-mode={heroMode} data-queue={inst?(pending.length?'pending':'clear'):undefined} aria-labelledby="overview-next">
      {!inst&&<OverviewLandscape/>}
      <div className="overview-hero-copy">
        <p className="overview-kicker"><action.icon size={15} aria-hidden="true"/>{approverLabel??(user.role==='RESEARCH'?'Arsip penelitian':'Langkah berikutnya')}</p>
        <h2 id="overview-next">{action.title}</h2>
        <p>{action.description}</p>
        <a className="overview-cta" href={'#'+action.route}>{action.label} <ArrowRight size={17} aria-hidden="true"/></a>
      </div>
      <OverviewHeroScene role={user.role} fallback={action.icon}/>
    </section>

    <WalletStatus key={user.id} user={user} compact/>

    {journey&&<section className="overview-journey" aria-labelledby="overview-journey">
      <h2 id="overview-journey">{journey.title}</h2>
      <ol data-size={journey.steps.length}>{journey.steps.map(({route,label,description,icon:Icon})=><li key={route}>
        <a href={'#'+route} data-next={route===action.route}>
          <Icon size={21} aria-hidden="true"/>
          <span>{label}</span>
          <ArrowRight className="overview-flow-arrow" size={14} aria-hidden="true"/>
          <small>{description}</small>
        </a>
      </li>)}</ol>
      {user.role==='SPPG'&&w.distributions.length>0&&<details className="overview-journey-details">
        <summary>Telusuri satu distribusi</summary>
        <PresentationJourney distributions={w.distributions} displayName={key=>resourceName(names.data?.names,'distribution',key)}/>
      </details>}
    </section>}

    <div className="overview-columns">
      <section className="overview-queue">
        <h2>{queueTitle}</h2>
        {inst?<ApprovalRows requests={pending} proposals={proposals.data?.proposals??[]}/>
          :user.role==='RESEARCH'?<div className="overview-archive">
            {archive.isError?<p role="alert">Arsip penelitian belum bisa dimuat.</p>:<p>Bandingkan hasil batch penuh, steady-state, dan overload di Research Lab.</p>}
            <a href="#research">Jelajahi hasil penelitian <ArrowRight size={15} aria-hidden="true"/></a>
          </div>
          :user.role==='VENDOR'?<ProcurementRows records={w.procurements} getsName={key=>resourceName(names.data?.names,'procurement',key)}/>
          :<DistributionRows records={records} user={user} getsName={(kind,key)=>resourceName(names.data?.names,kind,key)}/>}
      </section>

      <aside className="overview-side" aria-label="Ringkasan data dan pintasan">
        <section>
          <h2>{user.role==='RESEARCH'?'Angka dari arsip':'Dalam lingkup akun Anda'}</h2>
          <dl className="overview-stats">
            {metrics.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value===undefined?'—':number.format(value)}</dd></div>)}
          </dl>
          {user.role!=='RESEARCH'&&<small className="overview-as-of">Data per {deadlineFormat.format(new Date(w.asOf))}{w.truncated?' · daftar dibatasi':''}</small>}
        </section>
        {!!inst&&<section className="overview-policy">
          <h2>Registrasi dan proposal</h2>
          {policyRequest
            ?<strong>{approvalThreshold(policyRequest)} dari {policyInstitutions.length} persetujuan</strong>
            :<small>Jumlah persetujuan minimum tampil pada setiap pengajuan.</small>}
          <ul>{policyInstitutions.map(name=><li key={name}><Building2 size={14} aria-hidden="true"/>{name}</li>)}</ul>
        </section>}
        {user.role==='SPPG'&&<section>
          <h2>Pintasan</h2>
          <ul className="overview-shortcuts">
            <li><a href="#registration"><Building2 size={17} aria-hidden="true"/>Registrasi lembaga<ArrowRight size={15} aria-hidden="true"/></a></li>
            <li><a href="#verification"><SearchCheck size={17} aria-hidden="true"/>Verifikasi bukti<ArrowRight size={15} aria-hidden="true"/></a></li>
          </ul>
        </section>}
      </aside>
    </div>
  </div>;
}
