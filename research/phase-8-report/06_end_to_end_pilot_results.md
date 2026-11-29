# Paced Evidence Pipeline Results

| Arrival record/s | Strategi | Target batch | Run | Record | Gas/record, mean run | Throughput record/s, mean run | P95 evidence completion ms, mean run |
|---|---|---|---|---|---|---|---|
| 1 | batch | 10 | 3 | 360 | 300510.65 | 0.9759 | 5404.80 |
| 1 | batch | 30 | 3 | 360 | 300525.64 | 0.9750 | 5446.15 |
| 1 | individual | 1 | 3 | 360 | 306289.07 | 0.3334 | 229145.42 |
| 5 | batch | 10 | 3 | 360 | 263984.57 | 2.5115 | 28908.83 |
| 5 | batch | 30 | 3 | 360 | 255632.45 | 2.6678 | 27239.55 |
| 5 | individual | 1 | 3 | 360 | 306301.77 | 0.3332 | 319535.05 |
| 10 | batch | 10 | 3 | 360 | 263986.97 | 1.6998 | 59196.10 |
| 10 | batch | 30 | 3 | 360 | 255660.09 | 2.6480 | 34486.76 |
| 10 | individual | 1 | 3 | 360 | 306300.90 | 0.3334 | 330776.30 |

## Actual Flushes

| Strategy | Target | Arrival | Reason | Actual size | Transaction count |
|---|---|---|---|---|---|
| batch | 10 | 1 | timeout | 2 | 11 |
| batch | 10 | 1 | timeout | 3 | 98 |
| batch | 10 | 1 | timeout | 4 | 11 |
| batch | 10 | 10 | full-batch | 10 | 36 |
| batch | 10 | 5 | full-batch | 10 | 36 |
| batch | 30 | 1 | timeout | 2 | 10 |
| batch | 30 | 1 | timeout | 3 | 100 |
| batch | 30 | 1 | timeout | 4 | 10 |
| batch | 30 | 10 | full-batch | 30 | 9 |
| batch | 30 | 10 | timeout | 21 | 3 |
| batch | 30 | 10 | timeout | 9 | 3 |
| batch | 30 | 5 | full-batch | 30 | 6 |
| batch | 30 | 5 | timeout | 10 | 1 |
| batch | 30 | 5 | timeout | 11 | 2 |
| batch | 30 | 5 | timeout | 19 | 1 |
| batch | 30 | 5 | timeout | 20 | 1 |
| batch | 30 | 5 | timeout | 22 | 1 |
| batch | 30 | 5 | timeout | 29 | 3 |
| individual | 1 | 1 | individual | 1 | 360 |
| individual | 1 | 10 | individual | 1 | 360 |
| individual | 1 | 5 | individual | 1 | 360 |

Batas:arrival dossier→upload/admission API→queue→authorized signing/submission→observed receipt. Bukan registration-to-payment atau browser latency. Arrival lateness dan backlog dicatat;timeout2detik merupakan target antrean,bukan batas hard end-to-end. Target batch tidak dianggap sama dengan actual size. raw_transactions.csv juga memisahkan transaction_preparation_started_utc,backend_transaction_persisted_utc (proxy sebelum broadcast),backend_receipt_recorded_utc dan backend_broadcast_to_receipt_recording_ms (monotonic backend,termasuk parsing/status update). Bukan timestamp finalitas konsensus presisi. batch_waiting_ms hanya post-admission;total_pre_anchor_wait_ms (=arrival_to_flush_ms) mencakup staging FIFO dan admission API. Lihat02_experimental_protocol.md untuk batas timestamp. [Raw records](raw_records.csv).
