# Independent Data Validation

Seluruh outcome primer dihitung ulang dari raw_transactions.csv dan raw_records.csv. Analisis tidak mengimpor analyzer Phase 9. Hasilnya mengonfirmasi 45 run valid dalam 15 kelompok pembanding, 15.750 record terukur, 750 warm-up yang dikecualikan, dan 6.310 transaksi anchoring terukur.

Pemeriksaan meliputi checksum protokol main-execution-v1.1, matriks main-proposal-v1.2, keunikan hash dan evidence ID, hubungan transaksi–record–proof, status receipt, jumlah gas, ukuran batch aktual, elapsed time, P50/P95, throughput, dan kesamaan workload logis antar metode berpasangan. Identitas, payload, signature, leaf, serta digest dokumen diperiksa terhadap fixture. Seluruh nilai referensi planner digunakan sesudah perhitungan sebagai cross-check, bukan sebagai output konstan. Tidak ditemukan selisih di luar pembulatan referensi.

Sebanyak 16.500 package memiliki catatan verifikasi Python/RPC yang valid dari Phase 9. Phase 10 memeriksa catatan dan relasinya secara offline; tidak melakukan verifikasi online baru. Seluruh assertion ada pada analysis_validation.json. Manifest input dan pemeriksaan ulang setelah analisis menunjukkan raw data tidak berubah. Desain 1.000 record v1.3 tidak digunakan.
