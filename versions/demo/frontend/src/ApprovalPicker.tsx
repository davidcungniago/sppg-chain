import {useState} from 'react';
import {id} from 'ethers';
import {api,User,Workspace} from './api';
type ApprovalBinding = {subject:string;payload:string;requestIds?:string[]};
export function ApprovalPicker({w,user,contract,action,resolve,busy}:{w?:Workspace;user:User;contract:string;action:string;resolve:(fields:Record<string,string>)=>Promise<ApprovalBinding>|ApprovalBinding;busy:boolean}){
 const[message,setMessage]=useState(''),[checking,setChecking]=useState(false);
 return <div className="approval-picker"><button type="button" className="secondary" disabled={busy||checking} onClick={async e=>{
  const form=e.currentTarget.closest('form')!;
  setChecking(true);setMessage('');
  try{
   const fields=Object.fromEntries(new FormData(form)) as Record<string,string>;
   const binding=await resolve(fields);
   const [defs,workspace]=await Promise.all([api<{contracts:{name:string;address:string}[]}>('/contracts'),w??api<Workspace>('/ui/workspace')]);
   const target=defs.contracts.find(c=>c.name===contract)?.address;
   const matches=workspace.requests.filter(r=>r.approved&&r.state===0&&r.expiry>Date.now()/1000&&r.action===id(action)&&r.target.toLowerCase()===target?.toLowerCase()&&r.proposer.toLowerCase()===user.account?.toLowerCase()&&r.subject===binding.subject&&r.payload===binding.payload&&(!binding.requestIds||binding.requestIds.includes(r.id)));
   const current=new FormData(form);
   if(Object.entries(fields).some(([name,value])=>current.get(name)!==value))throw Error('Isian berubah saat pencarian. Coba cocokkan kembali.');
   if(matches.length!==1)throw Error(matches.length?'Ada beberapa persetujuan cocok. Pilih ID secara manual setelah meninjau payload.':'Persetujuan untuk isian ini belum ditemukan. Jika sudah diajukan, periksa apakah persetujuan lengkap, masih berlaku, dan seluruh isian sama persis.');
   const input=form.elements.namedItem('request') as HTMLInputElement;
   input.value=matches[0].id;
   input.dispatchEvent(new Event('input',{bubbles:true}));
   setMessage('Persetujuan yang cocok dipilih. Tinjau isian sebelum eksekusi.');
  }catch(err){setMessage(err instanceof Error?err.message:'Persetujuan belum tersedia.');}
  finally{setChecking(false);}
 }}>{checking?'Mencari persetujuan...':'Pilih persetujuan yang cocok'}</button>{message&&<p role="status">{message}</p>}</div>;
}
