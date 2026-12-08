import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {MessageCircle,X} from 'lucide-react';
import {pageTips,GuideText} from './guide-content';
import {auditMeaning} from './audit-language';

type GuideRequest={event?:string;target?:'page-guide-slot'|'audit-guide-slot'};
export function requestGuide(detail:GuideRequest={}){window.dispatchEvent(new CustomEvent('sppg:guide',{detail}));}
const steps:Record<string,string[]>={
 registration:['Isi identitas dan jenis lembaga yang didaftarkan.','Cek institusi yang dapat menyetujui dan jumlah persetujuan minimum di Pusat Persetujuan.','Setelah lengkap, jalankan aktivasi dan tunggu konfirmasi.'],
 proposals:['Isi rencana, SPPG terkait, serta anggaran simulasi.','Tiga institusi meninjau dan menandatangani rencana yang sama.','Jalankan proposal hanya setelah persetujuannya lengkap.'],
 procurement:['Pilih SPPG dan vendor yang aktif.','Isi jumlah, harga per porsi, dan referensi dokumen.','Cocokkan persetujuan, lalu tinjau transaksi melalui wallet.'],
 distribution:['Pilih pengadaan dan sekolah tujuan.','Isi jumlah porsi serta dokumen yang akan menjadi bukti.','Setelah dicatat, sekolah tujuan memeriksa penerimaannya.'],
 approvals:['Pilih permintaan yang menunggu institusi Anda.','Periksa isi, masa berlaku, dan tujuan persetujuannya.','Tanda tangani dengan wallet institusi yang sesuai.'],
 receipt:['Pindai QR atau tempel token distribusi.','Cocokkan sekolah, jumlah porsi, dan keputusan penerimaan.','Tanda tangani lalu tunggu hasil transaksi; scan saja belum mengonfirmasi.'],
 evidence:['Pilih distribusi yang sudah dikonfirmasi sekolah.','Unggah dokumen yang sama, lalu tanda tangani data buktinya.','Pilih pencatatan satuan atau antrean kelompok, lalu tunggu konfirmasi.'],
 payment:['Pastikan sekolah sudah menerima dan bukti sudah tercatat.','Lengkapi persetujuan dan periksa anggaran simulasi.','Tinjau otorisasi di wallet; pembayaran yang selesai tidak diulang.'],
 verification:['Masukkan identitas bukti yang ingin diperiksa.','Periksa kecocokan dokumen dengan catatan blockchain.','Buka detail teknis atau ekspor paket bukti bila diperlukan.'],
 audit:['Cari identitas atau pilih jenis aktivitas.','Klik nama aktivitas untuk penjelasan dalam bahasa sederhana.','Buka referensi transaksi jika perlu memeriksa catatan teknisnya.'],
 network:['Periksa ketersediaan empat validator.','Bandingkan blok dan status observer auditor.','Node tidak tersedia perlu diperiksa; bukan otomatis serangan Byzantine.'],
 research:['Pilih batch penuh, steady-state, atau overload.','Bandingkan hasil hanya dalam workload yang sama.','Bedakan arsip penelitian dengan diagnostik layanan saat ini.']
};

export function Guide({page}:{page:string}){
 const [open,setOpen]=useState(false),[topic,setTopic]=useState<GuideText|null>(null);
 const [target,setTarget]=useState<'page-guide-slot'|'audit-guide-slot'>('page-guide-slot');
 const [paused,setPaused]=useState(()=>{try{return localStorage.getItem('sppg-guide-motion')==='paused';}catch{return false;}});
 const launcher=useRef<HTMLButtonElement>(null);
 useEffect(()=>{setOpen(false);setTopic(null);setTarget('page-guide-slot');},[page]);
 useEffect(()=>{if(!open)return;const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);launcher.current?.focus({preventScroll:true});}};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);},[open]);
 useEffect(()=>{
  const show=(event:Event)=>{const detail=(event as CustomEvent<GuideRequest>).detail||{};
   if(detail.target==='audit-guide-slot'&&page!=='audit')return;
   setTarget(detail.target==='audit-guide-slot'?'audit-guide-slot':'page-guide-slot');
   setTopic(detail.event?auditMeaning(detail.event):null);setOpen(true);
  };
  window.addEventListener('sppg:guide',show);return()=>window.removeEventListener('sppg:guide',show);
 },[page]);
 const tip=topic||pageTips[page]||{title:'Pilih langkah sesuai peran',text:'Gunakan menu sesuai peran Anda. Periksa hasil transaksi sebelum melanjutkan ke tahap berikutnya.'};
 const plan=topic?undefined:steps[page];
 useEffect(()=>{if(!open)return;const timer=window.setTimeout(()=>{const node=document.getElementById('page-guide-content');if(!node)return;const rect=node.getBoundingClientRect(),content=document.getElementById('content'),area=content&&getComputedStyle(content).overflowY==='auto'?content.getBoundingClientRect():{top:0,bottom:innerHeight,height:innerHeight};if(rect.top<area.top+18||rect.bottom>area.bottom-18)node.scrollIntoView({block:rect.height<=area.height-36?'nearest':'start',behavior:paused||matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});},50);return()=>clearTimeout(timer);},[open,tip.title,paused]);
 function close(restoreFocus=false){setOpen(false);if(restoreFocus)launcher.current?.focus({preventScroll:true});}
 function toggleMotion(){setPaused(value=>{const next=!value;try{localStorage.setItem('sppg-guide-motion',next?'paused':'enabled');}catch{/* Optional preference only. */}return next;});}
 const host=document.getElementById(target);
 return <>
 {open&&host&&createPortal(<div className={'guide-popover in-flow-guide'+(paused?' guide-motion-paused':'')} id="page-guide-content" role="region" aria-label="Petunjuk halaman" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();close(true);}}}>
  <div className="guide-story"><span className="guide-kicker">TEMAN DAPUR Â· PETUNJUK SINGKAT</span><strong id="guide-tip-title">{tip.title}</strong><p>{tip.text}</p>
  {plan&&<ol className="guide-steps">{plan.map((step,i)=><li key={step}><span aria-hidden="true">{i+1}</span>{step}</li>)}</ol>}
  <div className="guide-popover-footer"><span>Simulasi akademik</span><button type="button" className="guide-motion-toggle" onClick={toggleMotion} aria-pressed={paused}>{paused?'Aktifkan gerak':'Hentikan gerak'}</button></div></div>
  <div className="explaining-character" key={page+tip.title} aria-hidden="true"><img src="/images/mbg-guide.png" alt=""/><span className="speech-marks"><i/><i/><i/></span><span className="speaking-dots"><i/><i/><i/></span></div>
  <button type="button" className="copy guide-close" onClick={()=>close()} aria-label="Tutup panduan"><X size={18}/></button>
 </div>,host)}
 <aside className={'mini-guide'+(paused?' guide-motion-paused':'')} aria-label="Panduan aplikasi">
  <button ref={launcher} type="button" className="guide-launch" onClick={()=>{if(open)close();else{setTopic(null);setTarget('page-guide-slot');setOpen(true);}}} aria-expanded={open} aria-controls={open?'page-guide-content':undefined} aria-label={open?'Tutup panduan aplikasi':'Buka panduan aplikasi'}><span className="guide-character-wrap" key={page}><img src="/images/mbg-guide.png" alt=""/></span><span><MessageCircle size={15}/>Panduan</span></button>
 </aside></>;
}
