# Reproducibility Guide

Jalankan dari root workspace: `python phase-10-report/scripts/analyze.py`. Python 3 dan Matplotlib diperlukan; versi aktual dicatat pada runtime_versions.json. Script tidak menjalankan Docker, Node.js, RPC, atau transaksi blockchain.

Input berada pada `phase-9-report/stage-9b`. Arsip review menyertakan folder source-data: pindahkan isinya ke lokasi tersebut untuk reproduksi pada workspace baru. Salin folder phase-10-report ke root workspace yang sama. Resolver memakai nama akhir direktori run agar path Windows historis tidak menghambat pemindahan data.

Total gas dihitung dengan integer; rasio dan durasi menggunakan float IEEE754. Kuantil memakai interpolasi linear dan uji sensitivitas mengenumerasi semua 32 konfigurasi tanda tanpa RNG. Script menolak ketidaksesuaian checksum protokol, counts, relasi data, fase, dan nilai referensi. Input checksum diperiksa kembali pada akhir analisis. Output numerik deterministik; timestamp dan metadata arsip dapat berubah.

Semua grafik tersedia sebagai PNG 350 dpi dan SVG. Caption memuat satuan, ukuran sampel, dan batas pengukuran. Checkpoint Phase 10 disimpan terpisah untuk mempertahankan bukti Phase 9. Tidak ada eksperimen yang perlu diulang dan tidak ada Phase 11 otomatis.
