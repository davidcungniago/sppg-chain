import {DeliveryMotion,LoadingRoute} from './LoadingRoute';
import {useNavigationMotion} from './navigation-motion';
import {ResourceName,useResourceNames,resourceName,type ResourceLabel} from './ResourceNames';
import {VendorNames} from './VendorNames';
import {ProcurementForm} from './ProcurementForm';
import {PaymentSetup} from './PaymentSetup';
import {NetworkTopology,type NetworkSnapshot} from './NetworkTopology';
import './evidence-form.css';
import {announceTransactionFailure,TransactionFeedback,TransactionLoading,transactionPhase} from './TransactionFeedback';
import {PageOrnament} from './ThemeElements';
import {ApprovalPicker} from './ApprovalPicker';
import {Logo} from './Logo';
import {WalletStatus,RequestSuggestions} from './Presentation';
import {Login} from './Login';
import {Guide,requestGuide} from './Guide';
import {TransactionRetry} from './TransactionRetry';
import {DocumentInput,DocumentValue} from './DocumentInput';
import {ReceiptReview,reviewReceiptToken} from './ReceiptReview';
import {Camera} from './Camera';
import evidenceSpec from '../../spec/evidence-v2.json';
import QRCode from 'qrcode';
import React,{Suspense,useState,useEffect,useRef} from 'react';
const ApprovalCenter=React.lazy(()=>import('./ApprovalCenter').then(m=>({default:m.ApprovalCenter})));
const PublicSummary=React.lazy(()=>import('./PublicSummary').then(m=>({default:m.PublicSummary})));
const RoleOverview=React.lazy(()=>import('./RoleOverview').then(m=>({default:m.RoleOverview})));
const Observer=React.lazy(()=>import('./Observer').then(m=>({default:m.Observer})));
const Proposals=React.lazy(()=>import('./Proposals').then(m=>({default:m.Proposals})));
const ResearchArchive=React.lazy(()=>import('./ResearchArchive').then(m=>({default:m.ResearchArchive})));
const ResearchMeasurements=React.lazy(()=>import('./ResearchMeasurements').then(m=>({default:m.ResearchMeasurements})));
const ResearchFacts=React.lazy(()=>import('./ResearchFacts').then(m=>({default:m.ResearchFacts})));
const Verification=React.lazy(()=>import('./Verification').then(m=>({default:m.Verification})));
const AuditView=React.lazy(()=>import('./Audit').then(m=>({default:m.AuditView})));
const Disputes=React.lazy(()=>import('./Disputes').then(m=>({default:m.Disputes})));
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {LayoutDashboard,Building2,Package,Truck,School,ClipboardList,FileText,ScanLine,ShieldCheck,FileCheck,SearchCheck,Wallet,ScrollText,Network,FlaskConical,Globe,LogOut,Menu,ArrowUpRight,RefreshCw,Copy,ChevronRight,ChevronDown,AlertCircle} from 'lucide-react';
import {api,ApiError,setSession,User,Workspace,explain,download,exportCsv} from './api';
import {identifier,fileDigest,announceConfirmed,hash,request,transact,signer,relay,sendPrepared} from './wallet';
import {getAddress,id,isAddress,TypedDataEncoder,zeroPadValue} from 'ethers';
const roleLabel:Record<string,string>={SPPG:'Operator SPPG',BGN:'BGN',PEMDA:'Pemda',INSPEKTORAT:'Inspektorat',KEMENDIKDASMEN:'Kemendikdasmen',SCHOOL:'Petugas sekolah',VENDOR:'Vendor',INVESTIGATOR:'Penyidik berwenang',AUDITOR:'Auditor baca-saja',RESEARCH:'Operator riset',PUBLIC:'Publik'};
const nav=[['overview','Ringkasan',LayoutDashboard],['registration','Registrasi',Building2],['proposals','Proposal proyek',FileCheck],['procurement','Pengadaan',Package],['distribution','Distribusi',Truck],['receipt','Penerimaan & QR',ScanLine],['approvals','Pusat persetujuan',ShieldCheck],['evidence','Pengelolaan bukti',FileCheck],['verification','Verifikasi independen',SearchCheck],['payment','Pembayaran simulasi',Wallet],['audit','Jejak audit',ScrollText],['network','Monitor jaringan',Network],['research','Laboratorium riset',FlaskConical],['public','Public Dashboard',Globe]] as const;
const permissions:Record<string,string[]>={overview:['*'],proposals:['SPPG','BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN','AUDITOR','INVESTIGATOR'],registration:['SPPG','BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN','AUDITOR'],procurement:['SPPG','VENDOR','AUDITOR'],distribution:['SPPG','SCHOOL','VENDOR','AUDITOR','INVESTIGATOR'],receipt:['SPPG','SCHOOL'],approvals:['SPPG','BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN'],evidence:['SPPG'],verification:['SPPG','AUDITOR','RESEARCH'],payment:['SPPG','AUDITOR'],audit:['AUDITOR','RESEARCH'],network:['AUDITOR','RESEARCH'],research:['RESEARCH'],public:['*']};
const short=(s:string)=>s?.length>22?s.slice(0,10)+'…'+s.slice(-8):s;
const states=['Tidak ada','Tercatat','Dikonfirmasi','Ditolak','Dalam sengketa','Diselesaikan'];
function Code({value}:{value:string}){return <span className="code" title={value}>{short(value)} <button className="copy" aria-label="Salin identitas" onClick={()=>navigator.clipboard.writeText(value)}><Copy size={12}/></button></span>;}
function Empty({text='Belum ada data pada lingkup ini.'}:{text?:string}){return <div className="empty"><FileCheck size={24}/><p>{text}</p><small>Data muncul setelah transaksi yang berwenang dikonfirmasi.</small></div>;}
function Table({headers,rows,emptyText}:{headers:string[];rows:React.ReactNode[][];emptyText?:string}){return rows.length?<div className="table-scroll"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>:<Empty text={emptyText}/>;}
function Field({name,label,type='text',required=true,defaultValue}:{name:string;label:string;type?:string;required?:boolean;defaultValue?:string}){return <label>{label}<input list={name==='request'?'approved-workflow-requests':undefined} name={name} type={type} required={required} defaultValue={defaultValue} min={type==='number'?1:undefined}/></label>;}
export function App(){const [user,setUser]=useState<User|null>(null),[page,setPage]=useState(location.hash.slice(1).split('?')[0]||'overview'),[menu,setMenu]=useState(false),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');const [rejectedLogins,setRejectedLogins]=useState(0);const client=useQueryClient();useEffect(()=>{let active=true;api<User>('/me').then(me=>{if(active)setUser(me);}).catch(()=>{});return()=>{active=false;};},[]);
 useEffect(()=>{const expired=()=>{setSession(null);setUser(null);client.clear();setError('Sesi telah berakhir. Silakan masuk kembali.');};const change=()=>setPage(location.hash.slice(1).split('?')[0]||'overview');const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){setMenu(false);document.querySelector<HTMLButtonElement>('[aria-label="Buka navigasi"]')?.focus();}};window.addEventListener('keydown',escape);window.addEventListener('session-expired',expired);window.addEventListener('hashchange',change);return()=>{window.removeEventListener('session-expired',expired);window.removeEventListener('hashchange',change);window.removeEventListener('keydown',escape);};},[client]);
 const {navRef,contentRef,headingRef}=useNavigationMotion(page,user?.id);
 const walletPhase=busy?transactionPhase(notice):null;
 const lastProgress=useRef('');
 function showProgress(message:string){lastProgress.current=message;setNotice(message);}
 const workspace=useQuery<Workspace>({queryKey:['workspace',user?.id],queryFn:()=>api('/ui/workspace'),enabled:!!user&&user.role!=='PUBLIC',staleTime:10000});
 const health=useQuery({queryKey:['health'],queryFn:()=>api('/health/ready'),refetchInterval:30000});
 async function act(fn:()=>Promise<unknown>){if(busy)return;setBusy(true);setError('');showProgress('Memproses…');try{const result=await fn();if(result===false)return;lastProgress.current='';if(user&&user.id!=='anonymous')setUser(await api<User>('/me'));await client.invalidateQueries();setNotice(value=>value==='Memproses…'?'Proses selesai.':value);}catch(e){announceTransactionFailure(e,lastProgress.current);setError(explain(e));setNotice('');}finally{setBusy(false);}}
 async function login(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setRejectedLogins(0);const f=new FormData(e.currentTarget);await act(async()=>{const r=await api('/auth/login',{username:f.get('username'),password:f.get('password')}).catch((error:unknown)=>{if(error instanceof ApiError&&error.code==='INVALID_CREDENTIALS')setRejectedLogins(count=>count+1);throw error;});setSession(r.accessToken);const me=await api<User>('/me');setUser(me);location.hash=me.role==='PUBLIC'?'public':'overview';setNotice('');});}
 if(page==='public'||user?.role==='PUBLIC')return <Suspense fallback={<LoadingRoute label="Memuat ringkasan publik…"/>}><PublicSummary exitLabel={user&&user.role!=='PUBLIC'?'Ruang kerja':'Masuk'} onExit={()=>{if(user?.role==='PUBLIC')void act(async()=>{await api('/auth/logout',{});setSession(null);setUser(null);client.clear();return false;});location.hash=user&&user.role!=='PUBLIC'?'overview':'';}}/></Suspense>;
 if(!user)return <Login login={login} busy={busy} error={error} rejectedLogins={rejectedLogins} online={health.isSuccess}/>;
 const allowed=(p:string)=>user.role==='PUBLIC'?p==='public':permissions[p]?.includes('*')||permissions[p]?.includes(user.role);const current=nav.find(n=>n[0]===page);const w=workspace.data;
 return <div className="shell"><a className="skip" href="#content">Lewati navigasi</a><aside id="workspace-navigation" className={menu?'sidebar open':'sidebar'}><div className="sidebar-identity"><a className="sidebar-home" href={user.role==='PUBLIC'?'#public':'#overview'} aria-label="Beranda SPPG Chain" onClick={()=>setMenu(false)}><Logo compact/></a><div className="sidebar-role"><span className="role-dot"/><div><strong>{roleLabel[user.role]}</strong><small>Ruang kerja</small></div></div></div><nav ref={navRef} className="workspace-nav"><span className="workspace-nav-marker" aria-hidden="true"/>{nav.filter(n=>allowed(n[0])&&(user.role!=='PUBLIC'||n[0]==='public')).map(([key,label,Icon])=><a href={'#'+key} key={key} className={page===key?'active':''} aria-current={page===key?'page':undefined} onClick={()=>setMenu(false)}><Icon size={18}/>{label}{page===key&&<ChevronRight size={14}/>}</a>)}</nav><div className="side-footer"><span className="dot"/>Jaringan permissioned<div>4 institusi · Besu QBFT</div><small>Identitas validator ≠ akun aplikasi</small></div></aside><div className="main"><header><button className="mobile-menu secondary" aria-label="Buka navigasi" aria-expanded={menu} aria-controls="workspace-navigation" onClick={()=>setMenu(!menu)}><Menu/></button><div className="breadcrumbs">Ruang kerja <ChevronRight size={12}/><b>{current?.[1]||'Halaman'}</b></div><div className="user"><span className="avatar">{user.role.slice(0,2)}</span><div><strong>{roleLabel[user.role]}</strong><small>{user.institution?'Institusi '+(['BGN','Pemda','Inspektorat','Kemendikdasmen'][user.institution-1]||user.institution):'Akun aplikasi'}</small></div><button className="copy" aria-label="Keluar" disabled={busy} onClick={()=>act(async()=>{if(user.id!=='anonymous')await api('/auth/logout',{});setSession(null);setUser(null);client.clear();setNotice('');return false;})}><LogOut size={18}/></button></div></header><main id="content"><div className="page-heading" ref={headingRef}><div><p className="eyebrow">OPERASIONAL / {user.role==='RESEARCH'?'PENELITIAN':'TATA KELOLA'}</p><div className="page-title-line"><h1>{current?.[1]||'Halaman tidak ditemukan'}</h1><PageOrnament/></div></div><div className="heading-actions"><button type="button" className="secondary page-help" onClick={()=>requestGuide()}>Panduan halaman</button><span className={health.isSuccess?'status good':'status warning'}>{health.isSuccess?'Layanan terhubung':'Layanan belum tersedia'}</span><button aria-label={workspace.isRefetching?'Memuat ulang…':'Muat ulang'} className="secondary" disabled={workspace.isRefetching} onClick={()=>client.invalidateQueries()}>{workspace.isRefetching?<DeliveryMotion/>:<RefreshCw size={16}/>}</button></div></div><div id="page-guide-slot"/>{error&&<div className="error" role="alert"><AlertCircle size={16}/>{error}</div>}{busy?(!walletPhase&&<div className="transaction"><LoadingRoute compact label={notice||'Memproses permintaan…'}/></div>):notice&&<div className="transaction" role="status">{notice}</div>}{page!=='overview'&&<WalletStatus key={user.id} user={user}/>}{w&&<RequestSuggestions w={w}/>}<TransactionRetry user={user} busy={busy} act={act} progress={showProgress}/><div ref={contentRef} className="workspace-page">{!allowed(page)?<section><h2>Akses tidak diizinkan</h2><p>Peran aktif Anda tidak dapat membuka area ini.</p></section>:workspace.isPending?<section><LoadingRoute label="Memuat ruang kerja…"/></section>:workspace.isError?<div className="error">{explain(workspace.error)} Tidak ada data pengganti lokal.</div>:w?<Suspense fallback={<LoadingRoute label="Memuat halaman…"/>}><Pages page={page} user={user} w={w} act={act} busy={busy} progress={showProgress}/></Suspense>:null}</div></main>{walletPhase&&<TransactionLoading phase={walletPhase}/>}<TransactionFeedback key={user.id}/><Guide page={page}/></div></div>;
}
function Pages({page,user,w,act:run,busy,progress}:{page:string;user:User;w:Workspace;act:(f:()=>Promise<unknown>)=>Promise<void>;busy:boolean;progress:(s:string)=>void}){
 const [formError,setFormError]=useState('');
 const [batchMessage,setBatchMessage]=useState('');
 const [batchDialog,setBatchDialog]=useState<{ok:boolean;message:string}|null>(null);
 const [unsavedName,setUnsavedName]=useState<{id:string;name:string}|null>(null);
 const [issuedQr,setIssuedQr]=useState<{id:string;expiresAt:string}|null>(null);
 const [deliveryProcurement,setDeliveryProcurement]=useState('');
 const [partialDelivery,setPartialDelivery]=useState(false);
 const [partialQuantity,setPartialQuantity]=useState('');
 useEffect(()=>{setFormError('');setBatchMessage('');setBatchDialog(null);setQr('');setSelected('');setIssuedQr(null);setReceived('');setAccepted(true);setDeliveryProcurement('');setPartialDelivery(false);setPartialQuantity('');},[page,user.id]);
 const act=(fn:()=>Promise<unknown>)=>run(async()=>{setFormError('');try{return await fn();}catch(error){setFormError(explain(error));throw error;}});
 const formAlert=formError&&<p role="alert" className="error" tabIndex={-1} ref={node=>node?.focus()}>{formError}</p>;
 async function saveDistributionName(id:string,name:string){
  try{await api('/ui/resource-names/distribution/'+id,{name},{method:'PUT'});setUnsavedName(null);}
  catch(error){if(error instanceof ApiError&&error.code==='RESOURCE_NAME_CONFLICT'){setUnsavedName(null);return;}setUnsavedName({id,name});progress('Pengiriman tercatat. Nama tampilan belum tersimpan.');}
 }
 const [selected,setSelected]=useState(''),[proof,setProof]=useState<any>(null),[qr,setQr]=useState(''),[filter,setFilter]=useState(''),[attachment,setAttachment]=useState<DocumentValue|null>(null),[received,setReceived]=useState(''),[accepted,setAccepted]=useState(true),[qrImage,setQrImage]=useState('');useEffect(()=>{if(qr)QRCode.toDataURL(qr,{width:300,errorCorrectionLevel:'M'}).then(setQrImage).catch(()=>setQrImage(''));else setQrImage('');},[qr]);
 useEffect(()=>setAttachment(null),[page]);
 const names=useResourceNames();const named=(kind:'procurement'|'distribution'|'school',id:string)=>resourceName(names.data?.names,kind,id)||('Nama belum tersedia ('+short(id)+')');const mutable=user.role==='SPPG';const fields=(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();return Object.fromEntries(new FormData(e.currentTarget)) as Record<string,string>;};
 const deliveryItem=w.procurements.find(p=>p.id===deliveryProcurement);
 const deliveryRemaining=deliveryItem?BigInt(deliveryItem.quantity)-BigInt(deliveryItem.allocated):0n;
 const deliveryQuantity=partialDelivery?partialQuantity:deliveryItem?String(deliveryRemaining):'';
 const execute=(c:string,m:string,args:unknown[])=>transact(user,c,m,args,progress);
 if(page==='overview')return <RoleOverview user={user} w={w}/>;
 if(page==='registration')return <><Governance user={user} busy={busy} act={act} progress={progress}/><section><h2>Registrasi institusional</h2><p>Ajukan registrasi, periksa institusi yang dapat menyetujui di Pusat Persetujuan, lalu jalankan aktivasi setelah jumlah minimum terpenuhi.</p>{mutable&&<form onSubmit={e=>{const f=fields(e);act(()=>request(user,'InstitutionRegistry','REGISTER',identifier(f.entity),hash(['bytes32','uint8'],[identifier(f.entity),Number(f.kind)]),progress));}}><div className="form-grid"><Field name="entity" label="Identitas lembaga"/><label>Jenis registrasi<select name="kind"><option value="1">SPPG</option><option value="2">Vendor</option><option value="3">Sekolah</option></select></label></div><button disabled={busy}>Ajukan persetujuan registrasi</button></form>}</section><RegisteredEntities entities={w.entities}/>{mutable&&<section><h2>Eksekusi setelah disetujui</h2><form onSubmit={e=>{const f=fields(e);act(async()=>{const entityId=identifier(f.entity);await execute('InstitutionRegistry','activateEntity',[entityId,Number(f.kind),f.request]);const name=f.entity.trim();if(['1','2','3'].includes(f.kind)&&name&&!/^0x[0-9a-fA-F]{64}$/.test(name)){try{const endpoint=f.kind==='2'?'/ui/vendor-names/'+entityId:'/ui/resource-names/'+(f.kind==='1'?'sppg':'school')+'/'+entityId;await api(endpoint,{name:f.kind==='1'?f.entity:name},{method:'PUT'});}catch(error){if(!(error instanceof ApiError&&['VENDOR_NAME_CONFLICT','RESOURCE_NAME_CONFLICT'].includes(error.code)))progress('Registrasi berhasil, tetapi nama tampilan belum tersimpan. Periksa daftar entitas sebelum mencoba lagi.');}}});}}><div className="form-grid"><Field name="entity" label="Identitas entitas"/><label>Jenis<select name="kind"><option value="1">SPPG</option><option value="2">Vendor</option><option value="3">Sekolah</option></select></label><Field name="request" label="ID request yang disetujui"/></div><ApprovalPicker w={w} user={user} busy={busy} contract="InstitutionRegistry" action="REGISTER" resolve={f=>({subject:identifier(f.entity),payload:hash(['bytes32','uint8'],[identifier(f.entity),Number(f.kind)])})}/><button disabled={busy}>Eksekusi registrasi</button></form></section>}</>;
 if(page==='proposals')return <Proposals user={user} w={w} act={act} busy={busy} progress={progress}/>;
 if(page==='procurement')return <><section><div className="section-heading"><h2>Daftar pengadaan</h2>{w.budget&&<span className="status">Anggaran / reservasi / terpakai: {w.budget.map(amount=>'Rp '+BigInt(amount).toLocaleString('id-ID')).join(' / ')}</span>}</div><Table headers={['Pengadaan','Vendor','Jumlah','Harga per porsi','Dialokasikan']} rows={w.procurements.map(p=>[<ResourceName kind="procurement" id={p.id} canEdit={mutable}/>,<VendorNames id={p.vendor} canEdit={mutable}/>,p.quantity,'Rp '+BigInt(p.unitPrice).toLocaleString('id-ID'),p.allocated])}/></section>{mutable&&<ProcurementForm user={user} workspace={w} busy={busy} error={formAlert} act={act} progress={progress}/>}</>;
 if(page==='distribution')return <><Disputes user={user} w={w} act={act} busy={busy} progress={progress} error={formAlert}/><section><h2>Jejak distribusi</h2><Table headers={['Distribusi','Pengadaan','Sekolah','Jumlah','Status']} rows={w.distributions.map(d=>[<ResourceName kind="distribution" id={d.id} canEdit={mutable}/>,<ResourceName kind="procurement" id={d.procurementId} canEdit={mutable}/>,<ResourceName kind="school" id={d.schoolId} canEdit={mutable}/>,d.quantity,<span className={'status '+(d.state===4?'danger':'')}>{states[d.state]}</span>])}/></section>{mutable&&<section className="delivery-form-card"><div className="delivery-form-header"><div><h2>Catat pengiriman</h2><p>Siapkan porsi dan bukti untuk sekolah tujuan.</p></div><span aria-hidden="true"><Truck size={36}/></span></div><form className="delivery-form" onSubmit={e=>{const f=fields(e);act(async()=>{
 const name=f.distribution.trim(),id=identifier(f.distribution),procurement=w.procurements.find(p=>p.id===f.procurement);
 if(!name||name.length>80)throw Error('Isi identitas distribusi dengan 1 sampai 80 karakter.');
 if(w.distributions.some(d=>d.id.toLowerCase()===id.toLowerCase()))throw Error('Identitas distribusi ini sudah digunakan. Pilih identitas baru.');
 if(!procurement||!/^\d+$/.test(f.quantity)||BigInt(f.quantity)<1n||BigInt(f.quantity)>BigInt(procurement.quantity)-BigInt(procurement.allocated))throw Error('Jumlah dikirim harus bilangan bulat lebih dari nol dan tidak boleh melebihi sisa pengadaan.');
 if(!attachment||attachment.encoding==='utf8'&&!attachment.content.trim())throw Error('Unggah dokumen atau isi teks bukti untuk mencatat pengiriman.');
 await execute('EvidenceAnchoring','createDistribution',[id,f.procurement,f.school,f.quantity,attachment.digest]);
 await saveDistributionName(id,name);
 setPartialDelivery(false);setPartialQuantity('');
 });}}><div className="delivery-form-columns"><fieldset className="delivery-route"><legend><School size={16}/> Tujuan pengiriman</legend><Field name="distribution" label="Identitas distribusi"/><label>Pengadaan<select name="procurement" required value={deliveryProcurement} onChange={e=>{setDeliveryProcurement(e.target.value);setPartialDelivery(false);setPartialQuantity('');}}><option value="">Pilih pengadaan</option>{w.procurements.map(p=><option key={p.id} value={p.id}>{named('procurement',p.id)} - {short(p.id)} · sisa {BigInt(p.quantity)-BigInt(p.allocated)}</option>)}</select></label><label>Sekolah tujuan<select name="school" required><option value="">Pilih sekolah</option>{w.entities.filter(e=>e.kind===3).map(e=><option key={e.id} value={e.id}>{named('school',e.id)} ? {short(e.id)}</option>)}</select></label></fieldset><fieldset className="delivery-quantity"><legend><Package size={16}/> Porsi pengiriman</legend><div className="delivery-portion-summary"><span>Sisa pengadaan</span><strong>{deliveryItem?deliveryRemaining.toLocaleString('id-ID'):'\u2014'} <small>porsi</small></strong></div>
 <label>Jumlah dikirim (porsi)<input name="quantity" type="number" min="1" max={deliveryItem?String(deliveryRemaining):undefined} required value={deliveryQuantity} readOnly={!partialDelivery} onChange={e=>setPartialQuantity(e.target.value)} aria-describedby="delivery-quantity-help"/></label>
 <small id="delivery-quantity-help">{deliveryItem?'Sisa pengadaan: '+deliveryRemaining.toLocaleString('id-ID')+' porsi.':'Pilih pengadaan untuk melihat sisa porsi.'}</small>
 <label className="delivery-partial-option"><input type="checkbox" checked={partialDelivery} disabled={!deliveryItem||deliveryRemaining<=0n} onChange={e=>{setPartialDelivery(e.target.checked);setPartialQuantity(e.target.checked?String(deliveryRemaining):'');}}/> Kirim sebagian</label>
 {partialDelivery&&<small>Masukkan jumlah porsi untuk pengiriman ini. Sisa porsi dapat dikirim kemudian.</small>}
 </fieldset></div><fieldset className="delivery-document"><legend><FileCheck size={16}/> Dokumen bukti</legend><DocumentInput key="distribution-document" textLabel="Isi dokumen bukti" onDocument={setAttachment}/></fieldset>{formAlert}{unsavedName&&<div role="status">Pengiriman tercatat, tetapi nama tampilan belum tersimpan. <button type="button" className="secondary" disabled={busy} onClick={()=>act(()=>saveDistributionName(unsavedName.id,unsavedName.name))}>Simpan nama lagi</button></div>}<div className="delivery-submit"><button disabled={busy}>Catat distribusi melalui wallet <ArrowUpRight size={17}/></button></div></form></section>}</>;
 if(page==='approvals')return <ApprovalCenter user={user} w={w} act={act} busy={busy} progress={progress}/>;
 if(page==='receipt')return <div className="two-columns"><section><h2>{user.role==='SCHOOL'?'Konfirmasi penerimaan':'Terbitkan token pengiriman'}</h2><p>Token tidak memberikan otorisasi tanpa akun sekolah tujuan dan tanda tangan wallet.</p><label>Distribusi<select name="distribution" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Pilih distribusi tercatat</option>{w.distributions.filter(d=>d.state===1).map(d=><option key={d.id} value={d.id}>{named('distribution',d.id)} - {short(d.id)} · {d.quantity} unit</option>)}</select></label>{(mutable||user.role==='SCHOOL')&&<button disabled={busy||!selected} onClick={()=>act(async()=>{const issued=await api('/qr',{distributionId:selected});setIssuedQr(issued);setQr(JSON.stringify(issued));progress('Token diterbitkan · berlaku 5 menit');})}>Terbitkan token QR</button>} {issuedQr&&<p role="status">Berlaku sampai {new Date(issuedQr.expiresAt).toLocaleString('id-ID')}. <button type="button" className="secondary" disabled={busy} onClick={()=>act(async()=>{await api('/qr/'+issuedQr.id+'/cancel',{});setIssuedQr(null);setQr('');progress('Token QR dibatalkan.');})}>Batalkan token ini</button></p>}{qrImage&&<img className="qr-image" src={qrImage} alt="Kode QR token distribusi sintetis"/>}{user.role==='SCHOOL'&&<Camera onToken={setQr}/>}<label>Token lengkap (masukan manual aman)<textarea aria-label="Token lengkap (masukan manual aman)" value={qr} onChange={e=>setQr(e.target.value)} placeholder="Tempel token JSON pengiriman di sini"/></label>{user.role==='SCHOOL'&&<ReceiptReview review={reviewReceiptToken(qr,user.scope,w.distributions)} quantity={received} accepted={accepted} onQuantity={setReceived} onAccepted={setAccepted}/>} {formAlert}{user.role==='SCHOOL'&&<button disabled={busy||!qr} onClick={()=>act(async()=>{let token;try{token=JSON.parse(qr);}catch{throw Error('Tempel token QR lengkap atau pindai ulang.');}
 const available=await api('/qr/consume',token);
 let tx;
 if(available.status==='pending'){progress('Menunggu konfirmasi blockchain');tx=await api('/qr/confirm',{token});}
 else{
  if(received!==''&&!/^[0-9]+$/.test(received))throw Error('Jumlah diterima harus integer positif atau nol.');
  const wallet=await signer(user);
  const t=await api('/signing/receipt',{distributionId:token.distributionId,accepted});
  if(received!=='')t.value.quantity=received;
  progress('Menunggu tanda tangan wallet');
  const signature=await wallet.signTypedData(t.domain,t.types,t.value);
  progress('Mengirim payload bertanda tangan');
  tx=await api('/qr/confirm',{token,receipt:t.value,signature});
 }
 for(let i=0;tx.status==='pending'&&i<25;i++){
  progress('Konfirmasi sedang diproses. Hash '+tx.hash);
  await new Promise(r=>setTimeout(r,1200));
  tx=await api('/qr/confirm',{token});
 }
 if(tx.status==='pending')throw Error('Konfirmasi masih diproses. Gunakan token yang sama untuk memeriksa status.');
 if(tx.status!=='confirmed')throw Error('Konfirmasi gagal. Periksa isian dan coba lagi dengan token yang sama.');
 announceConfirmed(tx);progress('Terkonfirmasi '+tx.hash);
 })}>Validasi token & tandatangani penerimaan</button>}</section><section><h2>Kontrol penerimaan</h2><ol className="instructions"><li>Pastikan sekolah tujuan dan versi distribusi benar.</li><li>Periksa jumlah dan digest dokumen pada detail distribusi.</li><li>Token kedaluwarsa atau replay akan ditolak.</li><li>Konfirmasi selesai setelah receipt blockchain berhasil.</li></ol><p className="muted">Jika kamera tidak dapat dibuka, gunakan token manual. Kedua cara tetap memakai pemeriksaan penerimaan yang sama.</p></section></div>;
 if(page==='evidence')return <><section className="evidence-form-card" aria-labelledby="evidence-form-title"><div className="evidence-form-header"><div><h2 id="evidence-form-title">Dokumen &amp; bukti</h2><p>Siapkan bukti untuk pengiriman yang sudah diterima sekolah.</p></div><span className="evidence-header-icon"><FileCheck size={32} aria-hidden="true"/></span></div><form className="evidence-form" onSubmit={e=>{const f=fields(e);act(async()=>{await api('/documents',{distributionId:f.distribution,...(attachment?{content:attachment.content,encoding:attachment.encoding,mediaType:attachment.mediaType}:{content:f.document})});const draft=await api('/ui/evidence-draft/'+f.distribution);const record={...draft,evidenceId:identifier(f.evidence),dossierDigest:fileDigest(f.dossier)},types={EvidenceRecordV2:evidenceSpec.fields.map(([name,type])=>({name,type}))};const s=await signer(user),domain={name:'SPPG Evidence',version:'1',chainId:(await api('/contracts')).chainId,verifyingContract:(await api('/contracts')).contracts.find((c:any)=>c.name==='EvidenceAnchoring').address};progress('Menunggu tanda tangan wallet');const signature=await s.signTypedData(domain,types,record);progress('Menyimpan bukti bertanda tangan');await api('/evidence',{record,signature});progress('Bukti tersimpan dan siap dikirim ke blockchain');});}}><div className="evidence-form-grid"><fieldset className="evidence-fields"><legend><ClipboardList size={16} aria-hidden="true"/> Rincian pengiriman</legend><label>Pengiriman yang sudah diterima<select name="distribution" required><option value="">Pilih pengiriman</option>{w.distributions.filter(d=>d.state===2&&!d.anchoringMethod).map(d=><option key={d.id} value={d.id}>{named('distribution',d.id)} &middot; {short(d.id)}</option>)}</select></label>
 <label>Kode bukti<input name="evidence" required placeholder="Contoh: BUKTI-001" aria-describedby="evidence-code-help"/></label>
 <small id="evidence-code-help">Gunakan kode berbeda untuk setiap bukti.</small>
 <label>Catatan bukti<textarea name="dossier" required placeholder="Contoh: Serah terima 60 porsi ke sekolah tujuan." rows={4}/></label>
 </fieldset>
 <fieldset className="evidence-document"><legend><FileText size={16} aria-hidden="true"/> Dokumen pengiriman</legend>
 <DocumentInput key="evidence-document" textLabel="Atau masukkan teks dari dokumen asli" onDocument={setAttachment} exactMatch plainLanguage/>
 </fieldset></div>
 {formAlert}
 <div className="evidence-form-footer"><p>Simpan bukti dengan tanda tangan. Setelah tersimpan, bukti bisa dikirim ke blockchain.</p>
 <button disabled={busy}>Periksa dan tandatangani bukti <ArrowUpRight size={17} aria-hidden="true"/></button></div>
 </form></section><section><h2>Status bukti</h2>{batchDialog&&<div className="batch-dialog-backdrop" onClick={()=>setBatchDialog(null)}><div className="batch-dialog" role="dialog" aria-modal="true" aria-labelledby="batch-dialog-title" aria-describedby="batch-dialog-message" onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Escape')setBatchDialog(null);}}><span className={'batch-dialog-icon '+(batchDialog.ok?'success':'failure')} aria-hidden="true">{batchDialog.ok?'?':'!'}</span><h3 id="batch-dialog-title">{batchDialog.ok?'Berhasil masuk antrean':'Belum masuk antrean'}</h3><p id="batch-dialog-message">{batchDialog.message}</p><button type="button" autoFocus onClick={()=>setBatchDialog(null)}>Mengerti</button></div></div>}<p>Antrekan bukti yang sudah ditandatangani, lalu kirim batch melalui wallet.</p>{batchMessage&&<p role="status" className="transaction">{batchMessage}</p>}{formAlert}<Table headers={['Kode bukti','Pengiriman','Status','Tindakan']} rows={w.evidence.map(e=>[<Code value={e.id}/>,<ResourceName kind="distribution" id={e.distribution_id} canEdit={mutable}/>,e.status==='anchored'?'Anchored':'Tersimpan · belum anchored',<div className="row-actions"><button disabled={busy||e.status==='anchored'||e.queue_status==='waiting'||e.queue_status==='pending'} onClick={()=>act(async()=>sendPrepared(user,await api('/anchors/individual/prepare',{evidenceId:e.id}),progress))}>Anchor individual</button><button className="secondary" disabled={busy||e.status==='anchored'||e.queue_status==='waiting'||e.queue_status==='pending'} onClick={()=>{setBatchMessage('');void act(async()=>{try{const result=await api('/batches/queue',{evidenceId:e.id});if(!result.queued)throw Error('Bukti belum dapat ditambahkan. Status antrean: '+result.status);const name=named('distribution',e.distribution_id);const message=name+' berhasil ditambahkan ke antrean. Bukti akan anchored setelah batch dikonfirmasi.';setBatchMessage(message);setBatchDialog({ok:true,message});progress('Evidence masuk antrean batch');}catch(error){setBatchDialog({ok:false,message:explain(error)});throw error;}});}}>{e.queue_status==='waiting'?'Sudah di antrean':e.queue_status==='pending'?'Menunggu konfirmasi':'Antrekan batch'}</button></div>])}/><div className="section-actions"><button disabled={busy||!w.evidence.some(e=>e.queue_status==='waiting')} onClick={()=>{setBatchMessage('');void act(async()=>{const r=await api('/batches/prepare',{force:true});if(!r.ready){progress('Batch masih menunggu batas waktu');return;}await sendPrepared(user,r.transaction,progress);setBatchMessage('Batch berhasil dikonfirmasi.');});}}>Tinjau & kirim batch sekarang</button></div></section></>;
 if(page==='verification')return <Verification w={w} act={act} busy={busy} progress={progress}/>;
 if(page==='payment')return <><section><h2>Kelayakan pembayaran simulasi</h2><p>Unit pembukuan integer. Tidak ada transfer uang pemerintah, token, atau cryptocurrency.</p><Table headers={['Distribusi','Receipt','Evidence','Status pembayaran']} rows={w.distributions.map(d=>[<ResourceName kind="distribution" id={d.id} canEdit={mutable}/>,states[d.state],d.anchoringMethod?'Anchored':'Belum anchored',d.settled?'Diselesaikan':d.authorized?'Diotorisasi':d.state!==2?'Diblokir: receipt belum memenuhi':!d.anchoringMethod?'Diblokir: evidence belum anchored':'Memerlukan approval pembayaran'])}/></section>{mutable&&w.paymentBinding&&w.paymentBinding.current.toLowerCase()!==w.paymentBinding.target.toLowerCase()&&<PaymentSetup user={user} binding={w.paymentBinding} act={act} busy={busy} progress={progress} error={formAlert}/>}
 {mutable&&(!w.paymentBinding||w.paymentBinding.current.toLowerCase()===w.paymentBinding.target.toLowerCase())&&<section><h2>Otorisasi & settlement</h2><form onSubmit={e=>{const f=fields(e);act(async()=>{const d=w.distributions.find(x=>x.id===f.distribution);if(!d)throw Error("Distribusi tidak ditemukan dalam scope aktif.");if(f.action==='settle')return execute('PaymentAuthorization','settle',[d.id]);const proof=await api('/evidence/'+d.evidenceId+'/proof');if(f.request)return execute('PaymentAuthorization','authorize',[d.id,d.evidenceId,f.request]);return request(user,'PaymentAuthorization','PAYMENT',d.id,hash(['bytes32','bytes32','bytes32'],[d.id,d.evidenceId,proof.leaf]),progress);});}}><div className="form-grid"><label>Distribusi eligible<select required name="distribution"><option value="">Pilih record</option>{w.distributions.filter(d=>d.state===2&&d.anchoringMethod&&!d.settled).map(d=><option key={d.id} value={d.id}>{named('distribution',d.id)} ? {short(d.id)}</option>)}</select></label><label>Tindakan<select name="action"><option value="authorize">Ajukan / eksekusi otorisasi</option><option value="settle">Settlement setelah otorisasi</option></select></label><Field name="request" label="ID approval (kosong untuk mengajukan)" required={false}/></div><ApprovalPicker w={w} user={user} busy={busy} contract="PaymentAuthorization" action="PAYMENT" resolve={async f=>{const d=w.distributions.find(x=>x.id===f.distribution);if(!d)throw Error('Pilih distribusi terlebih dahulu.');const proof=await api('/evidence/'+d.evidenceId+'/proof');return{subject:d.id,payload:hash(['bytes32','bytes32','bytes32'],[d.id,d.evidenceId,proof.leaf])};}}/><button disabled={busy||!w.distributions.some(d=>d.state===2&&d.anchoringMethod&&!d.settled)}>Proses pembayaran simulasi</button></form></section>}</>;
 if(page==='audit')return <AuditView/>;
 if(page==='network')return <><Observer/><NetworkPage/></>;
 if(page==='research')return <Research act={act}/>;
 return <Empty/>;
}
function Audit({filter,setFilter}:{filter:string;setFilter:(s:string)=>void}){const q=useQuery({queryKey:['audit'],queryFn:()=>api('/audit/events')});return <section><div className="section-heading"><h2>Event blockchain</h2><label className="search">Cari event, hash, block<input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Cari jejak yang ingin ditelusuri"/></label></div>{q.isPending?<LoadingRoute label="Memuat jejak audit…"/>:q.isError?<div role="alert" className="error">{explain(q.error)}</div>:<Table headers={['Block','Event','Transaksi','Detail']} rows={q.data.events.filter((e:any)=>JSON.stringify(e).toLowerCase().includes(filter.toLowerCase())).map((e:any)=>[e.block_number,e.event_name,<Code value={e.transaction_hash}/>,<details><summary>Payload audit</summary><pre>{JSON.stringify(e.payload,null,2)}</pre></details>])}/>}<p className="muted">Maksimal 100 event terakhir. Event blockchain berbeda dari log aplikasi.</p></section>;}
function NetworkPage(){
 const q=useQuery({queryKey:['network'],queryFn:()=>api<NetworkSnapshot>('/network/validators'),refetchInterval:15000});
 return <section className="network-monitor" aria-labelledby="network-title">
  <div className="network-monitor-header">
   <div><h2 id="network-title">Empat institusi. Satu ledger.</h2><p>Pantau koneksi validator dan kesesuaian catatan blockchain.</p></div>
   <span className="network-protocol">QBFT &middot; Jaringan berizin</span>
  </div>
  {q.isPending?<LoadingRoute label="Menghubungkan jaringan?"/>:q.isError?<div className="error">{explain(q.error)}</div>:<>
   <NetworkTopology snapshot={q.data}/>
   <div className="network-readings">
    <h3>Rincian validator</h3>
    <Table headers={['Institusi','RPC','Blok','ID jaringan','Latensi RPC']} rows={q.data.validators.map(v=>[v.institution,v.available?'Tersedia':'Tidak tersedia',v.height??'?',v.chainId??'?',v.latencyNs?(Number(v.latencyNs)/1e6).toFixed(1)+' ms':'?'])}/>
    <details><summary>Keanggotaan validator dan hash blok pembanding</summary><pre>{JSON.stringify(q.data,null,2)}</pre></details>
   </div>
  </>}
  <p className="network-update">Pembaruan terakhir {q.dataUpdatedAt?new Date(q.dataUpdatedAt).toLocaleTimeString('id-ID'):'?'}.</p>
 </section>;
}
function Research({act}:{act:(f:()=>Promise<unknown>)=>Promise<void>}){const q=useQuery({queryKey:['research'],queryFn:()=>api('/research/export')});return <><ResearchArchive/><ResearchFacts/><section><p className="eyebrow">DIAGNOSTIK INTEGRASI · BUKAN BENCHMARK UTAMA</p><h2>Laboratorium evidence anchoring</h2><p>Individual dan Merkle batching memvalidasi record dengan aturan bisnis yang sama. Jumlah transaksi tidak sama dengan throughput record.</p><div className="comparison"><div><strong>Individual</strong><p>Satu record tervalidasi per transaksi.</p></div><div><strong>Merkle batching</strong><p>1–30 record; validasi total tetap linear.</p></div></div><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act(()=>api('/research/experiments',{datasetId:f.get('dataset'),scope:f.get('scope'),metadata:{diagnostic:true}}));}}><div className="form-grid"><Field name="dataset" label="Identitas dataset"/><label>Lingkup pengukuran<select name="scope"><option value="anchoring-only">Anchoring saja</option><option value="business-workflow">Workflow lengkap</option></select></label></div><button>Catat metadata eksperimen</button></form><small>Tidak menjalankan eksperimen otomatis. Ukuran batch/waktu tunggu dikelola konfigurasi backend.</small></section><section><div className="section-heading"><h2>Observasi yang tersedia</h2><div className="row-actions"><button className="secondary" disabled={!q.data} onClick={()=>download('sppg-diagnostics.json',q.data)}>Ekspor JSON</button><button className="secondary" disabled={!q.data} onClick={()=>act(()=>exportCsv())}>Ekspor CSV</button></div></div>{q.isPending?<LoadingRoute label="Memuat data penelitian…"/>:q.isError?<p className="error">{explain(q.error)}</p>:<><GasChart rows={q.data.observations}/><ResearchMeasurements observations={q.data.observations} experiments={q.data.experiments||[]}/><Table headers={['Waktu','Lingkup','Strategi','Gas','Status']} rows={q.data.observations.slice(-30).reverse().map((o:any)=>[new Date(o.created_at).toLocaleString('id-ID'),o.metrics.scope||'—',o.metrics.strategy||'—',o.metrics.gasUsed||'Tidak diukur',o.metrics.status||'Metadata'])}/><details><summary>Metadata eksperimen & observasi lengkap</summary><pre>{JSON.stringify(q.data,null,2)}</pre></details></>}</section></>;}

