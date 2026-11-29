# Experimental Protocol

Pilot laboratorium sintetis; bukan eksperimen utama. [Rencana mesin](experiment-plan.json), [environment freeze](evidence/frozen-environment.json), [driver](../sppg-chain/tools/phase8-pilot.cjs).

## Matrix and Order

Group A: individual, batch target10, batch target30;120 record terukur dan20 warm-up terpisah per run;3 pengulangan berpasangan. Batch terukur dibentuk penuh. Group B: konfigurasi yang sama pada arrival1,5,10 record/detik,3 pengulangan per kombinasi,120+20 record. Total rencana36 run terukur;correctness ukuran1,3,5 dipisahkan. Urutan strategi dirotasi menurut pengulangan;seluruh run berurutan. Tidak ada browser atau frontend baru yang dijalankan.

Satu transaksi anchoring menunggu observed receipt sebelum transaksi berikutnya,untuk kedua strategi. Ini closed-loop submission window1,**bukan maksimum throughput jaringan**. Pembatasan ini dikunci untuk fairness dan mengurangi konflik nonce. Group B menggunakan producer arrival monotonic yang terpisah dari consumer transaksi;backlog dan lateness dicatat,bukan menyatakan arrival selalu tepat.

## Measurement Boundaries

Group A dimulai setelah procurement,distribution,school receipt,approval dan signature tersedia;berakhir ketika receipt anchoring terakhir diamati. Group B dimulai saat dossier sintetis tiba:upload dokumen melalui API,admission evidence,queue untuk batching,otorisasi transaksi backend,penandatanganan akun aplikasi,submission dan observed receipt. **Group B bukan latency penuh registration-to-payment**;prasyarat bisnis dan pembuatan signature sudah disiapkan,tidak dimasukkan ke interval. HTTP backend dipanggil melalui Fastify inject dengan authentication nyata dan PostgreSQL nyata sehingga overhead TCP/browser tidak diukur. Kontrak dan konsensus tetap Besu nyata.

Target tunggu batch2000ms dihitung pada antrean kedatangan consumer pilot. Flush full-batch bila count mencukupi,timeout bila oldest berumur>=2000ms,final-queue bila producer selesai dan sisa belum mencapai timeout/target. Waktu ini target kebijakan,bukan jaminan hard deadline:backpressure transaksi dan API dapat membuat waiting lebih lama. Antrean backend juga digunakan untuk status evidence;worker background produksi tidak dijalankan pada schema pilot. Semua record tetap melalui backend authentication dan contract validation;tidak ada root arbitrer.

## Fairness and Isolation

Setiap run memiliki deployment baru dari bytecode produksi yang sama,SPPG/vendor/school/procurement terisolasi,quantity/price/budget dan payload logis setara di setiap pasangan. Mandatory registration approval BGN,Pemda,Inspektorat memakai tiga signature independen. Identity validator tidak dipakai. Schema PostgreSQL per run memisahkan event checkpoint dan evidence;schema public demonstrasi dipertahankan. Ledger tetap append-only sehingga initial ledger size,cache dan waktu blok tidak identik secara fisik;dicatat sebagai confounder.

20 warm-up mengikuti strategi run sebelum120 measured;warm-up batch30 memuat20 record sebagai partial batch,sedangkan batch30 terukur selalu penuh pada Group A. Cache OS tidak dikosongkan;proses hangat,bukan cold-start. Counterbalance mengurangi tetapi tidak menghapus efek urutan/pertumbuhan ledger.

## Metrics

Gas/record=jumlah gas receipt anchoring sukses/jumlah EvidenceConsumed terukur. Tx count menghitung anchoring saja,tidak deployment/prasyarat. Confirmation latency=submission sebelum broadcast sampai observed receipt,termasuk penyiapan API pada Group B;bukan timestamp konsensus final yang presisi. End-to-end=completion-arrival;batch waiting=flush-enqueue;arrival-to-flush mencakup antrean sebelum admission. Throughput record=accepted record/(last observed-phase monotonic origin) dan throughput tx=anchoring tx/interval yang sama. Timestamp record memakai offset monotonic ms terhadap awal fase per run;UTC submission/observed disimpan terpisah. Tidak membandingkan clock antarproses.

Calldata byte diambil dari transaksi;event byte=data bytes+32*jumlah topics,tanpa overhead encoding receipt/RLP. Merkle generation mengukur tree dan seluruh paths bersama,di luar RPC nextBatchId;tidak menjumlahkan nilai batch yang berulang pada baris record. Verifikasi TypeScript offline dan Python authenticated-RPC diukur terpisah setelah interval utama. Proof size sibling bytes berbeda dari JSON package bytes. Inclusion valid tidak membuktikan pengiriman fisik benar.

