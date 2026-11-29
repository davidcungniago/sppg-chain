from pathlib import Path
import json,datetime
r=Path(__file__).resolve().parents[1]
def write(name,title,s):(r/name).write_text('# '+title+'\n\n'+s.strip()+'\n',encoding='utf-8')
write('README.md','SPPG-Chain','''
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
''')
write('DEMO_GUIDE.md','Demo Guide','Ikuti README.md untuk clean install. Acceptance dijalankan dari versions/demo: `node tools/acceptance.cjs`, kemudian `node tools/demo-security.cjs` dan `node tools/demo-independent.cjs`. Journal `.runtime/acceptance` mempertahankan receipt; jangan hapus atau replay transaksi. Langkah bindPayment merupakan konfigurasi deployment berapproval, bukan endpoint pengguna umum. Frontend:5283; backend:3215. Bukti baru tidak menjadi bagian benchmark historis.')
write('CONTRIBUTORS.md','Proposed Authentic Contributions','''
Ini penugasan mendatang, bukan catatan kerja yang sudah dilakukan.

| Course | Member | Files and task | Acceptance |
|---|---|---|---|
|Distributed Systems|David Cungniago 2410101035|ARCHITECTURE.md;REPRODUCIBILITY.md: tinjau batas pengukuran dan integrasi|Cross-check protokol dan offline analysis|
|Distributed Systems|Cyril Natasha 2410101009|research/phase-10-report; ResearchArchive: reproduksi data dan visualisasi|45run dan hasil numerik cocok; filter3workload|
|Distributed Systems|Celine Mercy Taasiringan 2410101043|LIMITATIONS.md;RESEARCH_RESULTS.md: verifikasi referensi dan usability|Sumber primer dan review screenshot tercatat|
|Blockchain Technology|David Cungniago 2410101035|scripts/bootstrap.cjs;contracts: review deployment dan approval|143tests dan receipt deployment cocok|
|Blockchain Technology|Celine Mercy Taasiringan ID perlu konfirmasi|versions/demo/frontend: review workflow/aksesibilitas|Keyboard dan responsive390/768/1280/1440|
|Blockchain Technology|Rhfki Syahputra ID pending|backend;migrations;scripts/bootstrap.cjs|Clean install PostgreSQL dan dua workflow|
|Blockchain Technology|Jovan Vito ID pending|test/proposal.test.cjs;verifier;SECURITY.md|Negative authorization dan Python online proof|

Setiap anggota meninjau, menguji dan commit dengan akun sendiri. Tidak ada commit buatan/backdate atau statistik kontribusi palsu.
''')
write('CONTRIBUTING.md','Contributing','''
Import awal harus memakai pesan `Import existing SPPG-Chain laboratory and research artifacts`. Jangan membuat sejarah seolah semua kode baru ditulis pada hari import. Buat branch `docs/<topic>` atau `test/<topic>`, perubahan kecil dengan bukti tes, kemudian PR dan reviewer lain. Tidak ada push di fase ini.

Setelah semua gate manusia disetujui: `git init -b main`, `git add .`, periksa `git diff --cached`, lalu `git commit -m "Import existing SPPG-Chain laboratory and research artifacts"`. Tambahkan remote milik owner kemudian push hanya setelah izin eksplisit. Usulan nama `sppg-chain`, deskripsi `Synthetic permissioned blockchain audit platform and reproducible evidence-anchoring research`. Lisensi proyek ditetapkan pemilik bersama contributor; jangan menambahkan lisensi sepihak.
''')
