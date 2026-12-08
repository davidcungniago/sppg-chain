import {DeliveryMotion,LoadingRoute} from './LoadingRoute';
import {useEffect,useRef,useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {ArrowDown, ArrowLeft, ArrowUpRight, Check, CheckCircle2, ChevronDown, Download, Landmark, Layers3, RefreshCw, RotateCcw, Sparkles, School, CookingPot, ClipboardCheck, Truck, UserRound, WalletCards} from 'lucide-react';
import {api,download,explain} from './api';
import {Logo} from './Logo';
import {PublicCity} from './PublicCity';
import {TruckIllustration} from './TruckIllustration';
import './public-card-scenes.css';
import './public-dashboard.css';
import './public-city.css';

interface Summary {
 asOfBlock:number;
 allocation:string;
 expenditure:string;
 reserved:string;
 remaining:string;
 distributionQuantity:string;
 transactionStatus:{recorded:number;confirmed:number;settled:number};
}

const format=(value:string|number|bigint)=>BigInt(value).toLocaleString('id-ID');
const percent=(part:bigint,total:bigint)=>total>0n?Number(part*100000000n/total)/1000000:0;
const asPercent=(value:number)=>value.toLocaleString('id-ID',{maximumFractionDigits:2})+'%';
const budgetItems=[
 {key:'expenditure',label:'Terpakai',tone:'coral',icon:WalletCards,description:'Nilai pembayaran simulasi yang sudah diselesaikan.'},
 {key:'reserved',label:'Direservasi',tone:'gold',icon:ClipboardCheck,description:'Anggaran yang sudah dialokasikan untuk pengadaan dan belum diselesaikan.'},
 {key:'remaining',label:'Tersedia',tone:'green',icon:Layers3,description:'Sisa anggaran setelah pengeluaran dan reservasi dikurangi.'},
] as const;

function DistributionCardScene(){
 const visual=useRef<HTMLSpanElement>(null);
 useEffect(()=>{
  const element=visual.current;
  if(!element||typeof IntersectionObserver==='undefined')return;
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){
    element.dataset.visible='true';
    observer.disconnect();
   }
  },{threshold:.2});
  observer.observe(element);
  return ()=>observer.disconnect();
 },[]);
 return <span ref={visual} className="public-distribution-scene" aria-hidden="true">
  <span className="public-scene-sun"/>
  <span className="public-scene-horizon"/>
  <span className="public-scene-ground"/>
  <span className="transaction-road"/>
  <span className="public-scene-school"><School size={18} strokeWidth={1.6}/></span>
  <TruckIllustration/>
 </span>;
}

function BudgetArtwork({kind}:{kind:'allocation'|'spending'|'available'|'composition'}){
 return <span className="public-budget-art" data-art={kind} aria-hidden="true">
  <span className="public-budget-art-back"/>
  <span className="public-budget-art-front"/>
  <span className="public-budget-art-detail"/>
 </span>;
}

function Budget({data}:{data:Summary}){
 const [selected,setSelected]=useState(0);
 const item=budgetItems[selected];
 const total=BigInt(data.allocation);
 const spent=percent(BigInt(data.expenditure),total);
 const committed=percent(BigInt(data.expenditure)+BigInt(data.reserved),total);
 const selectedPercent=asPercent(percent(BigInt(data[item.key]),total));
 const ring=total>0n?{backgroundImage:
  `conic-gradient(var(--budget-spent) 0 ${spent}%, var(--budget-reserved) ${spent}% ${committed}%, var(--budget-available) ${committed}% 100%)`
 }:undefined;

 return <section className="public-panel" data-panel="budget" aria-labelledby="public-budget-title" id="public-budget" tabIndex={-1}>
  <div className="public-panel-heading">
   <span className="public-panel-icon"><Landmark size={22} aria-hidden="true"/></span>
   <div><h2 id="public-budget-title">Komposisi anggaran</h2><p className="public-unit">{format(total)} Rupiah simulasi dialokasikan</p></div>
   <BudgetArtwork kind="composition"/>
  </div>
  <div className="public-budget-breakdown">
   <div className="public-budget-visual">
    <div className="public-budget-ring" style={ring} data-empty={total===0n} aria-hidden="true">
     <div className="public-budget-center">{total>0n?<><strong>{selectedPercent}</strong><small>{item.label}</small></>:<Landmark size={30} strokeWidth={1.45}/>}</div>
    </div>
    {total===0n&&<p>Belum ada alokasi anggaran.</p>}
   </div>
   <div className="public-choices public-budget-choices" role="group" aria-label="Kategori anggaran">{budgetItems.map((entry,index)=>
    <button key={entry.key} type="button" data-tone={entry.tone} aria-pressed={selected===index} onClick={()=>setSelected(index)}>
     <span className="public-choice-icon"><entry.icon size={16} aria-hidden="true"/></span><span>{entry.label}</span><strong>{format(data[entry.key])}</strong>
    </button>
   )}</div>
  </div>
  <div className="public-insight" data-tone={item.tone} aria-live="polite"><strong>{item.label}{total>0n&&<> <span aria-hidden="true">&middot;</span> {selectedPercent}</>}</strong><p>{item.description}</p></div>
 </section>;
}

