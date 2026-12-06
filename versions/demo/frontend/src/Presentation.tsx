import {useEffect,useState} from 'react';
import {WalletCards,CheckCircle2,PlugZap,ShieldCheck,ChevronDown,Network} from 'lucide-react';
import {BrowserProvider} from 'ethers';
import {User,Workspace} from './api';
import {signer,setupMetaMask,copyMetaMaskRpc} from './wallet';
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
export function WalletStatus({user,compact=false}:{user:User;compact?:boolean}){
 const [status,setStatus]=useState('Hubungkan wallet untuk mulai menandatangani.'),[checking,setChecking]=useState(false),[failure,setFailure]=useState(false),[matched,setMatched]=useState(false),[network,setNetwork]=useState(false);
 useEffect(()=>{let active=true;const provider=window.ethereum;const inspect=async()=>{if(!provider)return;try{const accounts=await provider.request({method:'eth_accounts'}),chain=await provider.request({method:'eth_chainId'});if(!active)return;const same=String(accounts?.[0]||'').toLowerCase()===user.account?.toLowerCase(),chainOk=BigInt(chain)===20261201n;setNetwork(chainOk);setMatched(same&&chainOk);setFailure(!!accounts?.length&&(!same||!chainOk));setStatus(same&&chainOk?'Cocok - '+user.account?.slice(0,10)+'...':!accounts?.length?'Hubungkan akun Anda dari MetaMask.':!same?'Akun MetaMask berbeda. Hubungkan akun yang ditampilkan di bawah.':'Pilih jaringan SPPG Chain Demo di MetaMask.');}catch{if(active){setMatched(false);setStatus('Wallet belum dapat diperiksa. Hubungkan kembali.');}}};void inspect();provider?.on?.('accountsChanged',inspect);provider?.on?.('chainChanged',inspect);provider?.on?.('disconnect',inspect);return()=>{active=false;provider?.removeListener?.('accountsChanged',inspect);provider?.removeListener?.('chainChanged',inspect);provider?.removeListener?.('disconnect',inspect);};},[user.account]);
 if(!['SPPG','BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN','SCHOOL','INVESTIGATOR'].includes(user.role))return null;
 const panel=<section className={'wallet-panel wallet-connect '+(matched?'is-connected':failure?'needs-attention':'needs-connection')} aria-label="Koneksi wallet"><div className="wallet-head"><span className="wallet-symbol">{matched?<CheckCircle2 size={28}/>:<WalletCards size={28}/>}</span><div><span className="wallet-label">Wallet transaksi</span><h2>{matched?'Wallet siap digunakan':'Hubungkan wallet Anda'}</h2><p>{matched?'Akun dan jaringan cocok. Anda dapat meninjau serta menandatangani transaksi.':'Login membuka ruang kerja. Wallet diperlukan untuk menandatangani tindakan Anda.'}</p></div><span className={'status '+(matched?'good':'warning')}>{matched?'Terhubung':'Perlu koneksi'}</span></div>
 <div className="wallet-setup-steps"><span className={network?'done':''}><b>1</b>Jaringan SPPG Chain</span><span className={matched?'done':''}><b>2</b>Akun yang sesuai</span><span className={matched?'done':''}><b>3</b>Siap menandatangani</span></div>
 <div className="wallet-account"><div><span>Akun untuk {user.role==='PEMDA'?'Pemda':user.role==='SCHOOL'?'Sekolah':user.role}</span><code>{user.account}</code></div><span className="wallet-network"><Network size={14}/>SPPG Chain Demo</span></div>
 <div className="wallet-primary-actions"><button disabled={checking} aria-label="Hubungkan dan periksa wallet" onClick={async()=>{setChecking(true);setFailure(false);try{const account=await signer(user);const address=await account.getAddress();setMatched(true);setNetwork(true);setStatus('Cocok - '+address.slice(0,10)+'...');}catch(e){setMatched(false);setFailure(true);setStatus(e instanceof Error?e.message:'Wallet belum tersedia.');}finally{setChecking(false);}}}><PlugZap size={17}/>{checking?'Memeriksa...':matched?'Periksa koneksi wallet':'Hubungkan dan periksa wallet'}</button><button className="secondary" disabled={checking} onClick={async()=>{setChecking(true);setFailure(false);try{await setupMetaMask();setStatus('Jaringan disiapkan. Pilih akun Anda lalu hubungkan wallet.');}catch(e){setFailure(true);setStatus(e instanceof Error?e.message:'Jaringan belum siap.');}finally{setChecking(false);}}}>Siapkan jaringan MetaMask</button></div>
 <p className={'wallet-feedback '+(failure?'has-error':matched?'has-success':'')} role="status">{matched?<CheckCircle2 size={16}/>:<ShieldCheck size={16}/>}<span>{status}</span></p>
 <details className="wallet-advanced"><summary>Pengaturan lanjutan <ChevronDown size={14}/></summary><p>Untuk jaringan yang sudah pernah disimpan, perbarui RPC di pengaturan MetaMask bila diperlukan. URL ini bersifat rahasia.</p><button className="secondary" disabled={checking} onClick={async()=>{try{await copyMetaMaskRpc();setStatus('RPC disalin. Tempel hanya di pengaturan jaringan MetaMask.');}catch{setStatus('RPC belum dapat disalin. Periksa izin clipboard browser.');}}}>Salin RPC untuk MetaMask</button><small>Jangan membagikan URL RPC, seed phrase, atau private key.</small></details></section>;
 if (!compact) return panel;
 return <details className="overview-wallet">
   <summary><WalletCards size={18} aria-hidden="true"/> Wallet transaksi
     <span>{matched?'Terhubung':failure?'Periksa akun atau jaringan':'Perlu koneksi'}</span>
     <ChevronDown size={16} aria-hidden="true"/>
   </summary>
   {panel}
 </details>;
}
export function RequestSuggestions({w}:{w:Workspace}){return <datalist id="approved-workflow-requests">{w.requests.filter(r=>r.approved&&r.state===0&&r.expiry>Date.now()/1000).map(r=><option key={r.id} value={r.id}>{r.subject.slice(0,12)} · siap eksekusi</option>)}</datalist>;}
