# Failures and Limitations

## Preserved Attempts

1. Gate awal gagal:pagefile tidak aktif,Docker pipe tidak tersedia. Tidak ada eksperimen ketika gate gagal;baseline awal dipertahankan.
2. Correctness fixture awal memakai schoolReceiptHash berupa struct hash,sementara kontrak mengharuskan EIP712 digest lengkap. Kontrak menolak anchoring melalui mined revert hash 0xea4be930fecf6704f440c313cba236b5944d2bb543bc18b7a99da94c141c3e23. Ini generator defect,bukan kontrak defect atau OOM. Jurnal dan attempt1 dipertahankan.
3. Attempt resume menolak menyambung fase measurement-started dari proses lain. Tidak ada anchoring ulang pada fixture invalid. Attempt2 dan failure JSON disimpan.
4. Generator diperbaiki dengan TypedDataEncoder.hash(domain,receiptTypes,payload),validasi record pertama dan pembandingan receipt hash state aktual. Correctness fixture namespace135-v2 sukses;freeze diperbarui sebelum run terukur. Fixture invalid tidak masuk statistik.
5. Source gate awal membaca manifest awal Phase7,kemudian dikoreksi ke final-source-manifest. Semua21source produksi identik versi final. Artefak kegagalan pemeriksaan awal dipertahankan.

Engineering corrections di atas bukan resource retries. Tidak ada OOM baru yang disimpulkan dari kegagalan tersebut.

6. Helper laporan PowerShell milik sesi ini memakai >3GiB private memory dan CPU tinggi selama run individual A-r1. [Diagnosis](evidence/report-helper-resource-incident.json) merekam proses dan Windows memory. Hanya helper tersebut yang dihentikan;available RAM pulih menjadi4.681.138.176byte dan committed16.226.390.016byte. Tidak ada container OOM yang terkonfirmasi. Seluruh140record run itu berhasil secara transaksi dan Python verification,tetapi run ditandai invalid karena contention dan tidak masuk matched statistics. Raw tetap disimpan dengan experimental_validity=invalid-preserved. Fresh fixture suffix-v2 mengulang kondisi yang sama tanpa helper tersebut;ini bukan pemilihan run tercepat. [Controlled retry1](retry_log.json),batas3perinsiden. WSL,JVM,pagefile danNode heap tidak diubah. Helper checkpoint diganti JSON-only Python.

7. HTTP401 terjadi pada RPC saat persiapan fixture batch10,setelah prerequisites confirmed tetapi sebelum measurement-started. Jurnal dipakai untuk rekonsiliasi tanpa mengulang transaksi. Probe150request fresh-issued-at dan150request issued-at-minus5s semuanyaHTTP200;clock skew atau expiry **tidak terbukti** sebagai penyebab. Observability transport ditambahkan untuk metadata kegagalan tanpa token;authorization policy,expiry,permissions dan on-chain checks tidak diubah. Run batch10 kemudian berhasil. Log attempt4/5 serta rpc-auth-clock-probe.json dipertahankan.

8. Rencana renew JWT backend publik melalui restart ditolak automatic approval review dengan alasan yang tersedia hanya blocked by policy. Tidak ada layanan dihentikan;izin spesifik diminta secara asynchronous. API pilot per-run tetap berjalan terpisah. [Status persetujuan](evidence/backend-renewal-approval.json). Ini bukan kegagalan transaksi pilot.

## Interpretation Limits

Satu host dengan shared CPU/disk/cache. Submission window1 mengukur serial pipeline,bukan throughput maksimum jaringan. Group B dimulai setelah prasyarat bisnis lengkap,bukan registration-to-payment. Fastify inject tidak mencakup TCP/browser. Signature generation evidence berada di fixture preparation;validasi tetap pada admission dan on-chain.

Batch target berbeda dari batch aktual. Timeout2detik adalah target antrean;backpressure dan receipt waiting dapat membuat waiting lebih lama. Gas,latency,throughput,proof overhead dan storage tidak diasumsikan membaik bersamaan. Ledger fisik memuat warm-up,log dan compaction,bukan per-contract state bytes terisolasi.

Warm-up dikeluarkan dari measured statistics tetapi dipertahankan raw. Tiga repetition bukan dasar klaim signifikansi;120record dalam run bukan120replikasi independen. Inclusion proof tidak membuktikan pengiriman fisik benar. AF3 asli dan persetujuan akademik QBFT tetap pending. Phase9 belum dimulai.


## Confirmed Container OOM and Controlled Recovery

Pada 2026-11-27T07:00:11Z, koneksi terputus ketika persiapan fixture pilot1-B-r2-a10-batch10. Docker mencatat OOMKilled=true dan exit137; kernel secara eksplisit mencatat CONSTRAINT_MEMCG pada container BGN. Jadi ini OOM terkonfirmasi pada batas container512MiB, bukan dugaan dari timeout. Host masih mempunyai RAM tersedia5.185.105.920byte dan commit15.851.347.968/24.040.976.384byte. Log GC tidak membuktikan Java heap exhaustion; komponen native/offheap penyebab tepat belum diketahui.

Semua log, state, jurnal, dan sampel disimpan di [evidence](evidence/oom-bgn-20261127T0700Z). BGN dimulai kembali, kemudian tiga validator proyek lain direstart bergiliran setelah pemeriksaan konsistensi. Persistent data, JVM, container caps, WSL3GB, genesis dan consensus tidak berubah. Transaksi procurement yang kehilangan respons diperiksa: receipt sukses sudah ada, sehingga tidak dikirim ulang. Sebanyak21run valid terdahulu tetap dipertahankan. Kegagalan terjadi sebelum measured phase run berikutnya; retry1 melanjutkan fixture yang sama dan berhasil. Reset cache/process age merupakan deviation lingkungan yang harus dipertimbangkan dalam interpretasi paired runs.

