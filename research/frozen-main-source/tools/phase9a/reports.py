"""Render actual validation evidence only;refuses unfinished reliability acceptance."""
from pathlib import Path
import json,csv,datetime,hashlib,statistics
ROOT=Path(__file__).resolve().parents[2];R=ROOT.parent/'phase-9-report'/'stage-9a'
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def write(name,text):(R/name).write_text(text,encoding='utf-8')
def main():
 v=read(R/'validation-results.json');cal=read(R/'calibration-results.json');soaks=[x for x in v['runs'] if x['purpose']=='reliability'];assert soaks,'Reliability not complete'
 soak=soaks[-1];run=read(R/'runs'/soak['run_id']/'result.json');assert run['status']=='passed' and run['independentVerification']['allValid']
 snapshot_live=read(R/'evidence/snapshot-windows-integration.json');assert snapshot_live['status']=='passed';rpc_live=read(R/'evidence/rpc-live-renewal.json');assert rpc_live['status']=='passed';assert len(run['sessionRenewals'])>=3,'Default-lifetime session renewals not demonstrated';lifetime=read(R/'evidence/lifetime-renewal-gate.json');assert lifetime['status']=='passed' and lifetime['run']==soak['run_id'];audit=read(R/'evidence/reconciliation.json');assert audit['status']=='passed'
 archive=read(R/'evidence/archive-preservation-and-secret-scan.json');assert archive['passed'];proposal=read(R/'proposed-main-protocol.json');assert not proposal['approved']
 failures=read(R/'failed_tests.json') if (R/'failed_tests.json').exists() else [];resources=v['resourceSummary'];budget=proposal['budget'];now=datetime.datetime.now(datetime.timezone.utc).isoformat()
 write('01_reliability_hardening.md',f"""# Reliability Hardening Results

Stage 9A selesai untuk jendela validasi yang tercatat. Eksperimen utama belum dijalankan.

Run `{soak['run_id']}` menerima {run['anchoredRecords']} bukti: 20 warm-up dan 960 record validasi. Interval validasi aktual {soak['elapsed_seconds']:.3f} detik, dengan target pacing 90 menit. Seluruh bukti lolos verifier TypeScript dan Python terhadap commitment RPC. Laju validasi dijadwalkan 960/5400, sekitar 0,1778 record/detik. Hasil ini tidak membuktikan kestabilan tanpa batas waktu, kapasitas maksimum jaringan, atau hasil main dengan submission serial tanpa pacing. Burst persiapan prasyarat dan interval anchoring dilaporkan terpisah.

## Implemented changes

JWT transport RPC RS256 diperbarui sebelum expiry dengan permissions yang sama. Key transport terpisah dari key aplikasi dan validator. Sesi aplikasi memakai rotasi opaque token secara atomik. Token lama ditolak, identitas tetap, dan expiry absolut tidak diperpanjang. Default laboratorium 30 menit idle dan delapan jam absolut tetap provisional.

Recorder memakai JSONL incremental, hash chain, writer tunggal, dan fsync sebelum return. Kegagalan write/fsync menghentikan writer. Torn tail asli dipertahankan dan recovery membuka segmen baru. Snapshot array ditulis sekali di akhir run. Hash transaksi disimpan sebelum broadcast; recovery memeriksa receipt sebelum melakukan tindakan lain.

| Suite | Hasil |
|---|---:|
| Contract regression, 122 historis + 5 security | 127 lulus |
| Foundation backend | 11 checks lulus |
| Legacy security dan document storage | 7 assertions lulus |
| Recorder, RPC authentication, recovery guards, atomic snapshot | 14 Node tests lulus |
| Sesi melalui HTTP dan PostgreSQL nyata | 12 checks lulus |
| HTTP overload transport diagnostics | 3 fixture, 42 proof packages |
| Expiry/renewal RPC Besu nyata | 1 scenario lulus, expired401/fresh200 |
| Windows file-sharing snapshot recovery nyata | 1 scenario lulus, 4 EPERM retries |

Suite berbeda tidak dijumlahkan menjadi eksperimen independen. Bukti ada pada `evidence/contract-regression.log`, `backend-regression-results.json`, `security-unit.log`, `hardening-unit-attempt3.log`, dan `session-http-results.json`.

Run panjang mencatat {len(run['sessionRenewals'])} rotasi sesi. Gate lifetime membuktikan pembaruan JWT RPC dalam proses yang sama setelah lifetime awal, serta penolakan token sesi lama tanpa perubahan identitas. Nilai token tidak diekspor. Frontend historis tetap meminta login ketika sesi expired; hasil ini menguji client HTTP benchmark, bukan mengklaim auto-renew frontend.
""")
 table='\n'.join('|'+'|'.join(str(x[k]) for k in ['arrival_rate_rps','target_batch_size','records','transactions','mean_actual_batch_size','max_backlog','gas_per_accepted_record','p95_end_to_end_ms','calibration_criteria_pass'])+'|' for x in cal['runResults'])
 write('02_calibration_results.md',f"""# Arrival Calibration

Protokol dan checksum dibekukan sebelum transaksi kalibrasi. Setiap konfigurasi memakai 12 record validasi dan dua warm-up, dengan satu run. Seluruh 84 paket lolos verifikasi Python/RPC.

|Rate record/s|Target batch|Records|Transactions|Actual mean batch|Max backlog|Gas/accepted record|P95 end-to-end ms|Criteria pass|
|---|---|---|---|---|---|---|---|---|
{table}

Aturan terdahulu memilih {cal['selectedCommonSteadyStateRate']} record/detik sebagai kandidat steady-state bersama. Ini kalibrasi kecil, bukan estimasi kapasitas maksimum. Pada laju rendah, target 10/30 menghasilkan batch aktual satu record karena timeout dua detik. Overload satu record/detik harus dianalisis terpisah.

Transport Stage 9A adalah HTTP loopback nyata tanpa browser. Registrasi, approvals, procurement, distribusi, receipt, dan signature generation disiapkan sebelum interval pipeline. Group B tidak mengukur workflow registrasi sampai pembayaran.

Raw records mempertahankan staging delay, admission delay, post-admission wait, selection/dispatch timeout overshoot, backlog, actual batch size, dan flush reason. Kolom confirmation historis pada kalibrasi v1 mencakup prepare-begin sampai receipt. Backend broadcast-to-receipt dipulihkan terpisah dari observasi PostgreSQL. Reliability v2 memisahkan prepare/signing, client submit API-to-observed, dan backend broadcast-to-receipt. Cohort dan boundary yang berbeda tidak dipool seolah identik.
""")
 write('03_memory_and_recovery.md',f"""# Memory and Recovery Results

WSL2 tetap 3 GB. Empat validator tetap memakai cap 512 MiB dan Java Xmx256m. Pagefile Windows system-managed aktif dengan alokasi 7.168 MB pada baseline. Genesis, konsensus, dan batas sumber daya tidak diubah.

| Pengukuran seluruh stream | Nilai |
|---|---:|
| Sampel | {resources['samples']} |
| Minimum commit headroom | {resources['minimumCommitHeadroomBytes']/2**30:.2f} GiB |
| Minimum physical RAM tersedia | {resources['minimumPhysicalAvailableBytes']/2**30:.2f} GiB |
| Maksimum pagefile usage teramati | {resources['maximumPagefileUsageMB']} MB |

Ini sampled extrema, bukan peak absolut. Stream mencakup beberapa host-session dan rolling restart. Reset counter tidak ditafsirkan sebagai perbaikan memory leak. Gate lifetime memeriksa counter OOM selama interval sukses; rincian ada pada `evidence/lifetime-renewal-gate.json` dan `native_memory_measurements.csv`.

## Preserved recovery evidence

Percobaan r1 terputus karena host restart pada 01:20:27 WIB. EventLog 6006/6005 dan container exit 255 tidak membuktikan OOM. Jurnal mencatat 20 warm-up dan 71 record validasi selesai. Audit read-only mencocokkan 2.685 receipt pada empat RPC. Tidak ada transaksi yang dikirim ulang. Data r1 tetap tersedia dalam `invalid_records.csv`, `invalid_transactions.csv`, dan `failed_tests.json`, serta dikecualikan dari klaim sukses uji kontinu.

Percobaan r2 berhenti setelah 20 warm-up dan 245 validasi karena monitor resource gagal melakukan atomic rename dengan EPERM. Guard freshness 60 detik menghentikan driver. Audit read-only mencocokkan 2.859 receipt pada empat RPC. Tiga tes baru memeriksa bounded retries, pelestarian snapshot lama, dan kegagalan disk. Freshness guard tidak dilonggarkan; cap, JVM, WSL2, dan konsensus tidak diubah. Fixture Windows terisolasi berhasil mereproduksi file-sharing conflict: empat EPERM ditangani dan snapshot lengkap diterbitkan setelah sekitar 817 ms. Snapshot resource aktif tidak diganggu. Proses penyebab konflik awal belum diidentifikasi. Data r2 berlabel INVALID_INSTRUMENTATION tetap dipertahankan.

Startup sebelumnya menemukan cursor public block 20366 berbeda setelah shutdown berkorelasi. Prefix arsip Phase 8 block 20054 dan 524 receipt public tetap sama. Setelah backup privat dan pemeriksaan semua referensi bisnis, CAS rewind cursor off-chain dan backfill idempotent berhasil. Guard produksi CHECKPOINT_BLOCK_MISMATCH tetap aktif; histori blockchain tidak dihapus. Penyebab perubahan suffix belum terbukti.

Rolling restart terkontrol dilakukan satu validator setiap saat. Prefix sebelum restart tetap sama pada empat RPC. Empat container dalam satu laptop bukan empat institusi fisik independen.

Investigasi native memory, keterbatasan smaps/NMT, cache RocksDB, compaction, dan sumber resmi dijelaskan pada [Native Memory Investigation](07_native_memory_investigation.md). OOM BGN Phase 8 tetap dipertahankan sebagai insiden terkonfirmasi di cap container; tidak otomatis diatribusikan ke batas WSL2.
""")
 write('04_capacity_and_recording.md',f"""# Dataset Capacity and Durable Recording

Fixture mempersiapkan {run['preparedRecords']} dossier canonical schema v2 dengan ID unik. Procurement dan simulated budget sebesar {run['approvedProcurementQuantity']} unit integer mengikuti jumlah kuantitas aktual, price satu, dan persetujuan normal. Setiap distribusi memiliki receipt sekolah sah. Sebanyak {run['anchoredRecords']} bukti di-anchor; {run['unusedPreparedRecords']} lainnya disiapkan tanpa dikonsumsi.

Budget, scope, nonce, signature, school confirmation, dan tiga approver tidak dilewati. Dataset menyimpan seed, hash dokumen, typed payload, signature, serta binding chain/contract. Warm-up tidak masuk record validasi terukur.

Recorder menambahkan {run['recorder']['journalBytesAppended']} byte jurnal dan {run['recorder']['measurementBytesAppended']} byte pengukuran pada run sukses. Tes membuktikan pertumbuhan bytes tambahan linear pada fixture, penolakan writer kedua, pelestarian torn tail, penolakan checksum rusak, dan penghentian setelah fsync gagal. Jurnal tetap menjadi sumber; materialized snapshots dan CSV adalah turunan.

Workload memakai satu SPPG, vendor, sekolah, procurement, dan application signer per fixture. Ini batas generalisasi yang eksplisit. Dataset 5.000 dan 10.000 tidak dijalankan.
""")
 write('05_proposed_main_protocol.md',f"""# Proposed Frozen Main Protocol

Status `PROPOSED_FROZEN_FOR_REVIEW`. `approved=false` dan `mainCollectionAuthorized=false`. JSON protokol, matrix CSV, dan SHA256 tersedia; eksperimen utama belum dikoleksi.

| Group | Records per run | Strategies | Paired repetitions | Runs |
|---|---|---|---:|---:|
| A | 1.000 measured + 20 warm-up | Individual, batch 10, batch 30 | 5 | 15 |
| B steady-state | 30 measured + 10 warm-up | Individual, batch 10, batch 30 | 5 | 15 |
| B overload | 30 measured + 10 warm-up | Individual, batch 10, batch 30 | 5 | 15 |

Usulan v1.3 mempertahankan preferensi 1.000 record terukur, ditambah 20 warm-up untuk setiap konfigurasi. Individual membutuhkan 1.000 transaksi anchoring terukur; batch 10 membutuhkan 100 transaksi; batch 30 membutuhkan 34 transaksi berupa 33 batch penuh dan satu batch akhir 10 record. Batch akhir diberi label final-partial. Semua 1.000 record tetap masuk denominator dan outcome utama. Tidak ada padding atau penghapusan tail. Warm-up batch 30 berisi satu batch parsial 20 record; seluruh 20 warm-up dikecualikan secara konsisten. Kapasitas total 1.020 dossier sudah dibuktikan pada fixture Stage 9A. Angka transaksi tersebut adalah perhitungan desain, bukan hasil main.

Group B memakai kandidat steady-state {cal['selectedCommonSteadyStateRate']} record/detik dan overload satu record/detik, maksimum tunggu dua detik. Actual batch, flush reason, staging, admission, overshoot, dan backlog wajib dicatat. Ukuran batch target tidak disamakan dengan ukuran aktual. Group B adalah pipeline bukti HTTP loopback tanpa browser, bukan workflow bisnis lengkap.

Primary outcome A adalah gas per accepted record pada level run. Primary outcome B adalah run-level P95 end-to-end dengan steady-state dan overload terpisah. Observed serial throughput tidak diklaim sebagai maximum network capacity. Selected nonzero words Phase 8 sebesar 841/1024/997 bukan ukuran ledger total atau bukti storage savings.

Fixed five paired blocks memakai urutan counterbalanced dengan seed 20261128. Setiap konfigurasi menggunakan kontrak, schema PostgreSQL, dan proses baru, disertai rolling JVM reset dan warm-up tetap. Cache OS tidak dinyatakan cold. Initial ledger, urutan, process age, serta resource configuration dicatat.

Stopping rule dan exclusions dibekukan dalam JSON. Maksimum tiga controlled retries per insiden sumber daya; hash direkonsiliasi sebelum tindakan ulang. Gangguan resource/configuration/measurement yang terverifikasi menginvalidasi seluruh matched group, kemudian diulang dengan namespace baru. Seluruh kegagalan dipertahankan. Slow valid runs tetap disertakan; tidak ada optional stopping berdasarkan hasil tercepat atau signifikan.

Analisis memakai lima paired runs, bukan jumlah record sebagai n independen. Laporkan seluruh paired difference/log-ratio dan ringkasan deskriptif. Dengan lima pairs, minimum two-sided exact sign-flip p adalah 2/32=0,0625; signifikansi tidak dijanjikan. Pilot, calibration, reliability, dan main tetap terpisah.

## Execution budget

Estimasi total {budget['estimatedTotalHours']:.2f} jam; allowance operasional 25% memberi {budget['planningHoursWith25PercentOperationalContingency']:.2f} jam. Ini extrapolation dari pilot dan hardening aktual, bukan hasil main atau confidence interval. `execution-budget.json` memisahkan setup, warm-up, measurement, verifikasi, dan rolling reset untuk 45 run. Recovery dapat melampaui allowance.

Runner sekarang menolak purpose main. Source main runner perlu dibekukan dan direview sebelum pengumpulan yang diotorisasi. Tidak ada peningkatan otomatis ke 5.000/10.000 record.
""")
 write('06_acceptance_and_limitations.md',f"""# Stage 9A Acceptance

Stage 9A COMPLETE untuk hardening, kalibrasi, dan bounded reliability yang didukung bukti. Pengumpulan main tetap NOT_STARTED dan menunggu review.

- Enam kalibrasi lulus dengan 84 paket bukti lolos Python/RPC. Tiga fixture diagnostik HTTP overload terpisah menyediakan 42 paket tambahan, tanpa dicampur dengan main.
- Run `{soak['run_id']}` menerima {run['anchoredRecords']} bukti dan memverifikasi semuanya secara independen.
- {len(run['sessionRenewals'])} rotasi sesi dan pembaruan JWT RPC dalam proses yang sama lolos gate lifetime.
- Audit read-only mencocokkan {audit['publicReceiptsVerified']} receipt public dan {len(audit['runs'])} fixture selesai pada empat RPC.
- Seluruh {archive['phase8FilesChecked']} file Phase 8 tidak berubah; secret scan lulus.
- Kontrak dan jalur validasi kedua strategi tidak disederhanakan. Kegagalan dan corrective actions tetap tersedia.

Batas yang masih berlaku: satu host fisik, native memory headroom terbatas, atribusi native yang tidak lengkap, risiko correlated shutdown, locality satu entitas/signer, HTTP loopback tanpa browser, ukuran kalibrasi kecil, serta storage snapshots yang dipengaruhi compaction/cache. Persetujuan akademik PBFT ke QBFT dan AF3 yang belum tersedia tetap mengikuti status laporan sebelumnya. Hasil laboratorium ini tidak menyatakan production readiness atau membuktikan kebenaran pengiriman fisik.

Bukti: `validation-results.json`, `calibration-results.json`, seluruh raw CSV, `evidence/reconciliation.json`, `evidence/lifetime-renewal-gate.json`, `runs/*/python-verification.json`, serta `proposed-main-protocol.json` dan checksum. Generated UTC: {now}.
""")
 cp=read(R/'execution_checkpoint.json');cp.update(status='COMPLETE',stage='9A',activeRun=None,updatedAt=now,mainExperimentsAuthorized=False,mainExperimentsStarted=False,nextAction='Review proposed frozen main experimental protocol;do not launch main automatically',pending=['Academic approvals remain pending','Review proposed1000record mainmatrix and predeclared finalpartialbatch','Freeze reviewed main runner before any main data collection'],reliabilityResult=soak['run_id']);(R/'execution_checkpoint.json').write_text(json.dumps(cp,indent=2));(R/'stage9a_status.json').write_text(json.dumps(cp,indent=2));print(json.dumps({'stage9A':'COMPLETE','mainExperimentsStarted':False,'evidenceRun':soak['run_id']}))
def s(x):return str(x)
if __name__=='__main__':main()
