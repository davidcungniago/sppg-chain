import {useEffect,useRef,useState} from 'react';
import {CheckCircle2,X,ExternalLink} from 'lucide-react';
export function TransactionFeedback(){
 const [result,setResult]=useState<any>(null);const dialog=useRef<HTMLDialogElement>(null),lastHash=useRef('');
 useEffect(()=>{const confirmed=(event:Event)=>{const value=(event as CustomEvent).detail;if(!/^0x[0-9a-f]{64}$/i.test(value?.hash||'')||lastHash.current===value.hash)return;lastHash.current=value.hash;setResult(value);};window.addEventListener('sppg:confirmed',confirmed);return()=>window.removeEventListener('sppg:confirmed',confirmed);},[]);
 useEffect(()=>{if(result&&!dialog.current?.open)dialog.current?.showModal();},[result]);
 function close(){dialog.current?.close();setResult(null);}
 return <dialog ref={dialog} className="success-dialog" aria-labelledby="transaction-success-title" onCancel={event=>{event.preventDefault();close();}}><button type="button" className="copy dialog-close" aria-label="Tutup konfirmasi transaksi" onClick={close}><X size={20}/></button><span className="success-seal"><CheckCircle2 size={34}/></span><p className="eyebrow">KONFIRMASI BLOCKCHAIN</p><h2 id="transaction-success-title">Transaksi berhasil dikonfirmasi</h2><p>Perubahan sudah tercatat. Anda dapat melanjutkan ke tahap berikutnya.</p>{result&&<><div className="success-block">Blok pencatatan <strong>{result.blockNumber}</strong></div><details><summary>Lihat referensi transaksi</summary><code>{result.hash}</code></details></>}<div className="section-actions"><button type="button" className="secondary" onClick={()=>{close();location.hash='overview';}}>Ke ringkasan <ExternalLink size={15}/></button><button type="button" onClick={close} autoFocus>Selesai</button></div></dialog>;
}