Dua insiden resource memiliki masing-masing satu controlled retry. Tidak ada kenaikan memori atau reboot otomatis. Long soak pada batas512MiB belum terbukti stabil; sebelum eksperimen besar diperlukan investigasi pertumbuhan resident/native memory dan validasi ulang reliability. Jangan menyimpulkan host secara keseluruhan tidak layak dari satu container OOM.

Ketiga measurement-started pada matched group B-repetition2-arrival10 berada setelah pemulihan07:07:47Z;file matched-group-measurement-boundaries.json mencatat timestamp aktual. Dengan demikian recovery ini tidak memisahkan measurement tiga metode dalam matched group tersebut;fixture batch10 sempat terputus hanya pada persiapan. Umur proses/cache tetap bervariasi menurut urutan run dan dicatat sebagai confounder.

## Public Backend Static JWT Lifetime

Backend publik mengalami health503 ketika JWT RPC statis satu jam habis pada06:49 dan07:51UTC. PostgreSQL tetap tersedia dan public pending/prepared count0. Pemulihan aktual pada06:51 dan07:57 dilakukan hanya terhadap proses backend proyek dengan PID/creation/commandline terverifikasi,di luar measured interval;fresh same-permission JWT mengembalikan readiness. Tidak ada transaksi dikirim ulang,validator/DB tidak dihentikan. API pilot per-run terpisah memakai fresh JWT transport;pengukuran tidak memakai backend publik port3105. Ini keterbatasan operasional startup launcher untuk sesi panjang,bukan perbandingan TCP/browser layanan publik. Sebelum main,perlu mekanisme renewal resmi yang diuji,atau fixture process lifetime terikat masa token. Penolakan autoreview preemptive sebelumnya tetap dipertahankan;recovery berikutnya dijalankan setelah kegagalan aktual terverifikasi.

## Interrupted Measurement and Host Restart

Pada08:11:57UTC,run B-r3-a5-individual1 berhenti karena GET transaction HTTP503. Terdapat57record measured yang tercatat,20warm-up,dan satu transaksi terakhir yang receipt-nya belum tersimpan pada recorder. Rekonsiliasi setelah resume membuktikan transaksi itu mined success di4RPC;nonce evidence78 dan checkpoint hash PostgreSQL cocok chain. Tidak dibroadcast ulang. Kode dependency internal saat kegagalan tidak direkam karena logger silent;akar penyebab503 tidak dapat dipastikan dari bukti tersisa. Ini tidak otomatis disebut OOM/consensus failure. Hook diagnostik sanitized code-only ditambahkan pada driver berikutnya,tanpa mengubah handler/validasi produksi.

Pada resume15:26UTC,Docker Desktop tidak berjalan dan5container project exited255 dengan OOMKilled=false. Windows LastBootUpTime menunjukkan sesi host baru;tidak menyimpulkan penyebab reboot. Docker Desktop dimulai tanpa perubahan konfigurasi,kemudian5container yang sama dipulihkan tanpa menghapus volume. Pagefile7168MB aktif;WSL3GB tetap. Kelompok arrival5-repetition3 diulang seluruh3metode pada namespace-v2 karena measurement individual terputus dan kondisi host berganti. Run batch30 yang sebelumnya sukses tetap disimpan tetapi superseded dari agregat,bersama run individual parsial. Ini pengulangan matched group yang dibenarkan,bukan replay transaksi lama atau pemilihan hasil tercepat. Kelompok lengkap terdahulu tidak diulang.

Resource stream mempunyai gap08:11:21?15:17:36UTC dan gap saat restart/resume. Sampling setelah API503 tidak lengkap sehingga root cause resource tidak dapat dipastikan;tidak menyimpulkan OOM dari503. Raw memori sebelum kegagalan masih memiliki RAM tersedia sekitar4,35GB dan commit headroom sekitar6,47GB,paging sempat meningkat. evidence/resource-collection-gaps.json merekam seluruh gap>60detik;tidak diisi data sintetis.

## Verified Projection Recovery

Post-run reconciliation berhasil pada29schema (27valid GroupB,1superseded successful batch fixture,1interrupted fixture). Schema terputus beralih dari pending transaction dan77anchored+1submitted menjadi78anchored dengan pending/prepared0;prosedur mengonfirmasi receipt yang sama lalu melakukan track/backfill,blockchainTransactionsSubmitted=0. File projection-reconciliation.json dan raw final-projection-reconciliation log mendukung hasil ini. Waktu receipt yang baru diamati setelah restart tidak digunakan untuk mengisi latency eksperimen lama.

## Chart Visual Corrections

Grafik awal mempunyai label27run vertikal yang padat. Diganti facet perarrival dan tiga kategori strategi dengan marker setiaprepetition. Pemeriksaan PNG berikutnya menemukan shared Y-axis sempat membatasi panelarrival5/10 sehingga titik individual terpotong;ylim diperbaiki memakai maksimum seluruh27run B dan assertion memastikan semua titik latency berada di rentang plot. Versi gambar/source sebelum koreksi disimpan di evidence/visual-history-*. CSV dan hasil numerik tidak diubah;chart-generation.json memverifikasi SHA256 input tetap sama.
