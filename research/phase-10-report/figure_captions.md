# Figure Captions

**01_group_a_gas** — Group A; n=5 run independen per strategi. Titik menunjukkan run,bar mean. Gas/record memakai total gas dibagi record diterima. Throughput adalah workload serial; bukan kapasitas jaringan maksimum.

**03_serial_throughput** — Group A; n=5 run independen per strategi. Titik menunjukkan run,bar mean. Gas/record memakai total gas dibagi record diterima. Throughput adalah workload serial; bukan kapasitas jaringan maksimum.

**02_paired_gas_effects** — Lima pairedblock independen; persentase100*(batch/individual−1). Nilai negatif berarti gas lebih rendah; tidak menyatakan penghematan finansial.

**04_group_b_gas** — Group B; lima garis mewakili lima pairedblock,30recordterukur/run. HTTPloopback evidencepipeline setelah prasyarat bisnis. Setiap panel memakai data aktual; actualbatch tidak diasumsikan sama dengan target. Skala Y otomatis per panel, dimulai0.

**05_group_b_p95** — Group B; lima garis mewakili lima pairedblock,30recordterukur/run. HTTPloopback evidencepipeline setelah prasyarat bisnis. Setiap panel memakai data aktual; actualbatch tidak diasumsikan sama dengan target. Skala Y otomatis per panel, dimulai0.

**06_actual_batch** — Group B; lima garis mewakili lima pairedblock,30recordterukur/run. HTTPloopback evidencepipeline setelah prasyarat bisnis. Setiap panel memakai data aktual; actualbatch tidak diasumsikan sama dengan target. Skala Y otomatis per panel, dimulai0.

**07_proof_overhead** — Group A;n=5 runmean. Proofpayload=32byte*siblingcount;tidak mencakup bundle lengkap. Konstruksi mencakup tree dan semua proof per transaksi; tidak dihitung ulang perrecord. Python mencakup kriptografi+RPC; startup proses dikecualikan.

**08_resources** — 45runvalid;samplewindow mencakup warm-up hingga akhirverifikasi,setupdikecualikan. Native sampling lebih jarang; peak adalah maksimum sampel memory.current,bukan lifetime memory.peak. Garis512MiB adalah cap; seluruh rawsample dan missingness dilaporkan.

**09_validity_flow** — Alur bookkeeping:jumlah namespace tidak sama dengan jumlah validrun; kegagalan satu anggota membatalkan matchedgroup. Invalidgroupattempt dan runnamespace adalah unitberbeda; datafailed tidakdihapus.