const stops=[
 {label:'Dapur SPPG',icon:CookingPot,className:'delivery-kitchen'},
 {label:'Sekolah',icon:School,className:'delivery-school'},
 {label:'Catatan pembayaran',icon:ClipboardCheck,className:'delivery-ledger'},
] as const;

function DeliveryScene({selected,onSelect,replay,onReplay}:{selected:number;onSelect:(status:number)=>void;replay:number;onReplay:()=>void}){
 const [showEgg,setShowEgg]=useState(false);
 return <figure className="delivery-scene">
  <div className="delivery-landscape" aria-label="Tahapan perjalanan distribusi">
   <div className="delivery-path" aria-hidden="true"/>
   <div className="delivery-stops">
    {stops.map(({label,icon:Icon,className},index)=>{
     const status=2-index;
     return <button key={label} type="button" className={'delivery-stop '+className} aria-pressed={selected===status} onClick={()=>onSelect(status)} aria-controls="public-distribution-detail">
      <span className="delivery-building"><Icon size={27} strokeWidth={1.5}/></span>
      <span className="delivery-stop-label">{label}</span>
     </button>;
    })}
   </div>
   <div key={replay} className="delivery-traveler" aria-hidden="true">
    <img className="delivery-walking" src="/images/mbg-guide-left.png" alt="" draggable={false}/>
    <img className="delivery-standing" src="/images/mbg-guide.png" alt="" draggable={false}/>
   </div>
  </div>
  <figcaption>
   <span>Ilustrasi alur distribusi</span>
   <div className="delivery-scene-actions">
    <button type="button" className="delivery-secret" aria-label="Temukan kejutan kota" aria-expanded={showEgg} aria-controls="delivery-secret-message" onClick={()=>setShowEgg(open=>!open)}><Sparkles size={15}/></button>
    <button type="button" className="delivery-replay" onClick={onReplay}><RotateCcw size={15}/> Putar ulang</button>
   </div>
  </figcaption>
  <div className="delivery-secret-slot" id="delivery-secret-message" aria-live="polite">
   {showEgg&&<div className="delivery-secret-message"><Sparkles size={16}/> Nampan sudah sampai. Ada yang mau tambah satu porsi?</div>}
  </div>
 </figure>;
}

function Distribution({data,selected,onSelect}:{data:Summary;selected:number;onSelect:(status:number)=>void}){
 const {recorded,confirmed,settled}=data.transactionStatus;
 const rows=[
  {label:'Pembayaran selesai',count:settled,tone:'green',icon:WalletCards,description:'Distribusi dengan pembayaran simulasi yang sudah diselesaikan.'},
  {label:'Penerimaan dikonfirmasi',count:confirmed,tone:'blue',icon:CheckCircle2,description:'Sekolah sudah mengonfirmasi penerimaan. Pembayaran simulasi belum selesai.'},
  {label:'Status lainnya',count:Math.max(0,recorded-confirmed-settled),tone:'gold',icon:Truck,description:'Distribusi dengan status lain, seperti baru tercatat, ditolak, atau dalam sengketa.'},
 ];
 const active=rows[selected];
 return <section className="public-panel" data-panel="distribution" aria-labelledby="public-distribution-title" id="public-distribution" tabIndex={-1}>
  <div className="public-panel-heading">
   <DistributionCardScene/>
   <span className="public-panel-icon"><Truck size={22} aria-hidden="true"/></span>
   <div><h2 id="public-distribution-title">Status distribusi</h2><p className="public-unit">{format(recorded)} distribusi tercatat</p></div>
  </div>
  {recorded===0&&<div className="public-distribution-empty" aria-hidden="true">
   <span><CookingPot size={22} strokeWidth={1.6}/></span>
   <i/>
   <span><Truck size={25} strokeWidth={1.6}/></span>
   <i/>
   <span><School size={22} strokeWidth={1.6}/></span>
  </div>}
  <div className="public-choices public-distribution-choices" role="group" aria-label="Kategori distribusi">{rows.map((row,index)=>
   <button key={row.label} type="button" data-tone={row.tone} aria-pressed={selected===index} onClick={()=>onSelect(index)}>
    <span className="public-choice-icon"><row.icon size={17} aria-hidden="true"/></span>
    <span>{row.label}</span><strong>{format(row.count)}</strong>
    <span className="public-mini-track" aria-hidden="true"><span style={{width:(recorded?100*row.count/recorded:0)+'%'}}/></span>
   </button>
  )}</div>
  <div className="public-insight" data-tone={active.tone} aria-live="polite" id="public-distribution-detail">
   <strong>{recorded===0?'Belum ada distribusi tercatat':active.label+' ('+format(active.count)+')'}</strong>
   <p>{recorded===0&&<>{active.label} <span aria-hidden="true">&middot;</span> </>}{active.description}</p>
  </div>
 </section>;
}

