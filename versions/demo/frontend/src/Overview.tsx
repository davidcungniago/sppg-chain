import {MetricCard,RecordCard,SectionIntro,StatePanel,StatusBadge} from './DashboardUI';
import type {User,Workspace} from './api';

const names=['Tidak ada','Tercatat','Dikonfirmasi','Ditolak','Dalam sengketa','Diselesaikan'];
const short=(value:string)=>value.length>22?value.slice(0,10)+'…'+value.slice(-8):value;
type Task={title:string;detail:string;href:string;count:number};

export function Overview({user,w}:{user:User;w:Workspace}){
 const now=Date.now()/1000;
 const pendingApprovals=w.requests.filter(r=>r.state===0&&r.expiry>now&&!r.approved);
 const tasks:Task[]=[];
 if(user.role==='SPPG'){
  tasks.push({title:'Penerimaan menunggu sekolah',detail:'Terbitkan token dan lanjutkan konfirmasi penerimaan.',href:'#receipt',count:w.distributions.filter(d=>d.state===1).length});
  tasks.push({title:'Evidence siap diproses',detail:'Periksa dokumen, lalu pilih anchoring individual atau batch.',href:'#evidence',count:w.distributions.filter(d=>d.state===2&&!d.anchoringMethod).length});
  tasks.push({title:'Pembayaran simulasi siap ditinjau',detail:'Periksa receipt dan anchoring sebelum meminta otorisasi.',href:'#payment',count:w.distributions.filter(d=>d.state===2&&!!d.anchoringMethod&&!d.settled).length});
  tasks.push({title:'Persetujuan untuk ditindaklanjuti',detail:'Tinjau request aktif, termasuk yang sudah siap dieksekusi.',href:'#approvals',count:w.requests.filter(r=>r.state===0&&r.expiry>now).length});
 }else if(user.institution){
  const bit=1<<(user.institution-1);
  tasks.push({title:'Persetujuan menunggu tanda tangan',detail:'Periksa target, payload, institusi wajib, dan masa berlaku.',href:'#approvals',count:pendingApprovals.filter(r=>(r.required&bit)!==0&&(r.voted&bit)===0).length});
 }else if(user.role==='SCHOOL'){
  tasks.push({title:'Pengiriman menunggu penerimaan',detail:'Pindai QR, periksa sekolah dan jumlah, lalu tanda tangani.',href:'#receipt',count:w.distributions.filter(d=>d.state===1).length});
 }else if(user.role==='AUDITOR'||user.role==='INVESTIGATOR'){
  tasks.push({title:'Distribusi dalam sengketa',detail:'Telusuri bukti dan status sebelum mengambil tindakan sesuai kewenangan.',href:'#distribution',count:w.distributions.filter(d=>d.state===4).length});
 }else if(user.role==='RESEARCH'){
  tasks.push({title:'Tinjau arsip Phase 10',detail:'Bandingkan workload, gas, latensi, dan ukuran batch aktual.',href:'#research',count:0});
 }
 const active=tasks.filter(t=>t.count>0||user.role==='RESEARCH');
 const count=(n:number)=>w.truncated?`≥ ${n.toLocaleString('id-ID')}`:n.toLocaleString('id-ID');
 return <>
  <section className="overview-lead"><SectionIntro eyebrow="LINGKUP AKTIF" title="Perlu tindakan" description="Tugas berikutnya dihitung dari data yang dapat diakses akun ini. Pilih satu untuk membuka alur terkait." aside={user.scope&&<code title={user.scope}>{short(user.scope)}</code>}/>
   {active.length?<div className="task-grid">{active.map(task=><a className="task-card" href={task.href} key={task.href}><div><strong>{task.title}</strong><p>{task.detail}</p></div><span>{task.count>0?count(task.count):'Buka'} <span aria-hidden="true">↗</span></span></a>)}</div>:<StatePanel title="Tidak ada tugas mendesak" action={<a href={user.role==='VENDOR'?'#procurement':'#distribution'}>Lihat catatan dalam lingkup →</a>}>Status terbaru tetap dapat ditinjau melalui navigasi.</StatePanel>}
  </section>
  <section><SectionIntro title="Status operasional" description="Ringkasan state kontrak dan indeks event pada lingkup akun ini."/><dl className="metric-grid"><MetricCard label="Distribusi" value={count(w.distributions.length)}/><MetricCard label="Menunggu penerimaan" value={count(w.distributions.filter(d=>d.state===1).length)}/><MetricCard label="Evidence terjangkar" value={count(w.distributions.filter(d=>d.anchoringMethod>0).length)}/><MetricCard label="Settlement simulasi" value={count(w.distributions.filter(d=>d.settled).length)}/></dl>{w.truncated&&<p className="data-warning" role="status">Indeks mencapai batas pembacaan. Angka bertanda ≥ adalah jumlah minimum yang terlihat, bukan total lengkap.</p>}</section>
  <section><SectionIntro title="Distribusi terbaru" description="Buka detail pada halaman Distribusi untuk menelusuri status dan tindakan." aside={<a href="#distribution">Lihat semua →</a>}/>{w.distributions.length?<div className="record-grid">{w.distributions.slice(0,6).map(d=><RecordCard key={d.id} title={<span title={d.id}>{short(d.id)}</span>} status={<StatusBadge tone={d.state===4||d.state===3?'danger':d.state===2||d.state===5?'good':'warning'}>{names[d.state]||'Status tidak dikenal'}</StatusBadge>} meta={`Sekolah ${short(d.schoolId)} · ${d.quantity} unit sintetis`} details={<dl className="record-data"><div><dt>ID distribusi</dt><dd>{d.id}</dd></div><div><dt>ID pengadaan</dt><dd>{d.procurementId}</dd></div><div><dt>Evidence</dt><dd>{d.evidenceId||'Belum ada'}</dd></div></dl>}/>)}</div>:<StatePanel title="Belum ada distribusi">Catatan akan muncul setelah transaksi dikonfirmasi.</StatePanel>}</section>
  <p className="data-timestamp">Diperbarui {new Date(w.asOf).toLocaleString('id-ID')}. Data sintetis; integritas digital tidak membuktikan pengiriman fisik.</p>
 </>;
}
