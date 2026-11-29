# Workload and Latency Analysis

| Workload | Strategi | Mean gas/record | SD gas | Mean run P95 (s) | Mean actual batch |
|---|---|---|---|---|---|
| A | 1 | 306300.5067 | 13.0733 | 2821.667390 | 1.000 |
| A | 10 | 264003.8000 | 5.2687 | 283.627082 | 10.000 |
| A | 30 | 254514.1636 | 10.3538 | 95.688110 | 30.000 |
| B-steady | 1 | 306292.8000 | 8.6626 | 3.113377 | 1.000 |
| B-steady | 10 | 405555.1600 | 5.8829 | 5.410502 | 1.000 |
| B-steady | 30 | 405553.1600 | 7.8056 | 5.067267 | 1.000 |
| B-overload | 1 | 306295.5200 | 12.6409 | 57.939127 | 1.000 |
| B-overload | 10 | 300538.2667 | 22.6183 | 5.847222 | 3.000 |
| B-overload | 30 | 300503.9667 | 14.3018 | 5.853842 | 3.000 |

Pada 0,2 record/detik, interval kedatangan lima detik lebih panjang daripada timeout dua detik. Batch aktual menjadi singleton. Jalur Merkle tetap menanggung overhead batch/root selain validasi record sehingga gas per record meningkat. Target 10 dan 30 tidak memaksa antrean menunggu penuh; kemiripan ukuran aktual menjelaskan kemiripan gas pada kedua target.

Pada satu record/detik, laju kedatangan melampaui laju layanan individual serial sekitar 0,333 record/detik. Antrean meningkat selama run pendek dan P95 individual bertambah. Batching menggabungkan record yang datang selama penantian atau konfirmasi dan mengurangi backlog pada driver ini. Temuan tersebut berlaku untuk overload finite-window dan tidak mengukur kapasitas maksimum blockchain.

Timeout dua detik adalah ambang pemilihan FIFO, bukan jaminan waktu konfirmasi. Staging, admission, dispatch, dan konfirmasi menambah durasi. Kuantil waktu tunggu, overshoot, dan backlog tetap dilaporkan pada run_level_results.csv serta descriptive_statistics.csv. Actual batch size dan flush reason berasal dari transaksi aktual.

Group B mengukur pipeline evidence HTTP loopback setelah prasyarat bisnis selesai. Browser, jaringan eksternal, dan rangkaian registrasi hingga pembayaran tidak tercakup. Kondisi 0,2 record/detik tetap disebut kandidat steady-state karena 30 record per run belum membuktikan kestabilan jangka panjang. P95 dari 30 record sensitif terhadap observasi akhir.
