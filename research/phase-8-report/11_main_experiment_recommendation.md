# Main Experiment Recommendation

| Candidate records | Estimated serial anchoring minutes |
|---|---|
| 1000 | 50.0 |
| 5000 | 250.0 |
| 10000 | 500.0 |

Estimasi linear dari median pilot individual;belum diuji,bukan hasil eksperimen dataset besar,tidak mencakup prerequisite setup,paging,ledger growth atau repeats.

Phase9 belum diizinkan. Pertahankan validasi sama dan namespace terisolasi;pisahkan anchoring-only,evidence application pipeline,dan full registration-to-payment bila menjadi research question. Evaluasi1.000record dahulu setelah gate review;5.000/10.000bukan komitmen otomatis. Besaran akhir harus mempertimbangkan wall time tiap strategy,resource trace dan reliability actual.

Sebelum ukuran besar,wajib investigasi pertumbuhan resident/native memory dan long-soak pada batas container512MiB:pilot mengalami satu OOM terkonfirmasi setelah aktivitas berjam-jam. Recovery bukan bukti akar masalah terselesaikan. PertahankanWSL3GB;perubahan resource memerlukan persetujuan yang berlaku dan pengulangan paired groups bila comparability berubah. Generator saat ini khusus120+20record,procurement capacity100.000. Quantity10+(i mod7) pada10.000record melampaui capacity tersebut;buat kapasitas/budget yang sesuai melalui approval normal,bukan bypass. Backend session30menit pada app.ts memerlukan reauthentication yang aman untuk run serial yang diperkirakan lebih lama;pilot ini tidak membuktikan session handling berjam-jam. Durable journal/proof snapshots saat ini menulis ulang accumulated arrays per transaksi sehingga pertumbuhan I/O dapat kuadratik pada jumlah record;gunakan append-only recorder dan ukur overhead pada pilot validasi baru sebelum scaling. Jangan menganggap50/250/500menit extrapolation sebagai bukti layanan stabil selama itu.

Batch10/30 dan arrival1/5/10 tetap kandidat,bukan optimum. Pilih arrival di bawah service capacity untuk steady-state experiment;arrival di atas capacity menjadi overload study terpisah dengan backlog bounds. Pertahankan pencatatan actual size,flush reason dan target2detik;review overshoot/backpressure sebelum memilih max-wait final. Window1 tidak cocok untuk klaim maximum throughput;eksperimen concurrency tambahan memerlukan protokol terpisah dan equivalent security checks.

Gunakan20warm-up sebagai batas awal lalu cek stabilisasi,dan tentukan repetition count lewat target precision/power berdasarkan pilot run-level variance,tidak mengasumsikan3cukup. Counterbalance/randomized block per repetition,freeze pagefile/WSL/JVM/CPU/initial-state metadata,record cache conditions,dan simpan semua attempts. Analisis efek berpasangan pada unit run;latency gunakan hierarchical/cluster-aware analysis. Tidak ada significance claim pada pilot ini.

## Pilot-derived Protocol Adjustments

Median observed serial individual service rate=0.3334record/s. Arrival1/5/10record/s pada pilot berada di atas rate itu;hasil individual merupakan workload dengan backlog,bukan bukti steady-state latency. Untuk studi steady-state bersama,usulkan preliminary calibration arrival0.1 dan0.2record/s sebelum menetapkan final schedule;rate tersebut belum diuji pada pilot ini. Tetap pertahankan1/5/10 sebagai overload study terpisah bila relevan.

| Arrival | Target batch | Mean actual batch size,mean across runs | Mean run P95 evidence latency ms |
|---|---|---|---|
| 1 | 10 | 3.00 | 5404.80 |
| 1 | 30 | 3.00 | 5446.15 |
| 5 | 10 | 10.00 | 28908.83 |
| 5 | 30 | 24.00 | 27239.55 |
| 10 | 10 | 10.00 | 59196.10 |
| 10 | 30 | 24.00 | 34486.76 |

Gunakan actual-size/flush distribution di atas untuk memilih batch/wait,bukan target size semata. Target2detik dapat dipertahankan untuk validasi berikutnya dengan pelaporan overshoot;ubah timeout hanya melalui configuration group baru. Kandidat main1.000record lebih dulu dan tetap bersyarat pada reliability serta budget wall-time. 5.000record belum terverifikasi dan berisiko pada durasi serial berjam-jam;10.000record tidak direkomendasikan langsung pada konfigurasi/window1 saat ini. Keduanya memerlukan long-soak dengan beban nyata,koreksi recorder/session,serta review sebelum disetujui. Laju0.1/0.2 untuk calibration end-to-end sebaiknya diuji pada dataset kecil terlebih dahulu agar matrix besar tidak berlangsung berhari-hari. Mulai rencana minimal5paired repetitions/configuration;naikkan menuju10 bila run-level uncertainty belum memenuhi target precision yang disepakati (misalnya relative CI half-width10%). Ini aturan perencanaan provisional,bukan hasil power analysis atau jaminan signifikansi. Definisikan fixed stopping rule sebelum main agar tidak berhenti berdasarkan arah hasil.
