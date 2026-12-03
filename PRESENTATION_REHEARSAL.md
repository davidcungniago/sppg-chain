# Gladi Bersih Presentasi

## Pemeriksaan otomatis tanpa transaksi baru

Jalankan `docker compose up -d`, tunggu frontend sehat, kemudian:

```powershell
node scripts/presentation-preflight.cjs
```

Perintah ini memeriksa sesi/peran nyata, database, jaringan, observer, arsip penelitian, agregat publik, serta dua distribusi yang **sudah** selesai dengan proof dan byte dokumen yang cocok. Hasil dan referensi evidence disimpan di `.runtime/presentation/rehearsal/preflight.json`. Tidak membuat proposal, distribusi, approval, anchoring atau pembayaran baru. Login/logout tetap membuat dan mencabut sesi aplikasi.

Hasil aktual terakhir: 11 pemeriksaan PASS, nol transaksi blockchain baru. Pemeriksaan arsip tidak menjalankan benchmark.

## Urutan latihan presenter

1. **Operator SPPG:** buka ringkasan, telusuri pengadaan/distribusi, lalu tunjukkan satu evidence individual dan satu batch dari hasil preflight. Untuk operasi baru, gunakan identifier baru serta wallet yang cocok; jangan mengulang settlement yang sudah selesai.
2. **Tiga institusi:** gunakan akun dan wallet masing-masing BGN, Pemda, Inspektorat. Tinjau payload lengkap sebelum approval. Jangan mengganti institusi wajib dengan Kemendikdasmen atau menganggap consensus quorum sebagai approval bisnis.
3. **Sekolah:** buka penerimaan, periksa sekolah/jumlah/digest. Scan hanya mengisi token. Penekanan tombol konfirmasi, validasi backend, signature dan receipt blockchain tetap diperlukan.
4. **Auditor:** buka verifikasi, tempel evidence ID dari preflight, tunjukkan commitment dan proof. Auditor tetap read-only; observer adalah non-validator.
5. **Research:** tampilkan arsip 45 run dan tiga workload secara terpisah dari metrik live. Jangan meluncurkan eksperimen baru.
6. **Publik:** tunjukkan hanya agregat yang diizinkan, tanpa dokumen internal.

## Uji kamera fisik yang harus dilakukan presenter

- Gunakan URL localhost pada laptop atau HTTPS pada perangkat lain. `127.0.0.1` di telepon menunjuk telepon itu sendiri, bukan laptop. Compose saat ini hanya diekspos pada loopback; jangan membuka endpoint LAN/RPC secara sembarangan.
- Klik **Pindai QR dengan kamera**. Berikan izin kamera melalui browser secara sadar. Kamera tidak diminta saat halaman baru dibuka.
- Pastikan preview muncul dan sebuah QR token distribusi dapat terbaca. Token harus ditinjau sebelum konfirmasi. Token uji sintetis hanya menguji pemindai, tidak memberi hak mengonfirmasi distribusi.
- Klik **Tutup kamera** atau pindah halaman. Pastikan indikator penggunaan kamera mati. Jika kamera sibuk, tutup aplikasi pemakai kamera secara manual.
- Uji izin ditolak dan fallback manual. Jika BarcodeDetector tidak tersedia, pemindai lokal otomatis membaca frame pada perangkat. Jika izin kamera ditolak atau perangkat tidak tersedia, tempel token manual; aturan otorisasi tetap sama.

Empat belas tes browser baru memakai **stream dan hasil detector terkontrol**: unsupported, izin ditolak, perangkat tidak ada/sibuk, invalid QR, pengisian token tanpa submit, detector lambat/error, cancel saat izin tertunda, navigasi dan kegagalan playback. Screenshot `camera-fallback-*.png` adalah bukti pengujian sintetis, bukan bukti kamera fisik atau receipt bisnis valid. Tidak ada file/video kamera yang diunggah oleh komponen pemindai.

## Wallet presenter

Pilihan presenter adalah MetaMask. Dukungan protokol `eth_sendTransaction`, intent payload dan gateway lokal berizin sudah diimplementasikan dan diuji. Panduan lengkap berada di `METAMASK_DEMO_GUIDE.md`. Siapkan jaringan melalui panel wallet, impor hanya akun aplikasi sintetis yang cocok secara pribadi, dan jangan membuka kunci validator/JWT.

Pengujian memakai adapter protokol MetaMask pada host, bukan extension yang dipasang manusia. Install/import/network popup serta gladi lengkap pada extension nyata tetap perlu dilakukan presenter. Tidak ada private key yang dimasukkan ke formulir website atau dipindahkan ke frontend.

## Hasil yang belum dapat diklaim

Belum ada validasi extension wallet manusia, kamera fisik presenter, gladi kelompok, atau persetujuan dosen atas adaptasi QBFT/EIP-712. Tes otomatis tidak menggantikan keempat hal ini. Perubahan ini tidak mengubah kontrak maupun penelitian historis.


## Hasil gladi MetaMask bersama pemilik

Pemilik mengonfirmasi memakai extension MetaMask di Microsoft Edge. Alur proposal metamask-sppg-20261204-01 selesai: akun SPPG membuat proposal dan permintaan, BGN/Pemda/Inspektorat menandatangani approval masing-masing, lalu SPPG mengeksekusi proposal. Enam transaksi unik diverifikasi melalui 30 perbandingan receipt pada empat validator serta observer; status proposal 2 (Disetujui), required/voted mask 7, request state 1 (Consumed), dan proyeksi PostgreSQL cocok. SPPG mengirim tiga transaksi melalui wallet transport; tiga approval EIP-712 diteruskan backend sebagai relayer. Ini tidak berarti backend memegang kunci institusi.

Eksekusi terakhir: 0x25e6f388155b9cdf59a927c09577cb650e5db5f4c934df36ea6111d63141f5b3, blok 33249. Bukti tersanitasi: .runtime/presentation/metamask-setup/owner-metamask-proposal-flow-summary.json dan laporan/receipt setiap tahap. Tidak ada transaksi bisnis yang disubmit agent pada pendampingan ini. Laporan instalasi/popup berasal dari pemilik; receipt, event, signer approval, binding payload dan state diperiksa langsung melalui RPC.

Catatan pemulihan: akun yang dipilih di MetaMask juga perlu dihubungkan ke website. Memilih nama akun saja tidak menjamin akun itulah yang diberikan provider kepada website. Pemeriksaan awal Pemda dilakukan sebelum pemilik selesai menyetujui; setelah pemilik menyelesaikan, receipt terkonfirmasi dan tidak ada submit ulang. Query log inspeksi semula melewati limit RPC, lalu diperbaiki menjadi chunk maksimal 1000 blok tanpa mengubah konfigurasi jaringan. Bukti koreksi dipertahankan.

Cakupan lulus adalah proposal dan tiga approval. Alur pengadaan, distribusi, receipt sekolah, individual/batch dan pembayaran belum dijalankan ulang melalui extension asli dalam sesi pendampingan ini; hasil otomatis sebelumnya tetap bukti terpisah. Kamera fisik, gladi kelompok, serta penerimaan akademik tetap pending. Benchmark penelitian tidak diulang.
