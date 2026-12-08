import {BrowserProvider,AbiCoder,id,keccak256,toUtf8Bytes,sha256,toQuantity} from 'ethers';
import {api,User} from './api';
declare global{interface Window{ethereum?:any;}}
export const hash=(types:string[],values:unknown[])=>keccak256(AbiCoder.defaultAbiCoder().encode(types,values));
export const identifier=(value:string)=>/^0x[0-9a-fA-F]{64}$/.test(value)?value:id(value);
export const fileDigest=(text:string)=>sha256(toUtf8Bytes(text));
export async function signer(user:User){if(!window.ethereum)throw Error('Wallet belum tersedia. Hubungkan wallet EVM yang berwenang; aplikasi tidak menyimpan private key.');const p=new BrowserProvider(window.ethereum);await p.send('eth_requestAccounts',[]);if((await p.getNetwork()).chainId!==20261201n)throw Error('Pilih jaringan laboratorium SPPG-Chain (chain ID 20261201).');const s=await p.getSigner();if((await s.getAddress()).toLowerCase()!==user.account?.toLowerCase())throw Error('Alamat wallet berbeda dari akun aplikasi.');return s;}
async function checkConnectedWallet(user:User){
 if(!window.ethereum)throw Error('MetaMask belum tersedia. Buka aplikasi di browser yang sudah memasang MetaMask.');
 const accounts:string[]=await window.ethereum.request({method:'eth_accounts'});
 if(!accounts.length)throw Error('Hubungkan wallet MetaMask melalui panel Wallet transaksi sebelum melanjutkan.');
 if(accounts[0].toLowerCase()!==user.account?.toLowerCase())throw Error('Alamat wallet berbeda dari akun aplikasi.');
 const chainId=await window.ethereum.request({method:'eth_chainId'});
 if(BigInt(chainId)!==20261201n)throw Error('Pilih jaringan SPPG Chain Demo di MetaMask.');
}
type Pending={userId:string;hash?:string;raw?:string;key?:string;intentId?:string};
const pendingKey='sppg_wallet_pending';
function restored():Pending|null{try{const p=JSON.parse(sessionStorage.getItem(pendingKey)||'null');return p&&typeof p.userId==='string'&&/^[0-9a-f-]{36}$/i.test(p.intentId)&&(!p.hash||/^0x[0-9a-f]{64}$/i.test(p.hash))?p:null;}catch{return null;}}
let lastPending:Pending|null=restored();
function remember(p:Pending|null){lastPending=p;if(p?.intentId)sessionStorage.setItem(pendingKey,JSON.stringify({userId:p.userId,intentId:p.intentId,hash:p.hash}));else sessionStorage.removeItem(pendingKey);}
export async function setupMetaMask(){if(!window.ethereum?.isMetaMask)throw Error('Pilih atau pasang extension MetaMask dari sumber resmi terlebih dahulu.');const network=await api('/wallet/network',{});try{await window.ethereum.request({method:'wallet_addEthereumChain',params:[network]});await window.ethereum.request({method:'wallet_switchEthereumChain',params:[{chainId:network.chainId}]});}catch{throw Error('Pengaturan jaringan belum disetujui MetaMask. Periksa popup extension dan RPC jaringan demo.');}}
export async function copyMetaMaskRpc(){const network=await api('/wallet/network',{});await navigator.clipboard.writeText(network.rpcUrls[0]);}
export async function cancelPending(user:User){if(!lastPending?.intentId||lastPending.userId!==user.id)throw Error('Tidak ada permintaan wallet milik sesi ini.');await api('/wallet/intents/'+lastPending.intentId+'/cancel',{});remember(null);}

