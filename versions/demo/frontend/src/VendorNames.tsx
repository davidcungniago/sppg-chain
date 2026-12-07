import {useEffect,useRef,useState} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {Pencil} from 'lucide-react';
import {EntityReference} from './ResourceNames';
import {api,explain} from './api';
const key='sppg-demo-vendor-labels-v1';
type Row={vendor_id:string;name:string;updated_at:string};
function localLabels():Record<string,string>{try{const x=JSON.parse(localStorage.getItem(key)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{};}catch{return {};}}
function discardLocal(id:string,expected:string){try{const all=localLabels();if(all[id]===expected){delete all[id];localStorage.setItem(key,JSON.stringify(all));}}catch{/* Preserve on storage failure. */}}
function useNames(){return useQuery<{names:Row[]}>({queryKey:['vendor-names'],queryFn:()=>api('/ui/vendor-names'),staleTime:15000,retry:false});}
const short=(id:string)=>id.slice(0,10)+'…'+id.slice(-8);
export function VendorNames({id,canEdit}:{id:string;canEdit:boolean}){
 const query=useNames(),client=useQueryClient(),normalized=id.toLowerCase(),row=query.data?.names.find(x=>x.vendor_id===normalized),name=row?.name||'';
 const [editing,setEditing]=useState(false),[draft,setDraft]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);const imported=useRef('');
 useEffect(()=>{if(!canEdit||!query.isSuccess||row||imported.current===normalized)return;const local=localLabels()[normalized];if(typeof local!=='string'||!local.trim())return;imported.current=normalized;
  api('/ui/vendor-names/'+normalized,{name:local.trim()},{method:'PUT'}).then(()=>{discardLocal(normalized,local);setMessage('Nama dari browser berhasil disimpan ke database.');client.invalidateQueries({queryKey:['vendor-names']});}).catch(err=>{setMessage('Nama lama belum dipindahkan: '+explain(err));client.invalidateQueries({queryKey:['vendor-names']});});
 },[canEdit,query.isSuccess,row,normalized,client]);
 async function save(){const value=draft.trim();if(!value||value.length>80){setMessage('Isi nama antara 1 dan 80 karakter.');return;}setBusy(true);try{await api('/ui/vendor-names/'+normalized,{name:value,...(row?{expectedName:row.name}:{})},{method:'PUT'});setEditing(false);setMessage('Nama vendor tersimpan di database.');await client.invalidateQueries({queryKey:['vendor-names']});}catch(e){setMessage(explain(e));await client.invalidateQueries({queryKey:['vendor-names']});}finally{setBusy(false);}}
 return <div className="resource-identity">
  <div className="resource-heading"><strong>{query.isPending?'Memuat nama vendor…':query.isError?'Nama vendor tidak dapat dimuat':name||'Nama vendor belum tersedia'}</strong></div>
  <EntityReference key={normalized} id={id} onCopyError={()=>setMessage('ID belum dapat disalin.')}>
   {canEdit&&query.isSuccess&&<button type="button" className="secondary" onClick={()=>{setDraft(name);setEditing(!editing);setMessage('');}}>
    <Pencil size={13}/>{name?'Ubah nama':'Beri nama'}
   </button>}
  </EntityReference>
  {editing&&<div className="resource-editor">
   <label>Nama vendor<input maxLength={80} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Contoh: Vendor Dapur Sehat" autoFocus/></label>
   <div className="resource-actions">
    <button type="button" disabled={busy||!draft.trim()} onClick={save}>Simpan nama</button>
    <button type="button" disabled={busy} className="secondary" onClick={()=>setEditing(false)}>Batal</button>
   </div>
  </div>}
  {message&&<small role="status">{message}</small>}
 </div>;
}
export function VendorSelect({vendors}:{vendors:{id:string}[]}){const q=useNames();return <label>Vendor aktif<select required name="vendor"><option value="">Pilih vendor</option>{vendors.map(v=>{const name=q.data?.names.find(x=>x.vendor_id===v.id.toLowerCase())?.name;return <option key={v.id} value={v.id}>{name?name+' ? ':'Nama belum tersedia ? '}{short(v.id)}</option>;})}</select><small>{q.isError?'Nama vendor belum dapat dimuat; periksa koneksi.':'Nama disimpan di aplikasi. Pemilihan tetap menggunakan ID vendor asli.'}</small></label>;}