const entityCategories = [
 {value:1,label:'SPPG'},
 {value:2,label:'Vendor'},
 {value:3,label:'Sekolah'},
];

function RegisteredEntities({entities}:{entities:Workspace['entities']}){
 const [category,setCategory]=useState(0);
 const visible=category?entities.filter(entity=>entity.kind===category):entities;

 return <section>
  <div className="section-heading">
   <h2>Entitas terdaftar</h2>
   <label className="entity-category-filter">Jenis entitas
    <select value={category} onChange={event=>setCategory(Number(event.target.value))}>
     <option value={0}>Semua jenis</option>
     {entityCategories.map(({value,label})=><option key={value} value={value}>{label}</option>)}
    </select>
   </label>
  </div>
  <Table headers={['Identitas','Jenis','Status']} emptyText="Belum ada entitas untuk jenis ini." rows={visible.map(entity=>{
   const {id,kind,active,canEditName}=entity;
   const identity=kind===2
    ? <VendorNames key={id} id={id} canEdit={!!canEditName}/>
    : kind===1||kind===3
     ? <ResourceName key={id} kind={kind===1?'sppg':'school'} id={id} canEdit={!!canEditName} showReference/>
     : <Code value={id}/>;
   return [identity,entityCategories.find(item=>item.value===kind)?.label??'Entitas',
    <span className={active?'status good':'status warning'}>{active?'Aktif':'Nonaktif'}</span>];
  })}/>
 </section>;
}

