# Microbenchmark Analysis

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

| Workload | Perbandingan | Mean efek (%) | Median (%) | Rentang (%) | Pasangan negatif/positif |
|---|---|---|---|---|---|
| A | 10 vs 1 | -13.8089 | -13.8103 | -13.8136–-13.8037 | 5/0 |
| A | 30 vs 1 | -16.9070 | -16.9076 | -16.9125–-16.9021 | 5/0 |
| A | 30 vs 10 | -3.5945 | -3.5946 | -3.5991–-3.5899 | 5/0 |
| B-steady | 10 vs 1 | 74.2026 | 68.8866 | 54.9344–98.5459 | 0/5 |
| B-steady | 30 vs 1 | 62.9431 | 63.5572 | 55.3372–70.4133 | 0/5 |
| B-steady | 30 vs 10 | -5.8578 | -0.3666 | -15.3550–0.3417 | 3/2 |
| B-overload | 10 vs 1 | -89.9080 | -89.7987 | -90.2799–-89.6748 | 5/0 |
| B-overload | 30 vs 1 | -89.8967 | -89.9637 | -90.1419–-89.5845 | 5/0 |
| B-overload | 30 vs 10 | 0.1396 | 1.0487 | -3.7840–2.1005 | 2/3 |

Pada batch penuh, overhead transaksi dan pencatatan komitmen dibagi ke beberapa record. Mean gas per record dan efek berpasangan di atas dihitung dari raw receipt gas. Batch 10 dan Batch 30 menunjukkan gas lebih rendah pada kelima pasangan Group A. Ini merupakan temuan deskriptif dengan lima block, bukan klaim signifikansi 5%.

Validasi setiap record tetap dilakukan: signature, nonce, scope, school receipt, dan duplicate checks tidak dihapus. Total validasi batch tetap O(n). Penjelasan amortisasi overhead sesuai dengan implementasi, tetapi atribusi gas per opcode tidak diukur secara terpisah.

Observed serial throughput sekitar 0,3333, 3,3343, dan 10,0373 record/detik berasal dari driver dengan satu transaksi in flight. Angka ini tidak mengukur kapasitas maksimum jaringan. Gas pada jaringan privat merupakan satuan komputasi, bukan biaya uang. Tidak ada kesimpulan penghematan storage dari hasil gas.
