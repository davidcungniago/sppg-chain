import {ChevronDown,Copy,Pencil,Check} from 'lucide-react';
import {useState} from 'react';
import type {ReactNode} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {api,explain} from './api';
type Kind='procurement'|'distribution'|'school'|'sppg';
type NameKind=Kind|'budget-request';
const label:Record<Kind,string>={procurement:'pengadaan',distribution:'distribusi',school:'sekolah',sppg:'SPPG'};
export interface ResourceLabel {kind:NameKind;resource_id:string;name:string;}
export function useResourceNames(enabled=true){return useQuery<{names:ResourceLabel[]}>({queryKey:['resource-names'],queryFn:()=>api('/ui/resource-names'),enabled,retry:false,staleTime:15000});}
export function resourceName(rows:ResourceLabel[]|undefined,kind:NameKind,id:string){return rows?.find(r=>r.kind===kind&&r.resource_id===id.toLowerCase())?.name;}
export function EntityReference({id,children,onCopyError}:{id:string;children?:ReactNode;onCopyError:()=>void}){
 const [copied,setCopied]=useState(false);
 return <div className="entity-reference">
  <code title={id}>{id.slice(0,10)}…{id.slice(-8)}</code>
  <div className="resource-actions">
   <button type="button" className="secondary" onClick={async()=>{
    try{await navigator.clipboard.writeText(id);setCopied(true);}
    catch{onCopyError();}
   }}>{copied?<Check size={13}/>:<Copy size={13}/>} {copied?'Tersalin':'Salin ID'}</button>
   {children}
  </div>
 </div>;
}

export function ResourceName({kind,id,canEdit,showReference=false}:{kind:Kind;id:string;canEdit:boolean;showReference?:boolean}){
 const query=useResourceNames();
 const client=useQueryClient();
 const name=resourceName(query.data?.names,kind,id);
 const [edit,setEdit]=useState(false),[value,setValue]=useState('');
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [open,setOpen]=useState(false),[copied,setCopied]=useState(false);

 async function save(){
  setBusy(true);
  try{
   await api('/ui/resource-names/'+kind+'/'+id,{name:value,...(name?{expectedName:name}:{})},{method:'PUT'});
   await client.invalidateQueries({queryKey:['resource-names']});
   setEdit(false);setError('');
  }catch(e){
   setError(explain(e));
   await client.invalidateQueries({queryKey:['resource-names']});
  }finally{setBusy(false);}
 }

 const copy=<button type="button" className="secondary" onClick={async()=>{
  try{await navigator.clipboard.writeText(id);setCopied(true);}
  catch{setError('ID belum dapat disalin.');}
 }}>{copied?<Check size={13}/>:<Copy size={13}/>} {copied?'Tersalin':'Salin ID'}</button>;
 const rename=canEdit&&query.isSuccess&&<button type="button" className="secondary" onClick={()=>{setValue(name||'');setEdit(!edit);}}>
  <Pencil size={13}/>{name?'Ubah nama':'Beri nama'}
 </button>;

 return <div className={'resource-identity'+(open?' is-open':'')} onDoubleClick={event=>{
  if(!(event.target as HTMLElement).closest('button,input'))setOpen(!open);
 }}>
  <div className="resource-heading">
   <strong>{query.isPending?'Memuat nama…':query.isError?'Nama tidak dapat dimuat':name||'Nama '+label[kind]+' belum tersedia'}</strong>
   <button type="button" className="resource-toggle" aria-label={'Detail '+label[kind]+' '+(name||id)} aria-expanded={open} onClick={()=>setOpen(!open)}><ChevronDown size={15}/></button>
  </div>
  {showReference&&<EntityReference key={id} id={id} onCopyError={()=>setError('ID belum dapat disalin.')}>{rename}</EntityReference>}
  {open&&<div className="resource-detail">
   <span className="resource-kicker">REFERENSI BLOCKCHAIN</span><code>{id}</code>
   {!showReference&&<div className="resource-actions">{copy}{rename}</div>}
  </div>}
  {edit&&(open||showReference)&&<div className="resource-editor">
   <label>Nama {label[kind]}<input maxLength={80} value={value} onChange={event=>setValue(event.target.value)} autoFocus/></label>
   <div className="resource-actions">
    <button type="button" disabled={busy||!value.trim()} onClick={save}>Simpan nama</button>
    <button type="button" className="secondary" disabled={busy} onClick={()=>setEdit(false)}>Batal</button>
   </div>
  </div>}
  {error&&<small role="alert">{error}</small>}
 </div>;
}
