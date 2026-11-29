# Research Findings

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

Temuan numerik terkonfirmasi adalah penurunan gas per record pada batch penuh, kenaikan gas pada singleton batch di kondisi kedatangan rendah, dan P95 individual yang lebih tinggi pada overload serial. Semua nilai cocok dengan cross-check planner dalam toleransi pembulatan.

Interpretasi yang didukung bersyarat adalah amortisasi overhead ketika batch penuh dan pengurangan backlog pada driver serial ketika laju kedatangan melampaui laju layanan individual. Target batch saja tidak menjamin ukuran aktual; kebijakan timeout menentukan pembentukan batch pada Group B.

Tidak diukur: kapasitas maksimum jaringan, biaya uang, isolated contract storage, kebenaran pengiriman fisik, dan ketahanan terhadap arbitrary Byzantine. Tidak ada klaim signifikansi 5%, production readiness, atau pencegahan seluruh fraud. Manuskrip akhir belum ditulis atau dikirim. Phase 11 tidak dimulai.
