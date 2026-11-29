# Statistical Methodology

Unit eksperimen independen adalah lima paired block untuk setiap workload. Record merupakan observasi tersarang dan tidak digunakan sebagai repetisi independen. Gas per record adalah jumlah gas receipt anchoring terukur dibagi jumlah record yang diterima. Warm-up dikecualikan dari seluruh outcome primer.

P50/P95 dihitung dalam setiap run menggunakan interpolasi linear pada posisi (n−1)p. Lima nilai run kemudian diringkas dengan mean, median, sample SD (penyebut n−1), minimum, maksimum, P50, dan P95. Throughput adalah jumlah record atau transaksi dibagi elapsed time fase pengukuran. Elapsed time dihitung ulang dari completion offset terakhir dan dibandingkan dengan batas timer dalam result.json.

Efek berpasangan dihitung sebagai Y−X, 100(Y/X−1), dan ln(Y/X). Seluruh efek per block dan konsistensi arahnya dilaporkan. Group A memakai gas per record sebagai outcome primer; Group B memakai P95 latency per run. Kandidat steady-state dan overload dianalisis terpisah.

Uji sign-flip dua sisi merupakan analisis sensitivitas eksploratori: seluruh 32 konfigurasi tanda dienumerasi dan dibandingkan terhadap nilai absolut mean selisih teramati. Asumsinya adalah block independen serta exchangeability atau simetri tanda selisih di bawah hipotesis nol. Asumsi ini tidak otomatis terbukti. Minimum p dua sisi adalah 0,0625; tidak ada hasil yang mendukung klaim signifikansi pada 5%. Sembilan perbandingan dilaporkan tanpa memilih uji atau hasil yang menguntungkan. Tidak ada klaim signifikansi family-wise.

Group A menganggap seluruh dossier sudah siap pada awal fase sehingga latency record mengandung waktu menunggu urutan serial. Group B memakai waktu kedatangan record pada pipeline evidence melalui HTTP loopback. Batas keduanya berbeda dan tidak boleh disamakan dengan latency transaksi tunggal atau workflow registrasi sampai pembayaran.

| Workload | Comparison | Exact sensitivity p |
|---|---|---|
| A | 10 vs 1 | 0.0625 |
| A | 30 vs 1 | 0.0625 |
| A | 30 vs 10 | 0.0625 |
| B-steady | 10 vs 1 | 0.0625 |
| B-steady | 30 vs 1 | 0.0625 |
| B-steady | 30 vs 10 | 0.3125 |
| B-overload | 10 vs 1 | 0.0625 |
| B-overload | 30 vs 1 | 0.0625 |
| B-overload | 30 vs 10 | 1.0 |
