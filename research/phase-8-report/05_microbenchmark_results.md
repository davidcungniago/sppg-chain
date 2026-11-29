# Anchoring Microbenchmark Results

| Arrival record/s | Strategi | Target batch | Run | Record | Gas/record, mean run | Throughput record/s, mean run | P95 evidence completion ms, mean run |
|---|---|---|---|---|---|---|---|
| n.a. (preformed) | batch | 10 | 3 | 360 | 263992.00 | 3.3273 | 35998.92 |
| n.a. (preformed) | batch | 30 | 3 | 360 | 254502.43 | 10.0041 | 11922.85 |
| n.a. (preformed) | individual | 1 | 3 | 360 | 306297.30 | 0.3333 | 342219.63 |

Setiap run memuat 120 record terukur dan 20 warm-up yang disimpan tetapi dikecualikan dari statistik utama. Pengukuran memakai satu transaksi dalam proses dan batch penuh pada Group A. Untuk 120 record, jumlah transaksi adalah 120 (individual), 12 (batch 10), dan 4 (batch 30). Pengurangan 90%/96,67% tersebut bukan klaim pengurangan gas atau kenaikan throughput yang sama. Lihat [raw transactions](raw_transactions.csv),[run results](experiment_runs.csv),[summary](pilot_summary.csv). Run invalid tersimpan dan dikecualikan berdasarkan insiden resource yang telah dicatat.
