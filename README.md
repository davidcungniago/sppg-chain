# SPPG-Chain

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

### Docker untuk aplikasi demo

Docker Desktop dengan Linux containers diperlukan. Jaringan Besu dan PostgreSQL tetap dibuat oleh launcher di atas; `compose.yaml` di root menambahkan API dan frontend ke jaringan internal demo yang sama. Jalankan `npm ci`, `npm ci --prefix versions/demo/frontend`, `npm run build:demo`, lalu `npm run network:init -- --variant=demo`, `npm run network:up -- --variant=demo`, `npm run db:init -- --variant=demo`, `npm run deploy -- --variant=demo`, dan `npm run seed -- --variant=demo --lab-fixtures` **sekali** untuk runtime baru. Setelah deployment tersedia:

```powershell
docker compose up --build -d
docker compose ps
```

Buka `http://127.0.0.1:5283`; API tersedia di `http://127.0.0.1:3215`. `docker compose logs backend` membantu memeriksa startup. Aplikasi membaca secret dari `.runtime/demo` melalui bind mount lokal; folder ini tetap diabaikan Git. Hentikan aplikasi dengan `docker compose down`, lalu jaringan dengan `npm run network:stop -- --variant=demo`. `down` tidak menghapus volume jaringan. Jika `.runtime/demo` sudah dibuat sebelum setup Docker ini, buat runtime baru hanya jika data lama memang tidak diperlukan; konfigurasi Besu lama tidak memuat nama host container pada allowlist RPC.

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
