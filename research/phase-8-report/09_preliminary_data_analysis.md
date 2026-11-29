# Preliminary Data Analysis

Run valid selesai:36/36. [JSON](pilot_results.json),[descriptive statistics](pilot_summary.csv),[per-run metrics](experiment_runs.csv) dan charts/ memuat data aktual saja. Mean,median,sample standard deviation(ddof1),min,max,P50,P95 dilaporkan dengan unit pengamatan. Quantile menggunakan interpolasi linear pada posisi(n−1)q.

Gas adalah satuan eksekusi EVM,bukan pengeluaran rupiah atau dana MBG. Hasil ini tidak membuktikan penghematan biaya finansial pada permissioned network. Gas/record dan throughput diringkas pada unit run;latency record bersifat clustered dalam run. Tidak menganggap120record sebagai120independent repetitions. Tiga run/configuration adalah feasibility sample,tanpa klaim statistical significance. Failure rate pada experiment_runs.csv memakai mined anchoring transactions dalam measured phase run tersebut sebagai denominator;itu tidak mencakup readiness,fixture defect,transport failure,atau OOM pada persiapan. Semua kategori kegagalan sesi tetap dilaporkan pada10_failures_and_limitations.md dan failed_tests.json. Perbandingan harus memakai matched group yang lengkap. Run invalid dikeluarkan berdasarkan incident,sebelum melihat hasil perbandingan,bukan memilih run tercepat.

Confounders:satuSPPG/vendor/sekolah/procurement perfixture dan application-account reuse (high locality),window1,blockperiod3detik,arrival lateness,backpressure,OS/page cache,append-only initial ledger,background resource activity,per-transaction durable journaling dan metadata serialization. Journal/receipt instrumentation termasuk observed pipeline overhead sehingga angka bukan biaya algoritma murni. Kedua strategi mempertahankan seluruh validasi linear per record.

Interpretasi gas harus spesifik implementasi. Penggabungan transaksi mengamortisasi biaya transaksi dan dapat menggunakan kembali akses account/storage di transaksi yang sama. EVM membedakan cold/warm access menurut [EIP-2929](https://eips.ethereum.org/EIPS/eip-2929);ini berbeda dari cache OS. Pengaruh masing-masing mekanisme terhadap selisih gas di sini merupakan inferensi dari source dan aturan EVM,bukan hasil opcode tracing. Engine tetap menulis metadata per evidence dan root batch sehingga gas lebih rendah tidak otomatis berarti state/disk lebih kecil.

## Selected On-chain Storage Observations

| Group A target batch | Runs | Mean observed nonzero words after anchoring |
|---|---|---|
| 1 | 3 | 841.0 |
| 10 | 3 | 1024.0 |
| 30 | 3 | 997.0 |

Hanya selected mappings/nonce slots pada EvidenceAnchoring;setiap word32byte EVM. Meliputi140record termasuk warm-up,serta batch metadata. Bukan ukuran keseluruhan state,trie,ledger disk atau storage measured-only. Lebih sedikit gas/tx tidak otomatis berarti lebih sedikit nonzero storage words. Data slot dan keterbatasan historical reads tersedia per-run contract-storage-observations.json.
