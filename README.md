# SPPG-Chain

**Panduan pengguna:** [Langkah lengkap penggunaan website, MetaMask, seluruh peran, dan alur bisnis](PANDUAN_PENGGUNA_LENGKAP.md).

Laboratorium sintetis untuk evaluasi individual anchoring dan Merkle batching pada audit distribusi MBG. Tujuan: memeriksa integritas bukti, otorisasi institusi dan trade-off gas/latensi secara reproducible. Bukan layanan pemerintah.

```mermaid
flowchart LR
 UI[React frontend] --> API[Fastify API]
 API --> DB[(PostgreSQL dan dokumen off-chain)]
 API --> SC[Smart contracts]
 SC --> V[4 validator Besu QBFT]
 O[Observer demo baca-saja] --> V
 R[Phase 10 snapshot] --> UI
```

Historical: empat validator, tanpa observer, baseline 45-run. Demo12A.1: empat validator + observer non-voting, proposal tiga institusi, auditor/investigator terpisah. Sumber persis runner historis berada di `research/frozen-main-source`; adapter publikasi di `versions` bukan pengganti sumber eksperimen.

Stack: Solidity0.8.28/London, OpenZeppelin5.0.2, Besu26.11.2, TypeScript/Fastify, PostgreSQL17, React/Vite, Python verifier. Lockfile mempertahankan versi.

![Monitor demo](evidence/demo/screenshots/04-four-validators-and-observer.png)

Hasil:45run,15paired comparison groups,15.750measured records,750warm-up,6.310measured transactions,16.500packages tercatat independently verified. GroupA990record/run: gas/record306300.51individual,264003.80batch10,254514.16batch30; penurunan13.81%/16.91%. Pada0.2record/s singletonbatch menambah gas~32.41%; overloadteruji mengurangi P95 pipeline~89.9%. Exact sign-flip n5 tidak menetapkan signifikansi5%; throughput serial bukan kapasitas maksimum dan gas bukan penghematan uang.

### Prototipe presentasi

Halaman login memakai ilustrasi yang disediakan pemilik, pose kiri tambahan berbantuan AI, animasi berjalan lalu menyapa, dan palet terracotta-krem. Setelah login tersedia panduan kontekstual, pemeriksaan kecocokan wallet, perjalanan distribusi dari state aktual, serta saran ID approval yang siap dieksekusi. Lihat `PRESENTATION_FLOW.md`, `PRESENTATION_VALIDATION.md`, dan `ASSET_NOTICES.md`.

Untuk runtime demo lokal yang sudah memiliki akun, jalankan `npm run demo:passwords` sekali saat PostgreSQL aktif bila membutuhkan password presentasi. Username `lab.<peran>` memakai password `<peran>`; contohnya `lab.sppg` / `sppg`. Reset hanya memengaruhi akun sintetis yang diperiksa perannya, mencabut sesi lama dan menyimpan backup hash secara lokal. Password pendek tidak untuk layanan publik. Jangan commit `.runtime`. Login tetap terpisah dari otorisasi wallet.

### Demo registrasi dan proposal dengan kuorum 3 dari 4

Gunakan checkout terpisah dari demo lama. Empat institusi dapat menyetujui registrasi dan proposal. Tiga institusi berbeda cukup untuk memenuhi kuorum. Demo ini memakai proyek Docker dan volume tersendiri serta subnet `172.31.88.0/24`. Hentikan demo lama dari foldernya dengan `docker compose stop` sebelum menyalakan demo kuorum karena port lokalnya sama.

Dari CMD di checkout baru, lakukan penyiapan satu kali. Hentikan urutan jika suatu langkah gagal dan periksa hasilnya sebelum melanjutkan.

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

Buka http://127.0.0.1:5283. Gunakan akun sintetis dari runtime baru dan perbarui RPC MetaMask melalui **Wallet transaksi**. Untuk startup berikutnya cukup `docker compose up -d` dari checkout ini. Hentikan dengan `docker compose stop` untuk menyimpan volume. Kredensial dan manifest lokal berada di `.runtime/demo`.

### Menjalankan demo dengan Docker Compose

Untuk runtime demo yang sudah diinisialisasi dan memiliki deployment, jalankan dari direktori ini:

```powershell
docker compose up -d
```

Buka http://127.0.0.1:5283. Backend menunggu database dan RPC; startup awal dapat memerlukan beberapa menit. Periksa status dengan `docker compose ps` dan log dengan `docker compose logs --tail 100 backend`. Hentikan tanpa menghapus data dengan `docker compose stop`. Jangan gunakan `docker compose down -v` karena menghapus volume.

Compose memakai `.runtime/demo` dan volume `sppg-public-demo` yang sudah ada. Pada instalasi baru, ikuti langkah inisialisasi, migrasi, deployment, dan seed di bawah sekali saja; jangan ulangi `network:init` atau `deploy` pada runtime yang sudah memiliki data. Compose ini adalah demo lokal dan mengaktifkan lab relay, bukan konfigurasi produksi. Frontend Compose menyajikan hasil build statis dan memproxy API pada origin yang sama; Vite hanya dipakai saat pengembangan. Setelah mengubah source, jalankan `docker compose up -d --build`. Docker Desktop dan WSL2 harus siap; port 5283, 3215, 26435, dan 21545?21549 harus tersedia.

Prasyarat: Node22, npm11, Python3.12, Docker Desktop Linux/Compose, WSL2 3GB dan pagefile Windows aktif. Host uji adalah satu laptop; simpan resource baseline sebelum menjalankan jaringan. Hindari dua jaringan sekaligus.