du -sk validatorBGN dan pg_database_size mengukur alokasi fisik,termasuk log/compaction/background metadata,bukan ukuran state Solidity terisolasi atau estimasi calldata. Bootstrap/prasyarat di luar interval latency tetapi before/after storage dapat meliputi warm-up;tidak dilabel storage measured-only. Raw resource merupakan sampled observations,bukan peak absolut.

## Failure Policy

Semua kegagalan dipertahankan. Run terinterupsi tidak digabung lintas monotonic clock. Receipt journal direkonsiliasi sebelum resume;tidak replay transaksi confirmed. Jika perubahan konfigurasi memengaruhi comparability,ulang kelompok pasangan yang terdampak dengan namespace baru. Maksimum3 resource retries per insiden,setelah diagnosis;tidak menaikkan WSL/Node heap otomatis. Ketika commit headroom turun di bawah512MiB,kolektor meminta pause;ambang konservatif ini bukan estimasi kebutuhan memori universal.

Tiga pengulangan adalah feasibility sample;record dalam run merupakan cluster,bukan120 replikasi independen. Tidak ada klaim signifikansi atau peningkatan performa sebelum hasil aktual.

## Queue Timing Clarification

Producer memasukkan record ke FIFO pilot pada arrival. Consumer memilih batch berdasarkan oldest arrival/full target/timeout2detik,lalu mengunggah dan mengadmisikan evidence ke backend. enqueue_offset_ms dicatat setelah admission evidence (sebelum /batches/queue). Karena itu batch_waiting_ms adalah flush minus waktu admission tersebut,bukan total antrean pilot. staging_and_admission_wait_ms=enqueue-arrival;total_pre_anchor_wait_ms=flush-arrival (=arrival_to_flush_ms). Dua komponen menjumlah total tunggu sebelum anchor;bagian ini dapat jauh melebihi2detik saat consumer serial mengalami backlog. Flush timestamp adalah masuk fungsi anchor setelah API admission,bukan saat pilihan batch dibuat. Benchmark ini menguji driver FIFO + API batch submission,bukan scheduler background worker produksi.

Logical workload equivalence tidak berarti byte-for-byte calldata identik:deployment address,unique evidence/distribution IDs dan domain-bound signatures harus berbeda untuk isolasi/replay prevention. Proporsi zero/nonzero bytes dan nilai storage address dapat sedikit mengubah gas;ukuran calldata aktual dan gas receipt dicatat. Variasi ini tidak dihilangkan dengan melemahkan domain/signature checks.

## Transaction Timing Boundaries

submitted_utc dan transaction_preparation_started_utc adalah alias timestamp yang sama:sebelum /transactions/prepare pada GroupB (di luar API prepare untuk GroupA). Ini awal request pipeline,bukan timestamp pasti pengiriman paket RPC. backend_transaction_persisted_utc berasal dari transactions.created_at yang disimpan sebelum broadcast,merupakan proxy pre-broadcast. backend_broadcast_to_receipt_recording_ms memakai durasi monotonic backend yang dimulai tepat sebelum provider.broadcastTransaction dan berakhir setelah receipt parsing serta pembaruan status transaksi DB,sebelum observation insert. backend_receipt_recorded_utc adalah timestamp pada batas itu. Durasi ini tidak identik dengan waktu finalitas konsensus;nilai null/clock restart tidak diganti perkiraan. Confirmation_latency_ms legacy pada recorder mencakup API preparation/signing/polling/backfill untuk GroupB. Elapsed throughput memakai phase origin sebelum producer pertama,bukan persis actual arrival pertama.

## Resource CSV Units and Grain

resource_measurements.csv memakai sample_kind=host/container/node. Satu timestamp mempunyai satu baris host dan baris komponen tambahan;host metrics diulang sebagai konteks,tidak boleh dijumlah atau dianggap sampel independen. Untuk statistik host filter sample_kind=host. container_memory mempertahankan teks sumber Docker;container_memory_working_bytes dan container_memory_limit_bytes adalah konversi terpisah dengan basis unit asli (MiB=2^20,B;MB=10^6,B). container_cpu_percent berupa angka persen CLI,bukan string dengan simbol%. Jangan langsung menyamakan denominator CPU Docker dengan counter CPU host Windows. benchmark_pid pada experiment_runs.csv menghubungkan proses driver (juga in-process API pada GroupB) dengan node_pid. Null/blank berarti tidak tersedia,bukan0.

Konversi container_memory_*_bytes dibulatkan ke integer dari pembacaan CLI yang sudah dibulatkan;presisi tetap mengikuti sumber CLI,bukan exact kernel RSS. memory.current/memory.peak pada pemeriksaan cgroup akhir adalah counter byte kernel dengan scope berbeda (termasuk cache/lifetime cgroup),bukan pengganti peak measured window.
