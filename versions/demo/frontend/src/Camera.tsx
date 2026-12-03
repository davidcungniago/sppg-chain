import {createQrReader,QrReader} from './qr-reader';
import {useEffect,useRef,useState} from 'react';

function cameraError(error:unknown){
 const name=(error as {name?:string})?.name;
 if(name==='NotAllowedError'||name==='SecurityError')return 'Izin kamera ditolak. Izinkan kamera melalui pengaturan situs, atau tempel token secara manual.';
 if(name==='NotFoundError'||name==='DevicesNotFoundError')return 'Kamera tidak ditemukan. Hubungkan kamera atau gunakan token manual.';
 if(name==='NotReadableError'||name==='TrackStartError')return 'Kamera sedang dipakai aplikasi lain atau tidak dapat dibuka. Tutup pemakai kamera lain secara manual, atau gunakan token manual.';
 if(name==='OverconstrainedError')return 'Pengaturan kamera tidak didukung perangkat ini. Gunakan token manual.';
 return 'Kamera tidak dapat dijalankan. Gunakan token manual; tidak ada konfirmasi yang dikirim.';
}
export function Camera({onToken}:{onToken:(token:string)=>void}){
 const video=useRef<HTMLVideoElement>(null),callback=useRef(onToken),[active,setActive]=useState(false),[message,setMessage]=useState('');callback.current=onToken;
 useEffect(()=>{
  if(!active)return;
  let stream:MediaStream|undefined,reader:QrReader|undefined,stopped=false,timer:ReturnType<typeof setTimeout>|undefined;
  const release=()=>{reader?.close();stream?.getTracks().forEach(track=>track.stop());if(video.current&&video.current.srcObject===stream)video.current.srcObject=null;};
  const finish=(text:string)=>{if(stopped)return;stopped=true;clearTimeout(timer);release();setMessage(text);setActive(false);};
  async function start(){
   try{
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){finish('Kamera memerlukan browser yang mendukung akses kamera di localhost atau HTTPS. Gunakan token manual.');return;}
    reader=await createQrReader();if(stopped){release();return;}
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:960},height:{ideal:720}},audio:false});
    if(stopped){release();return;}
    if(!video.current){finish('Pratinjau kamera belum tersedia. Coba lagi atau gunakan token manual.');return;}
    video.current.srcObject=stream;await video.current.play();if(stopped)return;
    setMessage('Kamera aktif. '+(reader.kind==='local'?'Pemindai lokal siap. ':'')+'Arahkan ke QR distribusi; pemindaian tidak langsung mengonfirmasi penerimaan.');
    async function scan(){
     if(stopped||!video.current)return;
     try{
      const raw=await reader!.read(video.current);if(stopped)return;
      if(raw){let token:any;try{if(raw.length>8192)throw Error();token=JSON.parse(raw);}catch{token=null;}
       if(!token||token.action!=='CONFIRM_RECEIPT'||!/^0x[0-9a-fA-F]{64}$/.test(token.distributionId)||!/^0x[0-9a-fA-F]{64}$/.test(token.schoolId))setMessage('QR bukan token penerimaan distribusi. Pindai QR yang diterbitkan SPPG atau gunakan token manual.');
       else{finish('Token terbaca. Periksa sekolah dan distribusi sebelum melanjutkan. Validitas dan otorisasi tetap diperiksa backend.');callback.current(raw);return;}
      }
     }catch{if(!stopped)setMessage('QR belum dapat dibaca. Atur posisi kamera atau gunakan token manual.');}
     if(!stopped)timer=setTimeout(scan,700);
    }
    timer=setTimeout(scan,100);
   }catch(error){finish(cameraError(error));}
  }
  start();return()=>{stopped=true;clearTimeout(timer);release();};
 },[active]);
 return <div className="camera-control"><button type="button" className="secondary" aria-pressed={active} onClick={()=>{setMessage('');setActive(value=>!value);}}>{active?'Tutup kamera':'Pindai QR dengan kamera'}</button>{active&&<video ref={video} playsInline muted style={{width:'100%',maxHeight:300}} aria-label="Kamera pemindai QR"/>}{message&&<p role="status">{message}</p>}<small>Pemindaian hanya mengisi token. Akun sekolah tujuan dan tanda tangan wallet tetap wajib.</small></div>;
}
