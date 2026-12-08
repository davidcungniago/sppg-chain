import {useRef,useState} from 'react';
import {sha256} from 'ethers';
export type DocumentValue={content:string;encoding:'utf8'|'base64';mediaType:string;digest:string};
export function DocumentInput({onDocument,textLabel='Isi dokumen teks',exactMatch=false,plainLanguage=false}:{onDocument?:(document:DocumentValue|null)=>void;textLabel?:string;exactMatch?:boolean;plainLanguage?:boolean}){
 const inputRef=useRef<HTMLInputElement>(null);
 const[value,setValue]=useState(''),[error,setError]=useState(''),[photo,setPhoto]=useState(''),[name,setName]=useState(''),[digest,setDigest]=useState('');
 const text=(value:string)=>{inputRef.current?.setCustomValidity('');setError('');setValue(value);setPhoto('');setDigest(sha256(new TextEncoder().encode(value)));onDocument?.({content:value,encoding:'utf8',mediaType:'text/plain',digest:sha256(new TextEncoder().encode(value))});};
 return <div className="document-input"><label>Unggah dokumen bukti<input ref={inputRef} type="file" accept="text/plain,.txt,image/png,.png,image/jpeg,.jpg,.jpeg" onChange={async e=>{
  const input=e.currentTarget,f=input.files?.[0];if(!f)return;setError('');setPhoto('');setValue('');setDigest('');setName('');onDocument?.(null);input.setCustomValidity('');
  try{if(f.size>1048576||!f.size)throw Error('Berkas harus berisi 1 byte sampai 1 MiB.');const bytes=new Uint8Array(await f.arrayBuffer()),d=sha256(bytes);
   if(/\.(png|jpe?g)$/i.test(f.name)&&['image/png','image/jpeg'].includes(f.type)){
    const blob=new Blob([bytes],{type:f.type}),image=await createImageBitmap(blob);const valid=image.width<=4096&&image.height<=4096&&image.width*image.height<=4000000;image.close();if(!valid)throw Error('Foto maksimum 4 megapiksel dan sisi 4096 piksel.');
    let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));const content=btoa(binary);setPhoto('data:'+f.type+';base64,'+content);onDocument?.({content,encoding:'base64',mediaType:f.type,digest:d});
   }else if(f.name.toLowerCase().endsWith('.txt')||f.type==='text/plain'){const v=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);setValue(v);onDocument?.({content:v,encoding:'utf8',mediaType:'text/plain',digest:d});}
   else throw Error('Gunakan TXT UTF8, PNG atau JPEG.');setName(f.name);setDigest(d);
  }catch(err){const message=err instanceof Error?err.message:'Berkas tidak valid.';setError(message);input.setCustomValidity(message);}
 }}/></label>{error&&<p role="alert" className="error">{error}</p>}{photo?<figure className="document-preview"><img src={photo} alt="Pratinjau foto bukti"/><figcaption>{name}</figcaption><button type="button" className="secondary" onClick={()=>{text('');setName('');}}>Ganti dengan teks</button></figure>:<label>{textLabel}<textarea aria-label={textLabel} name="document" required value={value} onChange={e=>text(e.target.value)}/></label>}{exactMatch&&<small className="document-match-help">Gunakan berkas asli atau salin teks persis seperti saat pengiriman atau koreksi. Huruf besar, spasi, dan baris baru harus sama.</small>}{digest&&<details><summary>{plainLanguage?'Lihat sidik jari digital dokumen':'Digest SHA-256 berkas'}</summary><code className="document-digest">{digest}</code></details>}{plainLanguage?<small>Format berkas: TXT, PNG, atau JPEG. Ukuran maksimal 1 MiB.</small>:<small>Maksimum 1 MiB. PNG: 8-bit non-interlaced grayscale/RGB/RGBA. Gunakan berkas yang sama saat distribusi dan upload evidence. Foto disimpan off-chain; digest tidak membuktikan pengiriman fisik.</small>}</div>;
}