function accountScopeBinding(fields:Record<string,string>){
 const wallet=fields.account.trim(),entity=fields.scope.trim();
 if(!isAddress(wallet))throw Error('Isi alamat wallet akun yang valid.');
 if(!entity)throw Error('Isi ID SPPG atau sekolah tujuan.');
 const account=getAddress(wallet),scope=identifier(entity),roles=fields.role==='school'?16:fields.role==='vendor'?8:70;
 return {account,scope,roles,subject:zeroPadValue(account,32).toLowerCase(),payload:hash(['address','uint8','bytes32','uint256','bool'],[account,0,scope,roles,true])};
}

function budgetAllocationBinding(fields:Record<string,string>){
 if(!fields.sppg.trim())throw Error('Isi identitas SPPG untuk anggaran.');
 if(!/^\d+$/.test(fields.amount)||BigInt(fields.amount)<=0n)throw Error('Isi nominal Rupiah dengan bilangan bulat lebih dari nol.');
 const subject=identifier(fields.sppg);
 return {subject,payload:hash(['bytes32','uint256'],[subject,fields.amount])};
}

function clearSelectedApproval(event:React.FormEvent<HTMLFormElement>){
 const requestField=event.currentTarget.elements.namedItem('request') as HTMLInputElement;
 if(event.nativeEvent.target!==requestField)requestField.value='';
}

