# SPPG-Chain

SPPG-Chain adalah prototipe akademik untuk menelusuri dan mengaudit distribusi Makan Bergizi Gratis (MBG) dengan data sintetis. Versi demo menyediakan alur registrasi lembaga, proposal, pengadaan, distribusi, penerimaan sekolah, pencatatan bukti, dan pembayaran simulasi.

## Menjelajahi aplikasi

- Pilih **Transparansi publik** di halaman awal untuk melihat ringkasan agregat tanpa akun. Pengguna institusi mengisi **Nama pengguna** dan **Kata sandi**, lalu memilih **Masuk**.
- Menu ruang kerja mengikuti peran dan lingkup akun. Operator SPPG mengelola pengajuan dan distribusi, institusi meninjau pengajuan di **Pusat persetujuan**, dan sekolah menandatangani penerimaan melalui **Penerimaan & QR**.
- **Wallet transaksi** digunakan untuk menyiapkan jaringan MetaMask dan memeriksa kecocokan akun. Registrasi dan proposal pada deployment demo terbaru memerlukan persetujuan minimal tiga dari empat institusi, yaitu BGN, Pemda, Inspektorat, dan Kemendikdasmen.
- Auditor dapat menelusuri **Jejak audit**, memeriksa bukti dan melihat kondisi jaringan. Akun peneliti dapat membuka arsip eksperimen di **Laboratorium riset**.

[Panduan lengkap](PANDUAN_PENGGUNA_LENGKAP.md) mencakup akun, pengaturan MetaMask, langkah tiap fitur, dan persiapan presentasi.

## Menjalankan demo lokal

### Instalasi baru

Siapkan Node.js 22, npm 11, dan Docker Desktop dengan Linux containers serta Docker Compose. Pada Windows, lingkungan uji menggunakan WSL2 dengan alokasi 3 GB dan pagefile aktif. Pastikan port 5283, 3215, 26435, dan 21545–21549 tersedia. Hentikan demo lama dari foldernya dengan `docker compose stop` sebelum menjalankan demo lain yang memakai port yang sama.

Jalankan perintah berikut dari **Command Prompt (CMD)** pada checkout baru. Jika ada langkah yang gagal, periksa pesan kesalahan sebelum melanjutkan.

```cmd
npm ci
npm ci --prefix versions/demo/frontend
npm run build:demo
npm run network:init -- --variant=demo --quorum-demo
copy /Y compose.quorum.override.yaml compose.override.yaml
docker compose up -d --wait bgn pemda inspektorat kemendikdasmen observer gateway postgres
npm run db:init -- --variant=demo
npm run deploy -- --variant=demo
npm run seed -- --variant=demo --lab-fixtures
docker compose build backend
docker compose up -d --wait
curl -f http://127.0.0.1:5283/api/health/ready
```

Instalasi ini membuat runtime, identitas, dan deployment demo terisolasi. File `compose.override.yaml` menetapkan nama proyek Docker yang sesuai dengan runtime kuorum. Akun hasil seed berada di `.runtime/demo/secrets/users-new-*.json`. Pengelola dapat menjalankan `npm run demo:passwords` sekali untuk menerapkan [password presentasi lokal](PANDUAN_PENGGUNA_LENGKAP.md#3-akun-password-dan-pembagian-peran). Simpan `.runtime` secara lokal.

### Membuka kembali demo

Dari folder repositori yang sudah diinisialisasi, jalankan perintah berikut.

```powershell
docker compose up -d
docker compose ps
curl.exe -f http://127.0.0.1:5283/api/health/ready
```

Buka [SPPG-Chain lokal](http://127.0.0.1:5283) setelah layanan siap. Periksa `docker compose logs --tail 100 backend` jika layanan belum siap. Gunakan `docker compose stop` untuk berhenti sambil menyimpan data dan `docker compose up -d --build` setelah perubahan source yang membutuhkan rebuild. Pertahankan runtime, deployment dan volume yang sudah berisi transaksi.

## Bukti digital dan penelitian

Demo mendukung pencatatan bukti secara individual atau Merkle batching hingga 30 bukti per batch. Distribusi dan evidence menggunakan dokumen sintetis yang sama, berupa TXT UTF-8, PNG, atau JPEG hingga 1 MiB. Paket verifikasi memeriksa kecocokan dokumen dengan komitmen blockchain. Kejadian fisik di luar sistem memerlukan pembuktian tersendiri.

Empat validator Hyperledger Besu menjalankan konsensus QBFT. Observer demo membaca ledger tanpa ikut voting. Aplikasi menggunakan React/Vite, Fastify, PostgreSQL, dan smart contract Solidity. Dokumen dan rincian proposal disimpan off-chain dengan digest untuk pemeriksaan integritas.

Arsip Phase 10 mencakup 45 run, 15 kelompok perbandingan berpasangan, dan 15.750 record terukur. Pada workload batch penuh Group A, gas per record turun dari 306.300,51 untuk pencatatan individual menjadi 264.003,80 pada batch 10 dan 254.514,16 pada batch 30. Hasil bergantung pada workload. Lihat [hasil penelitian](RESEARCH_RESULTS.md), [laporan Phase 10](research/phase-10-report/), dan [cara mereproduksi analisis](REPRODUCIBILITY.md).

## Referensi

- [Arsitektur](ARCHITECTURE.md) dan [batasan](LIMITATIONS.md)
- [Panduan pengelola demo dan acceptance](DEMO_GUIDE.md)
- [Riwayat validasi demo dan pemulihan startup](PRESENTATION_VALIDATION.md)
- [Keamanan](SECURITY.md), [atribusi ilustrasi](ASSET_NOTICES.md), dan [lisensi dependensi](THIRD_PARTY_NOTICES.md)
- [Panduan kontribusi](CONTRIBUTING.md) dan [rencana kontribusi akademik](CONTRIBUTORS.md)

Source aplikasi berada di `versions/demo` dan `versions/historical`. Runner eksperimen asli berada di `research/frozen-main-source`. Laporan tersedia di `research`, sedangkan spesifikasi dan artefak verifikasi tersedia di `evidence`. Penggunaan aset untuk rilis publik dan lisensi proyek memerlukan konfirmasi pemilik.
