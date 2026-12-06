import {useEffect,useState} from 'react';
import type {Workspace} from './api';
export {WalletStatus} from './WalletStatus';
export function PresentationJourney({distributions,displayName}:{
 distributions:Workspace['distributions'];
 displayName:(id:string)=>string|undefined;
}){
 const [selected,setSelected]=useState('');
 const distribution=distributions.find(item=>item.id===selected)??distributions[0];
 if(!distribution)return null;
 const receipt=['Belum tercatat','Menunggu sekolah','Dikonfirmasi','Ditolak sekolah','Dalam sengketa','Dikonfirmasi'][distribution.state];
 const evidence=distribution.anchoringMethod===1?'Individual':distribution.anchoringMethod===2?'Merkle batch':'Belum tercatat';
 const payment=distribution.settled?'Selesai':distribution.authorized?'Diotorisasi':'Belum diotorisasi';
 return <div className="overview-delivery-detail">
   <label>Distribusi<select value={distribution.id} onChange={event=>setSelected(event.target.value)}>
     {distributions.map(item=><option key={item.id} value={item.id}>
       {(displayName(item.id)??('Pengiriman '+item.quantity+' porsi'))+' ('+item.id.slice(0,10)+')'}
     </option>)}
   </select></label>
   <dl className="overview-stats"><div><dt>Penerimaan</dt><dd>{receipt}</dd></div><div><dt>Bukti</dt><dd>{evidence}</dd></div><div><dt>Pembayaran simulasi</dt><dd>{payment}</dd></div></dl>
 </div>;
}
export function RequestSuggestions({w}:{w:Workspace}){return <datalist id="approved-workflow-requests">{w.requests.filter(r=>r.approved&&r.state===0&&r.expiry>Date.now()/1000).map(r=><option key={r.id} value={r.id}>{r.subject.slice(0,12)} · siap eksekusi</option>)}</datalist>;}
