import {DeliveryMotion,LoadingRoute} from './LoadingRoute';
import {useEffect,useRef,useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {ArrowDown, ArrowLeft, ArrowUpRight, Check, ChevronDown, Download, Landmark, Layers3, RefreshCw, RotateCcw, Sparkles, School, CookingPot, ClipboardCheck, Truck, UserRound, WalletCards} from 'lucide-react';
import {api,download,explain} from './api';
import {Logo} from './Logo';
import {PublicCity} from './PublicCity';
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
 {key:'expenditure',label:'Terpakai',description:'Nilai pembayaran simulasi yang sudah diselesaikan.'},
 {key:'reserved',label:'Direservasi',description:'Anggaran yang sudah dialokasikan untuk pengadaan dan belum diselesaikan.'},
 {key:'remaining',label:'Tersedia',description:'Sisa anggaran setelah pengeluaran dan reservasi dikurangi.'},
] as const;

function Budget({data}:{data:Summary}){
 const [selected,setSelected]=useState(0);
 const item=budgetItems[selected];
 const total=BigInt(data.allocation);
 return <section className="public-panel" aria-labelledby="public-budget-title" id="public-budget" tabIndex={-1}>
  <div className="public-panel-title"><Landmark size={21}/><h2 id="public-budget-title">Komposisi anggaran</h2></div>
  <p className="public-unit">{format(total)} unit simulasi dialokasikan</p>
  {total>0n?<div className="public-budget-track" aria-hidden="true">{budgetItems.map((entry,index)=><span key={entry.key} className={'budget-swatch swatch-'+index} style={{flexBasis:percent(BigInt(data[entry.key]),total)+'%',opacity:selected===index?1:0.55}}/>)}</div>:<p>Belum ada alokasi anggaran.</p>}
  <div className="public-choices" aria-label="Kategori anggaran">{budgetItems.map((entry,index)=>
   <button key={entry.key} type="button" aria-pressed={selected===index} onClick={()=>setSelected(index)}>
    <span className={'public-dot swatch-'+index}/><span>{entry.label}</span><strong>{format(data[entry.key])}</strong>
   </button>
  )}</div>
  <div className="public-insight" aria-live="polite"><strong>{item.label} · {asPercent(percent(BigInt(data[item.key]),total))}</strong><p>{item.description}</p></div>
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
  {label:'Pembayaran selesai',count:settled,description:'Distribusi dengan pembayaran simulasi yang sudah diselesaikan.'},
  {label:'Penerimaan dikonfirmasi',count:confirmed,description:'Sekolah sudah mengonfirmasi penerimaan. Pembayaran simulasi belum selesai.'},
  {label:'Status lainnya',count:Math.max(0,recorded-confirmed-settled),description:'Distribusi dengan status lain, seperti baru tercatat, ditolak, atau dalam sengketa.'},
 ];
 return <section className="public-panel" aria-labelledby="public-distribution-title" id="public-distribution" tabIndex={-1}>
  <div className="public-panel-title"><Truck size={21}/><h2 id="public-distribution-title">Status distribusi</h2></div>
  <p className="public-unit">{format(recorded)} distribusi tercatat</p>
  <div className="public-choices public-distribution-choices" aria-label="Kategori distribusi">{rows.map((row,index)=>
   <button key={row.label} type="button" aria-pressed={selected===index} onClick={()=>onSelect(index)}>
    <span>{row.label}</span><strong>{format(row.count)}</strong>
    <span className="public-mini-track" aria-hidden="true"><span className={'swatch-'+index} style={{width:(recorded?100*row.count/recorded:0)+'%'}}/></span>
   </button>
  )}</div>
  <div className="public-insight" aria-live="polite" id="public-distribution-detail"><strong>{rows[selected].label} ({format(rows[selected].count)})</strong><p>{rows[selected].description}</p></div>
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
  {label:'Alokasi anggaran',value:data.allocation,unit:'unit simulasi',icon:Landmark},
  {label:'Pengeluaran',value:data.expenditure,unit:'unit simulasi',icon:WalletCards},
  {label:'Anggaran tersedia',value:data.remaining,unit:'unit simulasi',icon:Layers3},
 ]:[];
 return <div className="public-portal">
  <header className="public-masthead"><div className="public-frame public-topline"><Logo compact/><button type="button" className="public-exit" onClick={onExit}>{exitLabel==='Masuk'?<UserRound size={16}/>:<ArrowLeft size={16}/>}{exitLabel}</button></div></header>
  <main className="public-frame public-main">

   <div className="public-hero"><PublicCity replay={replay}/>
    <div className="public-hero-copy"><span className="public-pill"><span/>Simulasi akademik</span><h1 ref={heading} tabIndex={-1}>Transparansi publik</h1><p>Ikuti catatan pengiriman, penerimaan sekolah, dan pembayaran simulasi.</p>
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
    <div className="public-metrics" aria-label="Ringkasan angka">{metrics.map(({label,value,unit,icon:Icon})=><div className="public-metric" key={label}><Icon size={19}/><span>{label}</span><strong>{format(value)}</strong><small>{unit}</small></div>)}</div>
    <div className="public-panels"><Distribution data={data} selected={selectedStatus} onSelect={setSelectedStatus}/><Budget data={data}/></div>
    <details className="public-about"><summary>Tentang data publik <ChevronDown size={17}/></summary><p>Anggaran ditampilkan dalam unit simulasi. Angka porsi dan pengiriman berasal dari catatan distribusi, sedangkan status penerimaan berasal dari konfirmasi sekolah.</p></details>
   </>}
  </main>
  <footer className="public-frame public-footer"><span>SPPG-Chain</span><button type="button" onClick={()=>window.scrollTo({top:0})}>Kembali ke atas <ArrowUpRight size={15}/></button></footer>
 </div>;
}
