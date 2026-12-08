# Validasi demo SPPG-Chain

Dokumen ini merangkum hasil pengujian prototipe akademik dengan data sintetis. Untuk menjalankan demo dan melihat alur pengguna, buka [README](README.md).

## Cakupan pengujian

| Area | Hasil yang tercatat |
| --- | --- |
| Navigasi dan hak akses | 69 pemeriksaan regresi browser dan 45 pemeriksaan halaman ringkasan untuk 11 akun. Cakupan meliputi menu sesuai peran, penolakan akses publik ke fitur terbatas, dan tampilan responsif. |
| Pengajuan proposal | 17 pemeriksaan integritas dan notifikasi, 30 pemeriksaan backend, dan 18 pemeriksaan integrasi. Enam transaksi dibandingkan pada empat validator dan satu observer. |
| MetaMask di Microsoft Edge | Pembuatan proposal, pengajuan persetujuan, tiga persetujuan institusi, dan aktivasi proposal diselesaikan pada satu deployment demo. Enam receipt diperiksa pada lima node. |
| Bukti distribusi | Preflight memeriksa dua distribusi yang sudah selesai, masing-masing dengan individual anchoring dan Merkle batching, serta kecocokan proof dan dokumen. |
| Pemindai QR | Pengujian browser menggunakan input sintetis untuk memeriksa izin kamera, pemindaian lokal, pembatalan, dan pengisian token secara manual. |

Hasil di atas berasal dari beberapa tahap pengujian. Validasi ekstensi MetaMask mencakup proposal dan persetujuan. Pengujian alur distribusi, penerimaan, pencatatan bukti, dan pembayaran menggunakan fixture terpisah. Pengujian kamera memakai input sintetis. Hasil benchmark tersedia di [arsip penelitian](research/), dan artefak yang disertakan tersedia di [evidence/demo](evidence/demo/).

## Pemeriksaan pada instalasi lokal

Dari root repositori, jalankan perintah berikut setelah demo siap untuk memeriksa peran, jaringan, hasil arsip, agregat publik, dan bukti yang sudah tercatat.

```powershell
node scripts/presentation-preflight.cjs
```

Untuk memeriksa validasi metadata proposal, jalankan perintah berikut setelah memasang dependensi dan membangun demo.

```powershell
node scripts/proposal-content-tests.cjs
node scripts/backend-smoke.cjs
```

Aplikasi memeriksa kesesuaian nama, deskripsi, anggaran, dan lingkup SPPG dengan digest proposal sebelum menampilkan rincian. Konfirmasi sukses tampil setelah receipt transaksi berhasil diverifikasi.

## Diagnosis startup Docker

Jika readiness gagal dengan `BACKEND_RECOVERY_REQUIRED`, periksa log backend. Startup memeriksa koneksi, chain ID, bytecode kontrak, dan checkpoint sinkronisasi. Pada satu insiden checkpoint, riwayat transaksi dan bytecode diverifikasi terhadap lima node sebelum hash checkpoint lokal diperbarui. Layanan kembali siap tanpa pengiriman ulang transaksi bisnis.

Untuk runtime demo dengan `CHECKPOINT_BLOCK_MISMATCH`, pengelola dapat menghentikan backend dan menjalankan pemeriksaan tanpa perubahan data.

```powershell
docker compose stop backend
node scripts/recover-demo-checkpoint.cjs
```

Jika helper menyatakan checkpoint memenuhi syarat pemulihan dan backup dapat dibuat, jalankan `node scripts/recover-demo-checkpoint.cjs --apply` lalu `docker compose up -d`. Pertahankan volume dan data untuk diagnosis jika pemeriksaan gagal.