export function announceConfirmed(tx:any){if(tx?.status==='confirmed'&&Number(tx.receipt?.status)===1&&/^0x[0-9a-f]{64}$/i.test(tx.hash))window.dispatchEvent(new CustomEvent('sppg:confirmed',{detail:{hash:tx.hash,blockNumber:tx.receipt.blockNumber,events:tx.events||[]}}));}
export const pendingTransaction=(user:User)=>lastPending?.userId===user.id?{hash:lastPending.hash,intentId:lastPending.intentId}:null;
export async function retryPending(user:User,progress:(s:string)=>void){
 if(!lastPending||lastPending.userId!==user.id)throw Error('Tidak ada transaksi milik sesi ini untuk diperiksa.');const pending=lastPending;progress('Menunggu konfirmasi blockchain');let tx:any;
 if(pending.intentId){const intent=await api('/wallet/intents/'+pending.intentId);if(['cancelled','expired'].includes(intent.status)){remember(null);throw Error('Permintaan wallet dibatalkan atau kedaluwarsa sebelum ditandatangani.');}if(intent.status==='awaiting-wallet')throw Error('Backend belum menerima transaksi bertanda tangan. Periksa popup MetaMask; jangan menandatangani permintaan baru.');if(intent.hash){if(pending.hash&&pending.hash!==intent.hash)throw Error('Hash MetaMask berbeda dari signed transaction yang diterima backend.');pending.hash=intent.hash;remember(pending);}tx=intent.status==='unsubmitted'?await api('/wallet/intents/'+pending.intentId+'/reconcile',{}):await api('/transactions/'+pending.hash);}
 else{progress('Memeriksa signed transaction yang sama '+pending.hash);tx=await api('/transactions/submit',{rawTransaction:pending.raw},{headers:{'idempotency-key':pending.key!}});}
 for(let i=0;['pending','prepared'].includes(tx.status)&&i<120;i++){progress('Terkirim; menunggu konfirmasi '+tx.hash);await new Promise(r=>setTimeout(r,1000));tx=await api('/transactions/'+tx.hash);}
 if(['reverted','rejected'].includes(tx.status)){remember(null);throw Error('Transaksi ditolak blockchain.');}if(tx.status!=='confirmed')throw Error('Masih pending. Periksa hash '+(pending.hash||pending.intentId)+' tanpa membuat transaksi baru.');remember(null);announceConfirmed(tx);progress('Terkonfirmasi '+tx.hash);return tx;
}
export async function sendPrepared(user:User,prepared:any,progress:(s:string)=>void){
 if(lastPending)throw Error('Selesaikan pemeriksaan transaksi sebelumnya sebelum menandatangani nonce baru.');const s=await signer(user);
 if(window.ethereum?.isMetaMask){const intent=await api('/wallet/intents',{transaction:prepared,key:crypto.randomUUID()});remember({userId:user.id,intentId:intent.id,hash:intent.hash||undefined});if(intent.hash)return retryPending(user,progress);if(intent.status!=='open'){remember(null);throw Error('Permintaan wallet ini sudah ditutup.');}let hash:string;
  progress('Menunggu tanda tangan wallet');
  try{hash=await window.ethereum.request({method:'eth_sendTransaction',params:[{from:user.account,to:prepared.to,data:prepared.data,chainId:toQuantity(prepared.chainId),nonce:toQuantity(prepared.nonce),value:'0x0',gas:toQuantity(prepared.gasLimit),gasPrice:'0x0',type:'0x0'}]});}
  catch(error:any){if(error?.code===4001){await cancelPending(user).catch(()=>{});throw Error('Permintaan ditolak di MetaMask. Tidak ada tanda tangan baru yang dibuat aplikasi.');}throw Error('Hasil pengiriman MetaMask belum dapat dipastikan. Gunakan pemeriksaan transaksi sebelumnya; jangan mengirim ulang melalui wallet.');}
  if(!/^0x[0-9a-f]{64}$/i.test(hash))throw Error('MetaMask belum mengembalikan hash yang valid. Periksa permintaan sebelumnya.');remember({userId:user.id,intentId:intent.id,hash});return retryPending(user,progress);
 }
 progress('Menunggu tanda tangan wallet');
 const raw=await s.signTransaction(prepared);remember({userId:user.id,raw,key:crypto.randomUUID(),hash:keccak256(raw)});return retryPending(user,progress);
}
export async function transact(user:User,name:string,method:string,args:unknown[],progress:(s:string)=>void){progress('Memvalidasi izin dan simulasi kontrak');await checkConnectedWallet(user);const p=await api('/transactions/prepare',{contract:name,method,args,sender:user.account});return sendPrepared(user,p,progress);}
export async function relay(user:User,name:string,method:string,args:unknown[],progress:(s:string)=>void){progress('Mengirim payload bertanda tangan');let t=await api('/transactions/relay',{contract:name,method,args},{headers:{'idempotency-key':crypto.randomUUID()}});for(let i=0;t.status==='pending'&&i<120;i++){progress('Menunggu konfirmasi '+t.hash);await new Promise(r=>setTimeout(r,1000));t=await api('/transactions/'+t.hash);}if(t.status!=='confirmed')throw Error('Transaksi belum berhasil; status: '+t.status);announceConfirmed(t);progress('Terkonfirmasi '+t.hash);return t;}
export async function request(user:User,contract:string,action:string,subject:string,payload:string,progress:(s:string)=>void){const defs=await api('/contracts'),core=defs.contracts.find((c:any)=>c.name===contract),workflow=defs.contracts.find((c:any)=>c.name==='ApprovalWorkflow');const context=await api('/wallet/context');if(String(context.chainId)!==String(defs.chainId)||context.account.toLowerCase()!==user.account?.toLowerCase())throw Error('Konteks wallet tidak cocok.');const nonce=context.requestNonce;return transact(user,'ApprovalWorkflow','createRequest',[core.address,id(action),subject,payload,nonce,Math.floor(Date.now()/1000)+3600],progress);}
