import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {CheckCircle2,CookingPot,ExternalLink,Layers3,MapPin,X} from 'lucide-react';
import './transaction-feedback.css';

type TransactionPhase = 'wallet'|'chain'|'evidence';
type Confirmation = {hash:string;blockNumber?:number|string};

export function transactionPhase(notice:string):TransactionPhase|null {
 if(notice==='Menunggu tanda tangan wallet')return 'wallet';
 if(notice==='Menyimpan bukti bertanda tangan')return 'evidence';
 if(/^(Mengirim payload bertanda tangan|Menunggu konfirmasi|Terkirim; menunggu konfirmasi|Konfirmasi sedang diproses|Memeriksa signed transaction)/.test(notice))return 'chain';
 return null;
}

const phases:Record<TransactionPhase,{title:string;description:string}>={
 wallet:{title:'Menunggu konfirmasi MetaMask',description:'Buka MetaMask, tinjau permintaan, lalu konfirmasi atau tolak di sana.'},
 chain:{title:'Menunggu konfirmasi blockchain',description:'Aplikasi sedang memeriksa hasil transaksi. Tunggu sebelum mencoba lagi.'},
 evidence:{title:'Menyimpan bukti',description:'Tanda tangan diterima. Aplikasi sedang menyimpan bukti.'},
};

function DeliveryScene({arrived=false}:{arrived?:boolean}){
 return <div className="transaction-truck-scene" data-arrived={arrived} aria-hidden="true">
  <span className="transaction-sun"/>
  <span className="transaction-clouds"/>
  <span className="transaction-hills"/>
  <span className="transaction-roadside"/>
  <span className="transaction-stop"><i/>{arrived?<CheckCircle2 size={21}/>:<MapPin size={19}/>}</span>
  <span className="transaction-road"/>
  <span className="transaction-truck">
   <span className="transaction-truck-body">
    <span className="transaction-truck-cargo"><CookingPot strokeWidth={1.55}/><b>MBG</b></span>
    <span className="transaction-truck-cab"><i/></span>
   </span>
   <span className="transaction-wheel rear"/>
   <span className="transaction-wheel front"/>
  </span>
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
 const [result,setResult]=useState<Confirmation|null>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 const lastHash=useRef('');

 useEffect(()=>{
  function confirmed(event:Event){
   const value=(event as CustomEvent<Confirmation>).detail;
   if(!/^0x[0-9a-f]{64}$/i.test(value?.hash||'')||lastHash.current===value.hash)return;
   lastHash.current=value.hash;
   setResult(value);
  }
  window.addEventListener('sppg:confirmed',confirmed);
  return()=>window.removeEventListener('sppg:confirmed',confirmed);
 },[]);

 useEffect(()=>{
  if(result&&!dialog.current?.open)dialog.current?.showModal();
 },[result]);

 function close(){
  dialog.current?.close();
  setResult(null);
 }

 return <dialog ref={dialog} className="success-dialog transaction-success" aria-labelledby="transaction-success-title" onCancel={event=>{event.preventDefault();close();}}>
  <div className="transaction-success-banner">
   <button type="button" className="copy dialog-close" aria-label="Tutup konfirmasi transaksi" onClick={close}><X size={20}/></button>
   <div className="transaction-success-title-row">
    <span className="success-seal" aria-hidden="true"><CheckCircle2 size={26}/></span>
    <h2 id="transaction-success-title">Transaksi berhasil dikonfirmasi</h2>
   </div>
   <DeliveryScene arrived/>
  </div>
  <div className="transaction-success-body">
   <p>Transaksi tercatat di blockchain.</p>
   {result&&<>
    {result.blockNumber!=null&&<div className="success-block"><span><Layers3 size={17} aria-hidden="true"/> Blok pencatatan</span><strong>{result.blockNumber}</strong></div>}
    <details><summary>Lihat referensi transaksi</summary><code>{result.hash}</code></details>
   </>}
   <div className="section-actions">
    <button type="button" className="secondary" onClick={()=>{close();location.hash='overview';}}>Ke ringkasan <ExternalLink size={15} aria-hidden="true"/></button>
    <button type="button" onClick={close} autoFocus>Selesai</button>
   </div>
  </div>
 </dialog>;
}
