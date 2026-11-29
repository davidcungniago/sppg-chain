# Stage 9B — Frozen main experiment runner

Runner ini melaksanakan matriks v1.2 yang disetujui: 45 run, 15.750 record terukur dan 750 warm-up terpisah. Proposal asli dipertahankan byte demi byte. Dataset preflight dan main selalu terpisah. Tidak ada Phase 10 otomatis.

Jalankan dari direktori `sppg-chain`, satu proses controller saja. Rahasia lokal dibaca dari `.secrets`; jangan salin direktori itu ke arsip.

```powershell
node tools/phase9b/readiness.cjs
node tools/phase9b/controller.cjs preflight
# Hanya setelah tujuh konfigurasi preflight lulus:
node tools/phase9b/readiness.cjs ../phase-9-report/stage-9b/evidence/readiness-freeze.json
python tools/phase9b/freeze.py
node -e "require('./tools/phase9b/policy.cjs').sourceGate()"
node tools/phase9b/controller.cjs main
```

Monitor `node tools/phase9b/resource-monitor.cjs` harus aktif sebagai satu proses tersendiri. Checkpoint otoritatif berada di `phase-9-report/stage-9b/execution_checkpoint.json`. Sesudah interupsi, jalankan controller dengan mode sama. Run selesai direkonsiliasi baca-saja dan dilewati. Namespace terputus tidak dipakai ulang. Journal merekam hash sebelum broadcast dan mempertahankan bukti gagal.

Controller menjalankan rolling restart satu validator pada satu waktu, memverifikasi prefix canonical dan empat RPC, kemudian membuat proses benchmark, deployment kontrak, serta schema PostgreSQL baru. Tidak ada penghapusan volume, pengurangan validator, perubahan konsensus, atau peningkatan memori. Cache OS tidak dinyatakan dingin.

Guard tetap fail-closed: sampel host lengkap berumur <60 detik; native <90 detik; headroom commit dan RAM >512 MiB; WSL available >=256 MiB; disk >10 GiB; tidak ada OOM; tekanan `memory.current` >=97% cap pada tiga sampel native berturut-turut menghentikan pengiriman. `memory.peak` lifetime sendiri tidak menjadi alasan eksklusi. Sampel gagal tetap di raw stream; timestamp sampel valid lama tidak diperbarui. Pengukuran native tidak lengkap: smaps/NMT belum tersedia.

Kegagalan terverifikasi yang merusak perbandingan membatalkan seluruh tiga metode dalam kelompok yang sama. Semua bukti dipertahankan. Keputusan pemulihan harus menunjuk bukti, penyebab dan tindakan, menyatakan konfigurasi/asumsi reliabilitas tetap, dan mengacu checksum protokol. `recover-group.cjs <decision.json>` memeriksa batas tiga retry dan nonce pending sebelum mengizinkan attempt baru. Perubahan material atau proyeksi waktu >13,02 jam memerlukan review.

Group A mengukur anchoring langsung sesudah prasyarat. Group B memakai HTTP loopback aktual untuk pipeline evidence; tidak mencakup registrasi hingga pembayaran, jaringan eksternal, atau browser. Tunggu dua detik adalah ambang pemilihan FIFO, bukan jaminan konfirmasi. Waktu staging, admission, overshoot dan backlog tetap dicatat. Gas bukan biaya uang; throughput serial bukan kapasitas maksimum; selisih ukuran direktori bukan penyimpanan kontrak terisolasi.

Analisis hanya memakai kelompok main VALID. Unit independen adalah lima paired block. Kuantil menggunakan interpolasi linear `(n-1)*p`; SD menggunakan `n-1`. Efek per pasangan, rasio, log-ratio, mean, median dan rentang dilaporkan deskriptif. Warm-up, pilot, reliability, calibration, dan preflight tidak digabung. Run lambat yang valid dipertahankan.

```powershell
node tools/phase9b/analyze.cjs
```

Analisis menolak matriks tidak lengkap. Output menyertakan seluruh transaksi dan record dengan label fase, proof, resource, ringkasan run, paired effect dan attempt invalid. Tidak ada angka hasil utama sebelum eksekusi aktual.