```powershell
npm ci
npm ci --prefix versions/demo/frontend
npm ci --prefix versions/historical/frontend
npm run build:demo
npm run network:init -- --variant=demo
npm run network:up -- --variant=demo
npm run db:init -- --variant=demo
npm run deploy -- --variant=demo
npm run seed -- --variant=demo --lab-fixtures
npm run backend:demo -- --lab-relay
```

Terminal lain: `npm run frontend:demo`. URL frontend5283/backend3215. `network:init` menghasilkan RSAJWT, identitas node/aplikasi, database password dan konfigurasi lokal di `.runtime/demo`. Kredensial akun ada di `.runtime/demo/secrets/users-new-*.json`; jangan commit. Wallet aplikasi harus cocok dengan sesi; backend tidak menandatangani sebagai institusi. Flag lab-relay hanya mengirim signature asli.

Alur: register SPPG/vendor/sekolah → tiga approval BGN/Pemda/Inspektorat → activate → budget dan payment binding governance → proposal → procurement → distribution → school QR+signature → evidence → individual/batch → payment → audit. Script acceptance di `versions/demo/tools/acceptance.cjs` menjalankan fixture sintetis melalui API dan kontrak; bukan benchmark. UI memerlukan wallet EVM yang diimpor lokal dengan identitas sintetis. Research Lab memakai snapshot Phase10 read-only, hanya roleRESEARCH; hasil arsip berbeda dari monitor live.

```powershell
npm run test:historical
npm run test:demo
node scripts/backend-smoke.cjs
npm run check:scripts
npm run security:scan
python -m venv .runtime/analysis-venv
.runtime/analysis-venv/Scripts/python -m pip install -r requirements-analysis.txt
.runtime/analysis-venv/Scripts/python scripts/repository.py analysis
```

Struktur: `versions/{historical,demo}` aplikasi; `research` pilot/main/analysis terpisah; `evidence` screenshot/AF3; `third-party` lisensi; `provenance` checksum dan sanitasi; `scripts` adapter portable. Analisis selalu menulis ke runtime baru, bukan menimpa arsip.

Shutdown: `npm run network:stop -- --variant=demo`; tidak menghapus volume. Restart dengan network:up, periksa ready lalu lanjutkan journal. Jangan ulang deploy bila manifest ada. Jika Docker belum siap: `docker info`; periksa engineLinux/WSL sebelum retry. RPC memerlukan JWT; periksa chainID dan bytecode. PostgreSQL perlu siap sebelum migration; kegagalan transaksi migration harus ditinjau sebelum retry. Konflik port: cari proses pemilik, jangan hentikan proyek lain. Pada tekanan memori simpan log dan jeda hanya project sendiri; tidak menaikkan WSL/heap secara otomatis.

Lihat SECURITY.md, LIMITATIONS.md, THIRD_PARTY_NOTICES.md dan CONTRIBUTORS.md. AF3 PBFT→QBFT dan EIP-712 approval merupakan adaptasi akademik pending. Tidak ada realIoT, dana nyata atau klaim fullAF3/productionready. Integritas kriptografi tidak membuktikan kejadian fisik. Pengembangan kode dan dokumentasi dibantu AI; anggota wajib memeriksa dan melakukan kontribusi autentik sendiri. Lisensi proyek belum ditetapkan pemilik; publikasi belum diotorisasi.

## Dokumen foto pada demonstrasi presentasi

Versi demo menerima TXT UTF8 serta foto PNG/JPEG sintetis (maksimum 1 MiB). Gunakan berkas yang sama saat membuat distribusi dan saat mengunggah evidence. Verifikasi proof mendukung byte berkas asli. PNG dibatasi 8-bit non-interlaced grayscale/RGB/RGBA dan maksimum 4 megapiksel; JPEG memakai validasi struktur dan dimensi. Validasi bukan pemindaian malware. Jangan gunakan foto anak atau data pribadi.

Backend Docker menerapkan migrasi pending pada schema demo secara otomatis sebelum readiness. Startup tetap `docker compose up -d`; data historis dan kontrak tidak dimigrasi. Panduan lengkap: [PRESENTATION_FLOW.md](PRESENTATION_FLOW.md), status pengujian: [PRESENTATION_VALIDATION.md](PRESENTATION_VALIDATION.md).

## Integrasi MetaMask (versi demo)

Buka panel **Wallet transaksi** untuk menyiapkan jaringan dan memeriksa alamat akun. Transaksi MetaMask memakai gateway loopback ber-capability dan intent payload yang diotorisasi, bukan RPC Besu terbuka. Private key institusi tetap pada wallet. Panduan import akun sintetis, jaringan, pemulihan dan batas pengujiannya tersedia di [METAMASK_DEMO_GUIDE.md](METAMASK_DEMO_GUIDE.md). Startup tetap `docker compose up -d`; schema demo menerapkan migrasi 012 secara otomatis. Historical research tidak menggunakan jalur ini.

## Pemindaian QR

Browser tanpa BarcodeDetector native kini menggunakan decoder lokal ketika kamera dibuka. Piksel tidak diunggah; hasil scan tetap harus melalui identitas sekolah, nonce/expiry, tanda tangan dan validasi backend. Bila kamera tidak dapat digunakan, input token manual tetap tersedia. Lisensi decoder Apache-2.0 disertakan pada source dan aset browser; lihat THIRD_PARTY_NOTICES.md. Pengujian kamera fisik tetap bagian gladi presenter.


Panduan pengajuan terbaru: [Proposal dan Persetujuan](PROPOSAL_AND_APPROVAL_GUIDE.md). Nama/rincian proposal disimpan off-chain dengan digest terverifikasi; aplikasi membuat ID dan mencocokkan approval otomatis.