function Governance({user,busy,act,progress}:{
 user:User;
 busy:boolean;
 act:(f:()=>Promise<unknown>)=>Promise<void>;
 progress:(s:string)=>void;
}){
 const names=useResourceNames(user.role==='SPPG');
 const pendingBudgetName=useRef<{requestId:string;payload:string}|null>(null);
 if(user.role!=='SPPG')return null;
 const activeScope=user.scope||'';
 const activeName=resourceName(names.data?.names,'sppg',activeScope);

 function configureScope(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=Object.fromEntries(new FormData(event.currentTarget)) as Record<string,string>;
  act(async()=>{
   const {account,scope,roles,subject,payload}=accountScopeBinding(form);
   if(!form.request)return request(user,'InstitutionRegistry','GOVERN',subject,payload,progress);
   await transact(user,'InstitutionRegistry','configureAccount',[account,0,scope,roles,true,form.request],progress);
   await api('/wallet/refresh',{});
  });
 }

 function allocateBudget(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=Object.fromEntries(new FormData(event.currentTarget)) as Record<string,string>;
  act(async()=>{
   const {subject,payload}=budgetAllocationBinding(form);
   if(form.request)return transact(user,'EvidenceAnchoring','allocateBudget',[subject,form.amount,form.request],progress);
   const name=form.budgetName.trim().normalize('NFC');
   if(!name||name.length>80)throw Error('Isi nama anggaran, maksimal 80 karakter.');
   const pending=pendingBudgetName.current;
   let requestId=pending?.payload===payload?pending.requestId:undefined;
   if(!requestId){
    const transaction=await request(user,'EvidenceAnchoring','BUDGET',subject,payload,progress);
    requestId=transaction.events?.find((event:{name:string;args:string[]})=>event.name==='Requested')?.args[0];
    if(!requestId){progress('Pengajuan tercatat. Temukan ID-nya di Pusat Persetujuan.');return;}
    pendingBudgetName.current={requestId,payload};
   }
   try{
    await api('/ui/resource-names/budget-request/'+requestId,{name},{method:'PUT'});
    pendingBudgetName.current=null;
   }catch(error){
    if(error instanceof ApiError&&error.code==='RESOURCE_NAME_CONFLICT'){
     const {names:labels}=await api<{names:ResourceLabel[]}>('/ui/resource-names');
     if(resourceName(labels,'budget-request',requestId)===name){pendingBudgetName.current=null;return;}
    }
    progress('Pengajuan tercatat. Klik Ajukan / alokasikan anggaran lagi dengan isian yang sama untuk mencoba menyimpan namanya.');
   }
  });
 }

 async function findBudgetApproval(fields:Record<string,string>){
  const binding=budgetAllocationBinding(fields);
  const name=fields.budgetName.trim().normalize('NFC').toLocaleLowerCase('id-ID');
  if(!name)return binding;
  const {names:labels}=await api<{names:ResourceLabel[]}>('/ui/resource-names');
  const requestIds=labels.filter(label=>label.kind==='budget-request'&&label.name.toLocaleLowerCase('id-ID')===name).map(label=>label.resource_id);
  return {...binding,requestIds};
 }

 return <details className="dispute-panel governance-panel">
  <summary>
   <span className="dispute-icon" aria-hidden="true"><ShieldCheck size={22}/></span>
   <span><strong>Lingkup akses &amp; anggaran</strong><small>Pengaturan lanjutan yang memerlukan persetujuan institusi.</small></span>
   <ChevronDown className="dispute-chevron" size={19} aria-hidden="true"/>
  </summary>
  <div className="dispute-body">
   <section aria-labelledby="account-scope-title">
    <h2 id="account-scope-title">Scope akun aplikasi</h2>
    <p>Tentukan SPPG atau sekolah yang boleh dilayani oleh wallet akun ini.</p>
    <form onSubmit={configureScope} onChange={clearSelectedApproval}>
     <label>Alamat wallet akun<input name="account" required placeholder="0x?"/></label>
     <label>Peran akun<select name="role"><option value="operator">Operator SPPG</option><option value="school">Petugas sekolah</option><option value="vendor">Vendor</option></select></label>
     <label>SPPG, sekolah, atau vendor tujuan
      <input name="scope" required aria-describedby="account-scope-help"/>
      <small id="account-scope-help">Salin ID dari detail entitas terdaftar sesuai peran akun.</small>
     </label>
     <label>ID persetujuan konfigurasi<input name="request"/><small>Kosongkan saat mengajukan. Setelah disetujui, cari persetujuan berdasarkan isian di atas.</small></label>
     <ApprovalPicker user={user} busy={busy} contract="InstitutionRegistry" action="GOVERN" resolve={accountScopeBinding}/>
     <button disabled={busy}>Ajukan / terapkan lingkup akses</button>
    </form>
   </section>
   <section aria-labelledby="budget-allocation-title">
    <h2 id="budget-allocation-title">Alokasi anggaran simulasi</h2>
    <p>Tetapkan anggaran simulasi untuk SPPG yang dipilih.</p>
    <form key={activeScope} onSubmit={allocateBudget} onChange={clearSelectedApproval}>
     <label>SPPG aktif untuk anggaran
      {activeName&&<strong>{activeName}</strong>}
      <input name="sppg" value={activeScope} readOnly aria-describedby="budget-scope-help"/>
      <small id="budget-scope-help">ID SPPG diambil dari lingkup akun operator.</small>
     </label>
     <label>Nama anggaran<input name="budgetName" maxLength={80} placeholder="Contoh: Tambahan anggaran Pengadaan-01"/><small>Isi saat mengajukan. Untuk persetujuan lama tanpa nama, biarkan kosong saat mencari.</small></label>
     <Field name="amount" label="Nominal anggaran (Rp simulasi)" type="number"/>
     <label>ID persetujuan anggaran<input name="request"/><small>Kosongkan saat mengajukan. Setelah disetujui, cari berdasarkan nama dan nominal anggaran.</small></label>
     <ApprovalPicker user={user} busy={busy} contract="EvidenceAnchoring" action="BUDGET" resolve={findBudgetApproval}/>
     <button disabled={busy||!activeScope}>Ajukan / alokasikan anggaran</button>
    </form>
   </section>
  </div>
 </details>;
}

function GasChart({rows}:{rows:any[]}){const points=rows.filter(o=>o.metrics.scope==='anchoring-only'&&o.metrics.gasUsed&&o.metrics.acceptedRecords>0).slice(-12);if(!points.length)return <Empty text="Belum ada observasi gas anchoring yang lengkap."/>;const max=Math.max(...points.map(p=>Number(p.metrics.gasUsed)/p.metrics.acceptedRecords));return <figure className="gas-chart"><figcaption>Gas per accepted record ? diagnostik integrasi, bukan hasil komparatif terkontrol</figcaption>{points.map(p=>{const value=Number(p.metrics.gasUsed)/p.metrics.acceptedRecords;return <div key={p.id}><span>{p.metrics.strategy||'Anchoring'}</span><meter value={value} max={max} min={0} aria-label={String(value)+' gas per record'}/><strong>{Math.round(value).toLocaleString('id-ID')}</strong></div>;})}</figure>;}
