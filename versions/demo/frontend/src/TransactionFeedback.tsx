import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {CheckCircle2,ExternalLink,Layers3,MapPin,TriangleAlert,X} from 'lucide-react';
import {ApiError,explain} from './api';
import {TruckIllustration} from './TruckIllustration';
import './transaction-feedback.css';

type TransactionPhase = 'wallet'|'chain'|'evidence';
type Confirmation = {hash:string;blockNumber?:number|string};
type Failure = {title:string;message:string;next:string;code?:string;requestId?:string};
type Feedback = {confirmation:Confirmation;failure?:never}|{failure:Failure;confirmation?:never};

export function transactionPhase(notice:string):TransactionPhase|null {
 if(notice==='Menunggu tanda tangan wallet')return 'wallet';
 if(notice==='Menyimpan bukti bertanda tangan')return 'evidence';
 if(/^(Mengirim payload bertanda tangan|Menunggu konfirmasi|Terkirim; menunggu konfirmasi|Konfirmasi sedang diproses|Memeriksa signed transaction)/.test(notice))return 'chain';
 return null;
}

export function announceTransactionFailure(error:unknown,notice:string){
 const apiError=error instanceof ApiError?error:undefined;
 const phase=transactionPhase(notice);
 const beforeWallet=notice==='Memvalidasi izin dan simulasi kontrak'||apiError?.code==='SPPG_SCOPE';
 if(!phase&&!beforeWallet)return;
 const failure:Failure={
  title:beforeWallet?'Transaksi belum dikirim':'Transaksi belum selesai',
  message:explain(error),
  next:apiError?.code==='SPPG_SCOPE'
   ?'Gunakan SPPG yang tercantum di formulir. Jika ingin memakai SPPG lain, terapkan lingkupnya di Scope akun aplikasi terlebih dahulu.'
   :beforeWallet?'Periksa isian dan status wallet atau persetujuan, lalu coba kembali.'
   :phase==='evidence'?'Periksa status bukti sebelum mencoba menyimpan ulang.'
   :'Jika MetaMask sempat mengirim transaksi, periksa status transaksi sebelumnya di aplikasi sebelum mencoba lagi.',
  code:apiError?.code,
  requestId:apiError?.requestId,
 };
 window.dispatchEvent(new CustomEvent<Failure>('sppg:transaction-failed',{detail:failure}));
}

const phases:Record<TransactionPhase,{title:string;description:string}>={
 wallet:{title:'Menunggu konfirmasi MetaMask',description:'Buka MetaMask, tinjau permintaan, lalu konfirmasi atau tolak di sana.'},
 chain:{title:'Menunggu konfirmasi blockchain',description:'Aplikasi sedang memeriksa hasil transaksi. Tunggu sebelum mencoba lagi.'},
 evidence:{title:'Menyimpan bukti',description:'Tanda tangan diterima. Aplikasi sedang menyimpan bukti.'},
};

function DeliveryScene({arrived=false,blocked=false}:{arrived?:boolean;blocked?:boolean}){
 return <div className="transaction-truck-scene" data-arrived={arrived} data-blocked={blocked} aria-hidden="true">
  <span className="transaction-sun"/>
  <span className="transaction-clouds"/>
  <span className="transaction-hills"/>
  <span className="transaction-roadside"/>
  <span className="transaction-stop"><i/>{blocked?<TriangleAlert size={21}/>:arrived?<CheckCircle2 size={21}/>:<MapPin size={19}/>}</span>
  <span className="transaction-road"/>
  <TruckIllustration/>
 </div>;
}

export function TransactionLoading({phase}:{phase:TransactionPhase}){
 const {title,description}=phases[phase];
 return createPortal(<div className="transaction-loading-overlay">
  <div className="transaction-loading-card" role="status" aria-atomic="true">
   <DeliveryScene/>
   <strong>{title}</strong>
   <p>{description}</p>
  </div>
 </div>,document.body);
}

export function TransactionFeedback(){
 const [result,setResult]=useState<Feedback|null>(null);
 const failure=result?.failure;
 const confirmation=result?.confirmation;
 const dialog=useRef<HTMLDialogElement>(null);
 const lastHash=useRef('');

 useEffect(()=>{
  function confirmed(event:Event){
   const value=(event as CustomEvent<Confirmation>).detail;
   if(!/^0x[0-9a-f]{64}$/i.test(value?.hash||'')||lastHash.current===value.hash)return;
   lastHash.current=value.hash;
   setResult({confirmation:value});
  }
  function failed(event:Event){setResult({failure:(event as CustomEvent<Failure>).detail});}
  window.addEventListener('sppg:confirmed',confirmed);
  window.addEventListener('sppg:transaction-failed',failed);
  return()=>{
   window.removeEventListener('sppg:confirmed',confirmed);
   window.removeEventListener('sppg:transaction-failed',failed);
  };
 },[]);

 useEffect(()=>{
  if(result&&!dialog.current?.open)dialog.current?.showModal();
 },[result]);

 function close(){
  dialog.current?.close();
  setResult(null);
 }

 return <dialog ref={dialog} className="success-dialog transaction-success" data-outcome={failure?'failed':'confirmed'} aria-labelledby="transaction-success-title" aria-describedby="transaction-feedback-description" onCancel={event=>{event.preventDefault();close();}}>
  <div className="transaction-success-banner">
   <button type="button" className="copy dialog-close" aria-label="Tutup hasil transaksi" onClick={close}><X size={20}/></button>
   <div className="transaction-success-title-row">
    <span className="success-seal" aria-hidden="true">{failure?<TriangleAlert size={24}/>:<CheckCircle2 size={26}/>}</span>
    <h2 id="transaction-success-title">{failure?.title||'Transaksi berhasil dikonfirmasi'}</h2>
   </div>
   <DeliveryScene arrived blocked={!!failure}/>
  </div>
  <div className="transaction-success-body">
   <p id="transaction-feedback-description">{failure?.message||'Transaksi tercatat di blockchain.'}</p>
   {confirmation&&<>
    {confirmation.blockNumber!=null&&<div className="success-block"><span><Layers3 size={17} aria-hidden="true"/> Blok pencatatan</span><strong>{confirmation.blockNumber}</strong></div>}
    <details><summary>Lihat referensi transaksi</summary><code>{confirmation.hash}</code></details>
   </>}
   {failure&&<>
    <div className="transaction-failure-guide"><strong>Langkah berikutnya</strong><p>{failure.next}</p></div>
    {(failure.code||failure.requestId)&&<details><summary>Lihat referensi kesalahan</summary>{failure.code&&<code>Kode: {failure.code}</code>}{failure.requestId&&<code>ID permintaan: {failure.requestId}</code>}</details>}
   </>}
   <div className="section-actions">
    {!failure&&<button type="button" className="secondary" onClick={()=>{close();location.hash='overview';}}>Ke ringkasan <ExternalLink size={15} aria-hidden="true"/></button>}
    <button type="button" onClick={close} autoFocus>{failure?'Kembali ke formulir':'Selesai'}</button>
   </div>
  </div>
 </dialog>;
}
