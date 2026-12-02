import {useEffect,useState} from 'react';
import QRCode from 'qrcode';
import {api,User,Workspace} from './api';
import {relay,signer} from './wallet';
import {Camera} from './Camera';
import {ReceiptReview,reviewReceiptToken} from './ReceiptReview';
import {SectionIntro,StatePanel} from './DashboardUI';

const short=(value:string)=>value.length>22?value.slice(0,10)+'…'+value.slice(-8):value;
export function ReceiptPage({user,w,act,busy,progress}:{user:User;w:Workspace;act:(f:()=>Promise<unknown>)=>Promise<void>;busy:boolean;progress:(s:string)=>void}){
 const [selected,setSelected]=useState(''),[qr,setQr]=useState(''),[qrImage,setQrImage]=useState(''),[received,setReceived]=useState(''),[accepted,setAccepted]=useState(true),[receiptNow,setReceiptNow]=useState(Date.now());
 useEffect(()=>{if(qr&&user.role==='SPPG')QRCode.toDataURL(qr,{width:300,errorCorrectionLevel:'M'}).then(setQrImage).catch(()=>setQrImage(''));else setQrImage('');},[qr,user.role]);
 useEffect(()=>{if(!qr)return;setReceiptNow(Date.now());const timer=setInterval(()=>setReceiptNow(Date.now()),10000);return()=>clearInterval(timer);},[qr]);
 const review=reviewReceiptToken(qr,user.scope,w.distributions,receiptNow);
 const quantityValid=received===''||/^[0-9]+$/.test(received);
 const pending=w.distributions.filter(d=>d.state===1);
 return <section><SectionIntro eyebrow="PENERIMAAN SEKOLAH" title={user.role==='SCHOOL'?'Konfirmasi penerimaan':'Terbitkan token pengiriman'} description="Token QR berlaku lima menit. Sekolah tujuan dan wallet yang berwenang tetap harus memeriksa serta menandatangani receipt."/>
  <div className="receipt-flow">
   {user.role==='SPPG'&&<div className="flow-step"><div className="flow-step-heading"><span>1</span><h3>Pilih pengiriman</h3></div>{pending.length?<><label>Distribusi menunggu penerimaan<select value={selected} onChange={e=>{setSelected(e.target.value);setQr('');}}><option value="">Pilih distribusi tercatat</option>{pending.map(d=><option key={d.id} value={d.id}>{short(d.id)} · {d.quantity} unit</option>)}</select></label><button disabled={busy||!selected} onClick={()=>act(async()=>{setQr(JSON.stringify(await api('/qr',{distributionId:selected})));progress('Token diterbitkan · berlaku 5 menit');})}>Terbitkan token QR</button></>:<StatePanel title="Tidak ada distribusi menunggu penerimaan"/>}</div>}
   <div className="flow-step"><div className="flow-step-heading"><span>{user.role==='SCHOOL'?'1':'2'}</span><h3>{user.role==='SCHOOL'?'Pindai atau masukkan token':'Bagikan token kepada sekolah'}</h3></div>{user.role==='SCHOOL'&&<><Camera onToken={setQr}/><details className="secondary-workflow"><summary>Terbitkan token dari distribusi tercatat</summary><label>Distribusi menunggu penerimaan<select value={selected} onChange={e=>{setSelected(e.target.value);setQr('');}}><option value="">Pilih distribusi</option>{pending.map(d=><option key={d.id} value={d.id}>{short(d.id)} · {d.quantity} unit</option>)}</select></label><button disabled={busy||!selected} onClick={()=>act(async()=>{setQr(JSON.stringify(await api('/qr',{distributionId:selected})));progress('Token diterbitkan · berlaku 5 menit');})}>Terbitkan token</button></details></>}<label>Token lengkap<textarea aria-label="Token lengkap (masukan manual aman)" value={qr} onChange={e=>setQr(e.target.value)} placeholder="Tempel token JSON pengiriman di sini"/></label>{qrImage&&user.role==='SPPG'&&<img className="qr-image" src={qrImage} alt="Kode QR token distribusi sintetis"/>}<p className="muted">Masukan manual memakai pemeriksaan backend yang sama. Kamera memerlukan izin browser dan dukungan BarcodeDetector.</p></div>
   {user.role==='SCHOOL'&&<><div className="flow-step"><div className="flow-step-heading"><span>2</span><h3>Periksa rincian penerimaan</h3></div><ReceiptReview review={review} quantity={received} accepted={accepted} onQuantity={setReceived} onAccepted={setAccepted}/></div><div className="flow-step"><div className="flow-step-heading"><span>3</span><h3>Tandatangani receipt</h3></div><p>Pastikan sekolah, jumlah, digest dokumen, dan revisi benar. Penolakan atau selisih jumlah menahan pembayaran.</p><button disabled={busy||review.kind!=='ready'||!quantityValid} onClick={()=>act(async()=>{const token=review.value!;await api('/qr/consume',token);const t=await api('/signing/receipt',{distributionId:token.distributionId,accepted});if(received!==''){if(!/^[0-9]+$/.test(received))throw Error('Jumlah diterima harus integer positif atau nol.');t.value.quantity=received;}const s=await signer(user),sig=await s.signTypedData(t.domain,t.types,t.value);return relay(user,'EvidenceAnchoring','submitReceipt',[t.value,sig],progress);})}>Validasi token & tanda tangani penerimaan</button></div></>}
  </div>
 </section>;
}
