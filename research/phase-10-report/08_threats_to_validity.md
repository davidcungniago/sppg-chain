# Threats to Validity

Validitas internal: ledger append-only bertumbuh sepanjang eksperimen. Urutan yang diseimbangkan tidak menghapus efek cache, compaction, atau posisi terhadap produksi block. Rolling restart memulai ulang JVM tetapi tidak membuktikan OS cache dingin. Resource guard dan invalidasi memilih kondisi run yang valid; potensi selection effect harus diungkap meskipun semua attempt gagal dipertahankan. Monitoring dan verifikasi RPC juga memakai host yang sama.

Validitas konstruk: gas bukan biaya uang dan throughput serial bukan kapasitas jaringan. Group B hanya mengukur pipeline evidence melalui loopback, tanpa browser atau prasyarat bisnis. Origin waktu Group A berbeda dari Group B. Verifikasi Python mencakup RPC, sementara storage fisik shared tidak sama dengan isolated contract state. P95 dari 30 record tidak mewakili tail latency beban berkelanjutan secara kuat.

Validitas eksternal: empat validator berupa container pada satu laptop, bukan empat institusi fisik independen. Fixture memakai satu SPPG, vendor, sekolah, procurement, dan signer aplikasi. Data seluruhnya sintetis; hanya satu konfigurasi Besu/QBFT diuji. Hasil gas tidak digeneralisasikan ke workload institusi heterogen atau platform lain. Lima paired block membatasi presisi dan inferensi. Pengujian crash-stop tidak membuktikan ketahanan arbitrary Byzantine.

Dependensi akademik: persetujuan adaptasi PBFT ke QBFT dan keterbatasan dokumen AF3 mengikuti status laporan sebelumnya. Analisis ini tidak mengklaim full AF3 compliance atau production readiness. Data pilot, calibration, reliability, dan preflight tidak digabung ke hasil utama.