function openPublicSection(sectionId:string) {
 const section=document.getElementById(sectionId);
 section?.focus({preventScroll:true});
 section?.scrollIntoView({block:'start'});
}

export function PublicSummary({onExit,exitLabel='Masuk'}:{onExit:()=>void;exitLabel?:string}){
 const q=useQuery({queryKey:['public'],queryFn:()=>api<Summary>('/public/summary'),staleTime:15000});
 const data=q.data;
 const [selectedStatus,setSelectedStatus]=useState(1);
 const [replay,setReplay]=useState(0);
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{
  window.scrollTo({top:0,behavior:'instant'});
  heading.current?.focus({preventScroll:true});
 },[]);
 const metrics=data?[
  {label:'Alokasi anggaran',value:data.allocation,tone:'gold',art:'allocation' as const,icon:Landmark},
  {label:'Pengeluaran',value:data.expenditure,tone:'coral',art:'spending' as const,icon:WalletCards},
  {label:'Anggaran tersedia',value:data.remaining,tone:'green',art:'available' as const,icon:Layers3},
 ]:[];
 return <div className="public-portal">
  <header className="public-masthead"><div className="public-frame public-topline"><Logo compact/><button type="button" className="public-exit" onClick={onExit}>{exitLabel==='Masuk'?<UserRound size={16}/>:<ArrowLeft size={16}/>}{exitLabel}</button></div></header>
  <main className="public-frame public-main">

   <div className="public-hero"><PublicCity replay={replay}/>
    <div className="public-hero-copy"><span className="public-pill"><span/>Simulasi akademik</span><h1 ref={heading} tabIndex={-1}><span>Public</span>{' '}Dashboard</h1><p>Ikuti catatan pengiriman, penerimaan sekolah, dan pembayaran simulasi.</p>
     {data&&<p className="public-lead-number"><strong>{format(data.distributionQuantity)}</strong> <span>porsi tercatat<br/><small>dari {format(data.transactionStatus.recorded)} pengiriman</small></span></p>}
     {data&&<div className="public-hero-actions"><button type="button" onClick={()=>openPublicSection('public-overview-flow')}>Lihat ringkasan <ArrowDown size={16}/></button><button type="button" className="public-export" onClick={()=>download('sppg-ringkasan-publik.json',data)}><Download size={16}/> Unduh data</button></div>}
    </div>
    {data&&<DeliveryScene selected={selectedStatus} onSelect={setSelectedStatus} replay={replay} onReplay={()=>setReplay(value=>value+1)}/>}
   </div>
   <div className="public-snapshot">
    {q.isPending?<LoadingRoute compact label="Memuat ringkasan publik…"/>:<div role="status">{data?<><Check size={16}/> Data hingga blok <strong>{format(data.asOfBlock)}</strong></>:'Ringkasan belum tersedia.'}</div>}
    <button type="button" onClick={()=>void q.refetch()} disabled={q.isFetching}>{q.isFetching?<DeliveryMotion/>:<RefreshCw size={16}/>}{q.isFetching?'Memuat…':'Perbarui data'}</button>
   </div>
   {q.isError&&<p className="public-error" role="alert">{data?'Pembaruan gagal. Data sebelumnya masih ditampilkan.':explain(q.error)}</p>}
   {data&&<>
    <nav className="public-overview-flow" id="public-overview-flow" aria-label="Ringkasan publik" tabIndex={-1}>
      <span>Ringkasan publik</span>
      <button type="button" onClick={()=>openPublicSection('public-distribution')}><Truck size={17} aria-hidden="true"/> Status distribusi <ArrowDown size={15} aria-hidden="true"/></button>
      <button type="button" onClick={()=>openPublicSection('public-budget')}><Landmark size={17} aria-hidden="true"/> Komposisi anggaran <ArrowDown size={15} aria-hidden="true"/></button>
    </nav>
    <dl className="public-metrics" aria-label="Ringkasan anggaran">{metrics.map(({label,value,tone,art,icon:Icon})=>{
     const amount=format(value);
     return <div className="public-metric" data-tone={tone} data-long={amount.length>12} key={label}>
      <dt><span className="public-metric-icon"><Icon size={21} aria-hidden="true"/></span>{label}</dt>
      <dd><strong>{amount}</strong><small>Rupiah simulasi</small></dd>
      <BudgetArtwork kind={art}/>
     </div>;
    })}</dl>
    <div className="public-panels"><Distribution data={data} selected={selectedStatus} onSelect={setSelectedStatus}/><Budget data={data}/></div>
    <details className="public-about"><summary>Tentang data publik <ChevronDown size={17}/></summary><p>Anggaran ditampilkan dalam Rupiah simulasi. Angka porsi dan pengiriman berasal dari catatan distribusi, sedangkan status penerimaan berasal dari konfirmasi sekolah.</p></details>
   </>}
  </main>
  <footer className="public-frame public-footer"><span>SPPG-Chain</span><button type="button" onClick={()=>window.scrollTo({top:0})}>Kembali ke atas <ArrowUpRight size={15}/></button></footer>
 </div>;
}
