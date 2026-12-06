# Riwayat Validasi Demo SPPG-Chain

Catatan berikut merekam kondisi dan label UI saat pengujian. Untuk label dan kebijakan approval pada source terbaru, gunakan [panduan pengguna](PANDUAN_PENGGUNA_LENGKAP.md).

Status: versi demonstrasi lokal, bukan produksi atau klaim AF3 penuh. Branch `feat/final-presentation-prototype`.

## Perubahan

- Login terracotta-krem, ilustrasi dari pemilik dan pose kiri berbantuan AI, animasi masuk lalu berbalik, reduced motion, dan panduan kontekstual.
- Perjalanan distribusi memakai state workspace aktual. Pemeriksaan wallet membantu mendeteksi akun atau jaringan yang tidak cocok. Request approval siap eksekusi tersedia sebagai saran, tetap divalidasi backend dan kontrak.
- Password 11 akun sintetis telah diubah melalui perintah eksplisit lokal; hash scrypt, role, account dan scope dipertahankan. Sesi sebelumnya dicabut. Kebijakan password normal tidak diubah.
- Frontend Docker menyajikan build statis dengan proxy API same-origin. Aset sumber, secret runtime, dan endpoint RPC tidak disajikan sebagai berkas frontend.
- Respons401 dari permintaan sesi lama tidak membatalkan sesi baru setelah pergantian akun.

## Hasil aktual

| Suite | Hasil | Batas bukti |
|---|---|---|
| Kontrak demo | 143 passing | Hardhat, no-compile; tidak mengubah deployed contracts |
| Kontrak historis | 127 passing | Regresi lokal; tidak menjalankan benchmark |
| Backend smoke | 18 PASS | Dua versi; pengujian kegagalan dependency terisolasi |
| API presentasi | 31 PASS | Login11role, logout, role restriction, public allowlist, network, snapshot; PostgreSQL/Besu aktual |
| Browser presentasi | 65 PASS | Satu context sequential, semua role, halaman workflow, proof/payment state lama, visual responsive, guide, boundary static |
| Acceptance integration | 8 kelompok PASS | Reuse journal56transaksi; kedua workflow yang sudah selesai direkonsiliasi, bukan transaksi baru diulang |
| Targeted security | 9 PASS | Observer/API permission, investigator, readonly gateway, lima RPC konsisten |
| Python independen | 2 PASS | Individual dan batch, commitment aktual dibaca melalui RPC observer |
| Session race | PASS | Stale401 tidak mengeluarkan sesi baru; current401 tetap mengakhiri sesi |
| Baseline research | 597 file cocok | Protocol SHA256 dan data manifest cocok; historical source tidak diubah |

Log lengkap dan screenshot berada di `.runtime/presentation/`; folder ini tidak ikut Git. Pemeriksaan registry/runtime tidak membuktikan keamanan produksi atau ketahanan semua serangan.

## Operasional

Dari root jalankan `docker compose up -d`, buka http://127.0.0.1:5283. Seluruh jaringan demo, PostgreSQL, backend, frontend dimulai oleh Compose. Pada perubahan source gunakan build sekali: `docker compose up -d --build`; setelah itu cukup up. Instalasi baru tetap memerlukan init/migration/deploy/seed sekali; runtime lama tidak ditimpa.

Cold restart diuji dengan `docker compose stop`, kemudian `docker compose up -d`. Canonical prefix, bytecode lima kontrak pada lima endpoint, jumlah evidence/transaksi DB, dan journal transaksi lama diperiksa setelah restart. Validator memerlukan waktu untuk membuka RPC; backend mencoba lagi secara terbatas dan frontend menunggu readiness. Ini bukan kegagalan transaksi bisnis.

Frontend container hasil build terukur sekitar6–11MiB pada sesi ini dibanding sekitar187MiB saat sebelumnya menjalankan Vite. Ini observasi diagnostik, bukan benchmark terkontrol. Cap validator512MiB, heap256MiB dan WSL3GB tidak diubah. Resource baseline, cgroup dan OOM observations disimpan sebagai evidence lokal; tidak ada klaim stabilitas jangka panjang baru.

## Kegagalan dan koreksi

- Percobaan API pertama memakai sender yang tidak tersedia dalam file password baru; diperbaiki membaca account dari sesi terautentikasi. Penolakan400 adalah benar.
- Repetisi login cepat menghasilkan429; rate limit dipertahankan, pengujian diulang dalam window baru.
- Grid mobile tertimpa aturan desktop yang lebih akhir; diperbaiki dan diuji posisi kolom serta screenshot, tidak hanya overflow.
- Encoding label observer diperbaiki; tes tidak lagi bergantung pada tanda baca khusus.
- Peralihan sesi berisiko dipengaruhi401 lama; guard versi sesi dan tes terarah ditambahkan. Seluruh suite browser diulang dan lulus.

## Batasan presentasi

Transaksi baru membutuhkan wallet EVM yang sesuai dengan sesi dan mendukung signing yang diminta aplikasi. Tidak ada private key dalam browser bundle atau signer institusional terpusat. Browser suite ini tidak memasukkan wallet extension dan tidak mengklaim membuat ulang kedua workflow bisnis melalui tanda tangan browser; keberhasilan business workflow berasal dari receipt dan kontrak aktual yang direkonsiliasi, plus acceptance integration yang memakai fixture yang sudah ada.

Dokumen bukti saat ini berupa teks UTF8 sintetis; foto, hardwareIoT, layanan identitas pemerintah, pembayaran nyata, HSM, MFA dan proteksi produksi lengkap belum diterapkan. Persetujuan akademik QBFT dan model EIP712 tetap pending. Arsip penelitian45run tetap terpisah dari versi demo dengan observer. Bukti kriptografi tidak membuktikan pengiriman fisik.

## Reproduksi pengujian

`node scripts/presentation-api-checks.cjs`, `node scripts/presentation-browser-checks.cjs`, `node scripts/presentation-session-check.cjs`, dan `node scripts/presentation-state-check.cjs --capture` / tanpa flag setelah restart. Jalankan API dan browser sequential; jangan melampaui20attempt login permenit. Browser memakai Microsoft Edge headless yang tersedia pada host; jika belum terpasang, siapkan browser Playwright yang sesuai. Password reset hanya dilakukan ketika memang diperlukan, bukan pada setiap up.


## Continuation: transaksi baru melalui frontend

Pemeriksaan lanjutan menemukan chain ID historis20261126 pada formulir evidence versi demo. Domain signature sekarang mengambil chain ID dari manifest API yang diverifikasi backend. Tidak ada perubahan kontrak, genesis, konsensus, atau historical research source.

Dua workflow baru dijalankan melalui frontend hasil build di Compose dengan satu context browser dan adapter wallet sintetis yang hanya berada pada proses pengujian host. Registrasi vendor dan pengadaan baru memakai tiga persetujuan independen BGN/Pemda/Inspektorat; SPPG dan sekolah aktif yang sudah ada tetap dipakai. QR, receipt sekolah, evidence signature, individual anchoring, Merkle batch berisi2record, pembayaran, dan audit dijalankan melalui antarmuka.

Hasil aktual:46transaksi berhasil,9checkpoint scenario,3record bukti. Ke46receipt dicocokkan pada5endpoint (230pemeriksaan receipt), dan3paket proof lolos Python verifier melalui RPC observer. Data dan log baru berada di `.runtime/presentation/continuation/browser-e2e`, terpisah dari penelitian45run. Ini menggantikan batasan sebelumnya bahwa pengujian browser terbaru hanya melihat hasil workflow lama.

Dua kegagalan selector tes dipertahankan: formulir sengketa disangka formulir distribusi dan file-upload dianggap tombol submit. Selector diperbaiki; transaksi sukses sebelumnya diverifikasi lewat state kontrak dan tidak dikirim ulang. Kegagalan awal path module juga dicatat sebelum transaksi dijalankan. Runner tidak boleh dipakai untuk mengulang fixture yang sudah selesai; gunakan verifier. Resume interrupted fixture memerlukan pemeriksaan signed journal dan receipt terlebih dahulu serta flag `--resume-after-reconciliation`.

Perintah tes, bukan startup aplikasi: PowerShell `$env:SPPG_ENABLE_SYNTHETIC_DEMO='1'; node scripts/presentation-e2e.cjs`. Jangan menaruh key atau adapter tes dalam bundle produksi. Verifikasi ulang hasil yang sudah selesai memakai `node scripts/presentation-e2e-verify.cjs`, tanpa transaksi bisnis baru.

Batasan yang tetap berlaku: wallet extension umum belum diuji; adapter pengujian mendukung eth_signTransaction dan eth_signTypedData_v4. Website tidak meminta private key. Bukti foto tetap belum didukung; teks sintetis dipakai dalam pengujian ini. Jadi alur inti presentasi telah tervalidasi, sementara dukungan foto dan pengujian wallet pilihan presenter belum boleh diklaim selesai.


## Role home and sidebar refinement

Sidebar memakai logo dari pemilik dengan ukuran224px pada desktop, latar hangat yang menyatu, identitas peran, dan navigasi sesuai izin. Seluruh akun nonpublik membuka ringkasan masing-masing setelah login; publik membuka agregat anonim. Tautan URLlangsung publik keoverview internal menampilkan aksesditolak, bukan loading tanpa akhir.

RoleOverview memakai workspaceAPI untuk jumlah pengadaan, distribusi, receipt, evidence, sengketa dan persetujuan. Approval yang menunggu tindakan difilter berdasarkan institusi yang required, belum voted, stateopen dan expiry; suara dihitung perinstitusi, bukan jumlahakun. Researchhome membaca total dari snapshotAPI; publichome hanya memakai field allowlist publicsummary. Angka0 pada antrean kosong tidak diisi data palsu.

Hasil aktual:45pemeriksaan rolehome untuk11akun lulus; ukuran1440/1280/768/390px diperiksa dan screenshot disimpan di `.runtime/presentation/role-homes`. Regresi browser terpisah69pemeriksaan lulus setelah menyesuaikan landinginstitusi keoverview sambil mempertahankan pemeriksaan pusatpersetujuan. Tidak ada transaksi bisnis baru, deploy, perubahan permissionbackend/kontrak atau mainbenchmark pada perbaikan tampilan ini.597artefak penelitian tetap cocok, dan patternscan tidak menemukan secret pada file publikasi yang diperiksa.

Checklist sisa pekerjaan ada di [persiapan presentasi](PANDUAN_PENGGUNA_LENGKAP.md#persiapan-presentasi). Review UI belum berarti dukungan foto atau wallet extension presenter telah selesai.

## Penyelesaian foto dan formulir presentasi (3 Desember 2026)

Perubahan hanya pada versi demonstrasi dan adapter Docker publikasi. Kontrak, schema evidence v2, consensus, dependencies dan baseline penelitian tidak diubah. Dokumentasi alur diperbarui di [alur pengguna](PANDUAN_PENGGUNA_LENGKAP.md#panduan-fitur).

| Suite / pemeriksaan | Hasil aktual | Bukti lokal |
| --- | --- | --- |
| Kontrak demonstrasi | 143 PASS | `.runtime/presentation/photo/contract-regression.log` |
| Backend smoke | 18 PASS, dua versi; bukan substitusi integrasi | `backend-smoke.log` |
| Decoder dokumen | 11 PASS; JPEG positif juga lulus pada fixture browser | `decoder-tests.json`, `browser-e2e/state.json` |
| API regression | 31 PASS | `api-regression.log` |
| Browser regression setelah perbaikan status | 69 PASS | `browser-regression-final.log` |
| Keamanan API foto | 14 PASS | `api-security-checks.json` |
| Browser foto, integritas dan responsive | 10 PASS | `browser-photo-checks.json` |
| Session race | PASS: stale401 tidak mengakhiri sesi baru | `session-regression.log` |
| Alur frontend foto baru | 46 transaksi sukses; JPEG individual dan batch 2 PNG sampai settlement | `browser-e2e/state.json` |
| Receipt lima endpoint | 230 perbandingan konsisten | `browser-e2e/five-node-receipts.json` |
| Verifier Python melalui observer | 3 proof PASS | `browser-e2e/verification-summary.json` |
| Preservasi penelitian | 597 berkas cocok; checksum protocol terverifikasi | `research-preservation.log` |

Lokasi bukti pada tabel selain baris pertama relatif terhadap `.runtime/presentation/photo`. Hitungan suite tidak dijumlahkan menjadi klaim jumlah eksperimen independen. Semua transaksi di atas merupakan fixture demonstrasi baru, terpisah dari eksperimen historis. Adapter wallet pengujian terisolasi pada host; private key tidak dimasukkan ke browser atau frontend produksi.

### Perubahan yang diverifikasi

- PNG/JPEG disimpan off-chain; SHA-256 dihitung dari byte asli, bukan string base64. Pengiriman teks lama tetap kompatibel.
- Maksimum 1 MiB; PNG non-interlaced 8-bit grayscale/RGB/RGBA, maksimum 4 megapiksel dan sisi 4096 piksel. JPEG diperiksa struktur marker dan dimensinya. Ini bukan pemindaian malware atau pembuktian kebenaran foto.
- Dokumen hanya diakses pemilik yang berwenang atau auditor; unduhan attachment dan nosniff. Publik/vendor lain tidak mendapat foto. Berkas berubah/hilang dan document binding salah ditolak.
- Pemilih approval mencocokkan payload lengkap, action, target, proposer, status dan expiry. Tiga signature institusi dan validasi kontrak tetap wajib.
- Migrasi 011 hanya memperluas allowlist media type database demo, berjalan otomatis sebelum backend readiness. Advisory lock dan transaksi per migrasi mencegah penerapan paralel/parsial; startup ulang melewati migrasi yang sudah tercatat.
- Status pemeriksaan tidak lagi tertinggal pada "Memproses" setelah selesai. Screenshot aktual diperbarui pada 1440,1280,768,390 piksel; tidak ada overflow horizontal pada pemeriksaan otomatis. Review visual desktop/laptop/mobile dilakukan pada foto dan proof.

### Kegagalan dan koreksi yang dipertahankan

1. Selector pengujian memilih field request pada formulir lain: selector diperbaiki; approval yang sudah terkonfirmasi direkonsiliasi.
2. Selector tombol distribusi ambigu setelah upload/preview ditambahkan: target tombol submit dibuat eksplisit.
3. Upload foto ditolak constraint PostgreSQL `23514` yang masih text-only: tambah migrasi demo 011, backup database lokal dalam direktori secrets yang dikecualikan, lalu lanjutkan fixture yang sama. Tidak ada transaksi bisnis terkonfirmasi dikirim ulang.
4. Startup RPC belum siap sempat menghasilkan ECONNREFUSED; retry startup yang sudah dibatasi memulihkan readiness. Ini tidak diklasifikasikan sebagai OOM.
5. Review screenshot menemukan banner "Memproses" tidak dibersihkan pada pemeriksaan lokal: diperbaiki, 10 pemeriksaan foto dan 69 regresi browser diulang setelah perubahan. Tidak ada pengulangan workflow blockchain.

Log percobaan awal dan recovery disimpan, bukan dihapus. Berkas sintetis yang sengaja dirusak/dipindahkan untuk negative test selalu dipulihkan melalui finally. Bukti screenshot sebelum capture akhir disimpan di `prior-captures`.

### Resource dan batas kesiapan

WSL tetap 3GB; Docker melaporkan memori efektif 3.049.136.128 byte. Batas validator 512 MiB dan heap 256 MiB tidak dinaikkan. Build dilakukan dengan menghentikan hanya proyek Compose ini, mempertahankan volumenya, lalu menjalankan `docker compose up -d`. Sampel Windows committed memory, commit limit, pagefile dan cgroup tersimpan dalam berkas resource dan cgroup. Counter OOM/OOM-kill yang diperiksa pada container saat validasi akhir nol; ini bukan klaim tidak pernah ada OOM pada seluruh riwayat proyek. Sampel paging bukan pengukuran benchmark.

Wallet presenter yang sebenarnya, kamera fisik dan gladi bersih manusia belum diverifikasi. Adaptasi akademik QBFT/EIP-712, lisensi/ownership dan izin publikasi tetap gate terpisah. Keberhasilan pengujian laboratorium tidak menyatakan production readiness.

### Menjalankan ulang pemeriksaan yang aman

`node scripts/presentation-document-tests.cjs`, `node scripts/presentation-photo-api-checks.cjs`, `node scripts/presentation-photo-ui-checks.cjs`, dan `node scripts/presentation-browser-checks.cjs`. Jalankan sequential dengan satu context browser, perhatikan batas login 20/menit. Untuk rekonsiliasi foto tanpa transaksi baru, set `SPPG_DOCUMENT_MODE=photo` lalu jalankan `node scripts/presentation-e2e-verify.cjs`. Jangan mengulang runner E2E pada fixture berstatus passed. Startup aplikasi tetap `docker compose up -d` dan akses `http://127.0.0.1:5283`.

## Kesiapan pemindai QR dan preflight presentasi

- `Camera.tsx`: stream kamera dilepas pada close, navigasi, kegagalan preview dan permintaan izin yang selesai setelah cancel; hasil deteksi yang datang terlambat diabaikan. Pembacaan di satu sesi diproses berurutan. QR non-token tidak mengganti input manual. Scan hanya mengisi review, tanpa consume token/signature/submit transaksi otomatis.
- 14 pemeriksaan kamera PASS dengan stream/detector sintetis dan satu context browser. Hasil ini tidak memverifikasi kamera fisik maupun akurasi decoding optik. Screenshot diperiksa pada empat ukuran layar, termasuk fallback mobile 390px.
- Preflight read-only PASS: 11 pemeriksaan terhadap layanan aktual, lima sesi/peran, dua proof distribusi yang sudah settled, validator/observer, arsip dan agregat publik. Nol transaksi blockchain baru.
- Regresi browser yang relevan setelah perubahan kamera: 69 PASS. Kontrak dan backend business validation tidak diubah; suite kontrak sebelumnya tidak diulang tanpa alasan.
- Percobaan awal browser dimulai sebelum frontend selesai startup dan gagal koneksi. Bukti dipertahankan dalam `camera-tests-first.log`; runner ditambah readiness gate sebelum membuka browser, kemudian lulus. Startup Docker yang tertunda tidak diklasifikasikan sebagai OOM.

Bukti baru ada di `.runtime/presentation/rehearsal`: `camera-checks.json`, `camera-tests-ready.log`, `preflight.json`, `browser-regression.log`, `camera-fallback-*.png`. Panduan perangkat dan wallet: [persiapan presentasi](PANDUAN_PENGGUNA_LENGKAP.md#persiapan-presentasi). Identitas wallet presenter dan pengujian hardware tetap pending.

## Integrasi MetaMask dan wallet gateway demo

Target wallet presenter kini MetaMask. Jalur lama signed-raw tetap tersedia bagi provider kompatibel lainnya; jika MetaMask gagal, aplikasi tidak beralih diam-diam ke metode lain atau meminta nonce baru. `eth_sendTransaction` memakai intent yang dipersiapkan/diperiksa backend, lalu signed raw transaction dari wallet diterima melalui gateway lokal terbatas. Jalur EIP-712 institusi/sekolah tetap memakai signature wallet masing-masing.

Source utama: `versions/demo/frontend/src/wallet.ts`, `Presentation.tsx`, `TransactionRetry.tsx`, `versions/demo/backend/src/wallet-bridge.ts`, migrasi demo `012_wallet_intents.sql`, dan entrypoint `scripts/docker-demo.cjs`. Tidak ada perubahan kontrak, validator membership, consensus, batas resource, dependency lockfile, schema evidence v2, atau protokol penelitian historis.

| Pemeriksaan aktual | Hasil | Bukti di `.runtime/presentation/metamask` |
| --- | --- | --- |
| Gateway security terhadap API/PostgreSQL/Besu aktual | 27 PASS; tidak mengirim transaksi blockchain pada skenario negatif | `gateway-security-final.log`, `gateway-security-checks.json` |
| Browser protokol MetaMask, proposal dan tiga approval | 6 transaksi sukses; 3 typed signatures terpisah; tidak memanggil eth_signTransaction | `browser-state.json`, `browser-recovery.log` |
| Guard akhir setelah hardening atomik | 2 transaksi sukses; 4 panggilan raw RPC konkuren menghasilkan 2 hash unik | `final-guard-state.json`, `final-guard-recovery.log` |
| Receipt lima endpoint, canonical prefix dan deployed bytecode | 8 transaksi, 40 perbandingan receipt konsisten, 5 kontrak cocok | `receipt-verification.json`, `five-node-receipts.json` |
| Backend smoke | 18 PASS; dua versi, termasuk kegagalan dependency terisolasi | `backend-smoke.log` |
| API regression | 31 PASS | `api-regression.log` |
| Browser regression dengan pacing login | 69 PASS | `browser-regression-paced.log` |
| Wallet panel empat viewport dan extension tidak tersedia | PASS pada 1440,1280,768,390px | `wallet-visual-results.json`, `wallet-visual-loaded.log` |
| Artefak penelitian | 597 checksum cocok dan protocol checksum terverifikasi | `research-preservation.log` |
| Credential transport dalam log backend | Tidak ditemukan credential gateway aktif pada log yang diperiksa | `receipt-verification.json` |

Hitungan antar-suite tidak dijumlahkan menjadi jumlah observasi penelitian. Enam transaksi frontend dilakukan sebelum penambahan guard atomik akhir; dua smoke transaksi dan seluruh pemeriksaan keamanan/regresi berikutnya memvalidasi build akhir. Semua receipt tetap direkonsiliasi pada build akhir. Pengujian protokol menggunakan adapter signer host: **bukan uji extension MetaMask yang terpasang manusia**. Dua workflow anchoring/payment yang sudah selesai pada fixture sebelumnya tidak diulang.

### Security boundary dan recovery

- Capability transport dibuat pada runtime dalam direktori secrets yang dikecualikan Git, hanya dikirim sebagai konfigurasi jaringan kepada akun tulis terautentikasi. Ia tidak memuat kunci JWT/validator/institusi dan tidak cukup untuk membuat transaksi bisnis.
- Intent mengikat owner/session family, sender, chain, target, calldata, value, nonce dan batas gas; penerimaan berlaku lima menit. Signature akun dan izin chain diperiksa lagi. Claim memeriksa status/expiry/sesi secara atomik; cancel tidak menerima signature yang sudah diklaim.
- Metode admin/debug/personal, eth_sendTransaction pada RPC server, eth_getLogs, akun tak terdaftar dan transaksi tak terkait ditolak. Ada batas ukuran body/batch dan rate; origin browser dibatasi pada loopback aplikasi dan extension, bukan wildcard internet.
- Raw transaction disimpan sebelum broadcast melalui layanan transaksi yang sudah ada. UI menyimpan hanya user ID, intent ID dan hash pada sessionStorage. Respons hilang dipulihkan dengan reload dan pemeriksaan intent tanpa signature baru.
- Renewal sesi mempertahankan timestamp keluarga sesi dengan presisi database; logout dan expiry menolak intent belum diklaim. In-flight transaction yang sudah diterima harus direkonsiliasi, bukan diasumsikan batal karena logout.
- Tidak ada private key institusi baru di backend. Relayer signature EIP-712 tetap memerlukan signature institusi yang sesuai; signer wallet tidak diganti oleh password atau credential transport.

### Percobaan gagal yang dipertahankan

1. Browser test pada skenario respons sengaja hilang membaca flag test terlalu cepat. Transaksi sudah berhasil: receipt dan hash direkonsiliasi dahulu, lalu runner diperbaiki agar menunggu kondisi yang disengaja. Tidak ada pengulangan transaksi tersebut.
2. Rebuild guard sempat gagal karena quoting SQL pada TypeScript. Ini adalah kesalahan sintaks/exit 2, bukan OOM. Quoting diperbaiki; compiler dan build akhir lulus. Bukti build gagal tetap disimpan.
3. Smoke cancellation awal memakai argumen ABI yang kurang. Backend menolak payload sebelum broadcast; createProposal yang sudah sukses dipertahankan. Reason bytes32 ditambahkan dan hanya cancellation yang dilanjutkan.
4. Regresi browser sesudah beberapa suite autentikasi mencapai limit login, didukung HTTP429 pada log. Limit produksi tidak diubah; pacing 6,5 detik antar-login ditambahkan dan suite diulang secara sequential. Log dan checkpoint parsial dipertahankan.
5. Capture wallet awal terjadi saat workspace masih loading. Screenshot awal dipertahankan; capture akhir menunggu role overview dimuat.

### Operasional dan batas klaim

Startup tetap `docker compose up -d`; migrasi demo 012 otomatis. Endpoint web tetap `http://127.0.0.1:5283`; tidak ada port RPC publik baru atau penghapusan volume. WSL tetap 3GB, validator cap 512MiB dan heap 256MiB. Sampel Windows memory/pagefile serta cgroup disimpan; OOM counters yang diperiksa pada container validasi akhir nol. Ini bukan klaim pengujian stabilitas produksi atau atribusi lengkap native memory.

Panduan perangkat: [panduan wallet](PANDUAN_PENGGUNA_LENGKAP.md#menghubungkan-metamask). Import akun aplikasi sintetis dan persetujuan popup dilakukan secara pribadi pada extension resmi. URL RPC mengandung credential transport dan tidak boleh dipublikasikan/discreen-share. Extension asli, kamera fisik, gladi penuh manusia dan persetujuan akademik tetap belum terverifikasi. Jangan menyebut hasil ini production-ready atau bagian dari benchmark historis.

## Pemindai QR lintas browser (3 Desember 2026)

Pemeriksaan browser yang tersedia menunjukkan `mediaDevices.getUserMedia` tersedia tetapi `BarcodeDetector` tidak tersedia. Itu adalah browser otomasi terpisah, bukan pembuktian konfigurasi seluruh browser pribadi pemilik. Pemilik juga mengonfirmasi MetaMask belum terpasang. Tidak ada runtime Windows `node_repl` yang tersedia untuk otomasi desktop pada sesi ini; inspeksi browser menggunakan koneksi Playwright terpisah, tanpa mengakses profil pribadi atau meminta izin kamera fisik.

Kekurangan teknis pemindai ditangani dengan `versions/demo/frontend/src/qr-reader.ts`: bila detector native tidak tersedia/tidak mendukung QR, decoder lokal jsqr@1.4.0 dimuat saat kamera diminta. Decoder menerima frame canvas pada perangkat; tidak mengirim piksel/video ke backend. Sisi frame maksimum 800 piksel, area maksimum 480.000 piksel; pemindaian tetap sequential dengan jeda dan release stream yang sudah diuji. Masukan token manual tetap tersedia bila kamera/izin tidak tersedia. Scan tidak memberi otorisasi konfirmasi.

| Suite / bukti baru | Hasil aktual |
| --- | --- |
| Decoder piksel QR dari encoder terpisah | 6 PASS: empat rotasi, konten non-receipt, frame kosong |
| Stream video canvas dengan decoder asli, bukan hasil detector mock | 12 PASS: empat rotasi, frame 1600x1200, batas 480.000 piksel, URL ditolak sebagai receipt, frame kosong, lazy loading, release stream, review responsive, nol business submission, lisensi terlayani |
| Regresi lifecycle kamera | 14 PASS; dua pemeriksaan detector tidak tersedia kini menguji fallback lokal, bukan memaksa manual |
| Regresi browser | 69 PASS setelah perubahan decoder; setelah koreksi teks bantuan saja, final Docker build kembali lulus 12 pemeriksaan video |
| Preflight layanan/bukti lama | 11 PASS, nol transaksi blockchain baru |
| Preservasi penelitian | 597 checksum cocok, protocol checksum terverifikasi |
| Grafik modul build | 0 modul paket Node ws dalam bundle browser; jsqr dimuat pada chunk terpisah sekitar 130,72 kB / gzip 47,46 kB pada build instrumentasi |

Raw evidence di `.runtime/presentation/qr-portability`: `pixel-checks.json`, `video-decoder-checks.json`, `video-decoder-summary.json`, `camera-regression.log`, `browser-regression.log`, `video-checks-final-build.log`, `preflight.log`, `research-preservation.log`, `bundle-dependency-review.json`, serta screenshot empat viewport. Semua QR test berisi data sintetis dan **bukan backend grant valid**; screenshot review tidak boleh disebut receipt sekolah yang sah. Test stream/pixel tidak membuktikan kamera fisik presenter telah diuji. Tidak ada pengulangan transaksi lama maupun benchmark historis.

### Dependency dan attribution

Hanya jsqr@1.4.0 ditambahkan pada dependency graph frontend demo; versi dan integrity seluruh package lama dipertahankan. Root lockfile, frontend historis dan dependency penelitian tidak dimodifikasi. Direktori install diperiksa sebagai direktori nyata, bukan junction workspace. Dependency dipin berikut integrity, dan install memakai ignore-scripts. Source resmi: https://github.com/cozmo/jsQR, gitHead paket 49a9633931fb8030ac2fc9cecc121d6e5a19f9a3. Lisensi yang diperiksa adalah **Apache-2.0**, bukan MIT. LICENSE asli dipertahankan di third-party dan aset browser; tidak ada NOTICE terpisah pada paket terpasang. Ini tidak memilih lisensi proyek.

Audit npm melaporkan **dua node dependency high** (ethers dan ws), merujuk pada **satu advisory** GHSA-37g9-w4hg-h9qr. Audit terhadap lockfile sebelum penambahan jsqr menunjukkan temuan yang sama. ws@8.21.0 berasal dari ethers@6.17.0; jsqr tidak memperkenalkan advisory tersebut. Advisory upstream menjelaskan DoS automatic pong pada koneksi Node WebSocket; patch upstream 8.23.0. Pada bundle browser yang diinspeksi, paket Node ws tidak disertakan; ethers memakai mapping browser. Backend demo dikonfigurasi untuk HTTP JSON-RPC, bukan WebSocket. Ini adalah batas paparan konfigurasi sekarang, bukan klaim paket bebas kerentanan. Sebelum mengaktifkan jalur Node WebSocket, dependency harus ditangani melalui patch terisolasi dan regresi tersendiri. Tidak dijalankan audit fix force atau downgrade ethers, dan dependency baseline historis tidak diubah. Raw audit sebelum/sesudah serta JSON normalisasi dipertahankan. Referensi: https://github.com/advisories/GHSA-37g9-w4hg-h9qr.

### Yang masih memerlukan presenter

MetaMask belum terpasang menurut konfirmasi pemilik; install extension resmi, import akun sintetis secara pribadi, dan gladi extension asli tetap pending. Kamera fisik dan persetujuan akademik juga tetap pending. Startup tetap `docker compose up -d` dan web port 5283; WSL tetap 3GB. Guide [persiapan presentasi](PANDUAN_PENGGUNA_LENGKAP.md#persiapan-presentasi) diperbarui agar tidak lagi menyatakan BarcodeDetector native sebagai syarat mutlak.

## Dashboard warm surface refinement

Permintaan pemilik: kartu ringkasan, tabel dan area kosong memiliki isi visual serta tidak berupa bidang putih polos. Implementasi menambahkan `MetricCards.tsx` untuk empat kartu metrik dengan ikon semantik, motif dekoratif dan latar clay/honey/sage/slate yang lembut. RoleOverview dan ringkasan publik memakai komponen yang sama; nilai tetap diambil dari perhitungan/API yang sudah ada.

Tabel memakai header krem, baris berselang dan hover yang konsisten. Panel, budget legend dan input memakai permukaan hangat. Antrean approval kosong memiliki emblem serta diagram netral BGN/Pemda/Inspektorat berlabel aturan registrasi/proposal. Diagram itu adalah ilustrasi kebijakan, bukan status persetujuan request tertentu. Tidak ada angka, persentase pertumbuhan, tren atau aktivitas fiktif yang ditambahkan.

Validasi aktual: 45 pemeriksaan role-home pada 11 akun PASS, termasuk nilai metrik versus API dan penolakan akses internal oleh publik. Capture tersedia pada 1920,1440,1280,768,390px di `.runtime/presentation/warm-dashboard/role-homes`. Setelah penggelapan dua label kecil, build akhir divalidasi pada BGN/SPPG/publik di empat viewport (12 capture). Nilai metrik tidak berubah saat viewport berganti; rasio kontras empat pasangan label kartu yang diperiksa 5,51 / 4,85 / 5,39 / 5,79. Ini bukan klaim audit aksesibilitas lengkap. Review visual memeriksa empty state BGN, tabel berisi SPPG dan angka publik pada desktop/mobile.

Bukti: `role-home-checks.log`, `final-visual.log`, `final/visual-review.json` dan screenshot dalam direktori warm-dashboard. Tidak ada transaksi bisnis baru atau perubahan validasi backend/kontrak pada iterasi desain ini. Source backend yang sudah berubah pada tahap sebelumnya tetap dipertahankan. Build dilakukan dengan stop hanya proyek Compose ini, mempertahankan volume, lalu up kembali; startup tetap `docker compose up -d` dan URL http://127.0.0.1:5283. MetaMask asli ditunda sesuai arahan pemilik.


## Dapur Nusantara: palet, ornamen dan panduan kontekstual (2026-12-03)

Tema demonstrasi memakai krem #F2E7D5, panel #FAF0DF, sidebar #E5D3B8, field #EDDFC9, terracotta #914D31 dan emas #B8893C. Permukaan putih murni diganti; panel, pembungkus tabel, field dan tombol memiliki sudut membulat. Header tabel, baris berselang dan hover tetap sederhana. Motif nampan/padi orisinal ditempatkan di judul dan tepi panel, bukan sebagai lambang resmi. Ilustrasi nampan pada empty state bersifat dekoratif dan tidak menyatakan aktivitas bisnis.

Pemandu memiliki petunjuk berbeda untuk setiap menu, termasuk kebijakan tiga institusi, penerimaan/QR, prasyarat pembayaran, audit, jaringan dan batas interpretasi riset. Gerakan singkat hanya saat pergantian halaman; tombol Hentikan gerak menyimpan preferensi non-sensitif di browser. prefers-reduced-motion dihormati. Launcher mobile diperkecil setelah inspeksi visual. Grafik Research Lab memakai warna tema; angka dan snapshot penelitian tidak diubah.

Hasil akhir: frontend typecheck PASS; production build dalam Docker PASS; 20 pemeriksaan browser PASS pada enam akun dan 15 kombinasi peran/menu. Pemeriksaan responsif dilakukan pada 1440,1280,768,390px; 14 screenshot akhir disimpan dan screenshot desktop/mobile ditinjau secara visual. Skrip memeriksa permukaan tanpa putih murni, radius minimal 10px pada panel/field/pembungkus tabel yang terlihat, tidak adanya overflow halaman, panduan kontekstual, reduced-motion, gerak normal, penghentian gerak dan persistensi preferensi setelah reload. Ini pemeriksaan UI terarah, bukan pengulangan seluruh suite keamanan atau audit aksesibilitas lengkap.

Bukti akhir: .runtime/presentation/dapur-nusantara/2026-12-03T11-57-59-283Z/browser-review.json dan screenshot di direktori yang sama. Percobaan sebelumnya di 2026-12-03T11-55-47-529Z dipertahankan: timeout pemeriksaan reload terjadi karena skrip mengasumsikan view publik anonim tersimpan setelah refresh. Koreksi hanya pada skrip: membuka kembali view publik sesudah reload. Autentikasi aplikasi tidak diubah. Hasil awal sebelum penyesuaian launcher juga dipertahankan di direktori induk.

Sumber pengujian: scripts/presentation-theme-checks.cjs. Tidak ada transaksi bisnis blockchain baru, perubahan backend/kontrak, benchmark, atau perubahan data/protokol historis. Build dilakukan dengan menghentikan hanya proyek Compose ini lalu menyalakan kembali; volume tetap dipertahankan. Startup tetap docker compose up -d dan http://127.0.0.1:5283. WSL tetap 3GB, cap validator/observer tetap 512MiB. Sampel sebelum build akhir: RAM fisik tersedia 3.55GiB; commit 18.87GiB dari 22.39GiB; pagefile 7168MiB. Catatan ini bukan pengukuran puncak resource.


## Table and action layout correction (2026-12-03)

Tombol Tinjau & kirim batch sekarang sebelumnya langsung mengikuti tabel evidence tanpa jarak. Sekarang tombol berada dalam section-actions tersendiri: jarak 20px di desktop (18px di mobile), rata kanan di desktop dan selebar area aksi pada layar <=500px. Kontrol per baris memakai gap 8px, tinggi minimal 36px, dan perataan vertikal tengah. Tombol setelah detail proof/proposal serta form berikutnya diberi jarak konsisten. Tidak ada perubahan eligibility, handler transaksi, status disabled, atau otorisasi.

Review lintas halaman memakai 11 akun, 21 kombinasi peran/menu, dan viewport 1440/1280/768/390px. Hasil: 26 pemeriksaan PASS dan 46 screenshot aktual; hasil ini merupakan suite UI terarah yang diperluas, bukan penjumlahan dengan jumlah pemeriksaan iterasi sebelumnya. Pemeriksaan tambahan mengukur jarak tabel ke aksi berikutnya (minimal 16px) pada seluruh viewport, memastikan tombol row-actions tetap di dalam sel, dan memeriksa overflow halaman. Screenshot evidence desktop/mobile ditinjau langsung. Pada mobile tabel tetap dapat digeser horizontal untuk melihat kolom tindakan; tombol batch terpisah tetap berada di luar area gulir.

Bukti: .runtime/presentation/dapur-nusantara/2026-12-03T12-10-10-593Z/browser-review.json. Log build dan baseline resource: .runtime/presentation/action-layout/. Semua hasil iterasi sebelumnya dipertahankan. Typecheck dan build Docker PASS; layanan dipulihkan dengan docker compose up -d. Tidak ada transaksi bisnis baru atau pengulangan benchmark.


## Checklist readiness regression

Preflight ulang: 11 PASS, nol transaksi blockchain baru. Regresi browser penuh: 69 PASS; bukti aktual di .runtime/presentation/regression-2026-12-03T16-17-15-472Z. Assertion pemandu kini memakai region Petunjuk halaman dan isi kontekstual, tanpa menghapus pemeriksaan peran, logout, route, wallet tidak tersedia, filter riset, atau batas static serving. Hasil terdahulu dipertahankan. Kesiapan extension MetaMask manusia, kamera fisik, gladi kelompok dan penerimaan akademik tetap belum diverifikasi.


## Panduan pengguna awam dan penjelasan audit (2026-12-03)

Pemandu dipisahkan ke Guide.tsx dengan konten per halaman dalam guide-content.ts. Tombol Panduan halaman memberi urutan langkah registrasi, proposal, persetujuan, pengadaan, distribusi, penerimaan, bukti, pembayaran, verifikasi, audit, jaringan dan riset. Panel penjelasan berada dalam alur dokumen melalui slot halaman, bukan overlay di atas formulir. Launcher mempunyai footprint tetap. Desktop menyisihkan ruang kanan; layar <=1100px memakai area pemandu bawah yang terpisah dari viewport konten bergulir. Penjelasan lengkap digulirkan ke area konten bila belum terlihat, tanpa mengubah fokus saat membuka otomatis.

Audit menampilkan label Indonesia sebagai informasi utama, misalnya IndividualAnchored menjadi Bukti dicatat satu per satu. Nama teknis asli tetap tersedia. Memilih jenis aktivitas atau menekan nama aktivitas membuka penjelasan kontekstual dengan karakter di sisi kanan panel (di atas teks pada layar kecil). Pencarian mendukung nama aktivitas Indonesia maupun referensi teknis. Jumlah hasil berasal dari daftar yang dimuat, bukan klaim total seluruh ledger. Filter institusi dinonaktifkan dan direset untuk jenis aktivitas yang bukan persetujuan; alasannya ditampilkan.

Karakter memakai gerakan tubuh ringan, garis percakapan dan titik animasi selama beberapa siklus, tanpa audio otomatis. Hentikan gerak dan prefers-reduced-motion tetap berlaku. Escape menutup penjelasan dari kontrol pemilih maupun panel dan mengembalikan fokus ke launcher. Teks menjelaskan bahwa satu approval belum berarti semua institusi setuju; otorisasi pembayaran belum settlement; bukti kriptografis tidak membuktikan pengiriman fisik.

Hasil akhir pada build Docker terbaru: 16 pemeriksaan UX pemandu PASS; 69 regresi browser PASS; 26 pemeriksaan tema/layout PASS pada 11 akun dan 21 kombinasi peran/menu. Ketiga suite dilaporkan terpisah, bukan sebagai jumlah eksperimen independen. Empat screenshot khusus audit tersedia pada 1440/1280/768/390px dan ditinjau pada desktop/mobile; suite tema menghasilkan 46 capture tambahan. Uji pemandu mengukur posisi launcher saat buka/tutup, area dock, tidak adanya overlap panel dengan field/tombol, keterlihatan seluruh penjelasan, perubahan topik, Escape, pencarian bahasa Indonesia, animasi normal, pause, reduced-motion dan larangan akses penerimaan bagi auditor. Typecheck dan production build Docker PASS.

Percobaan gagal dipertahankan dalam guide-ux dan direktori regression bertimestamp. Koreksi meliputi selector label select yang terlalu strict, menunggu pembaruan React, penanganan Escape global saat fokus masih di filter, serta pembandingan lebar responsif dengan containing block aktual setelah scrollbar-gutter dicadangkan. Screenshot diagnostik dan log build tetap tersedia. Kegagalan tersebut tidak diklasifikasikan sebagai OOM; inspeksi akhir menunjukkan OOMKilled=false pada empat validator dan observer.

Tidak ada transaksi bisnis baru, perubahan backend/kontrak, dataset/protokol penelitian, dependency, ataupun batas memori. Layanan dipulihkan memakai docker compose up -d dengan volume yang sama. MetaMask asli, kamera fisik, gladi presenter dan persetujuan akademik tetap merupakan gate manual. Verifikasi ini adalah uji teknis dan visual; belum menggantikan uji kegunaan bersama pengguna awam.

Bukti akhir: .runtime/presentation/guide-ux/2026-12-03T16-43-12-039Z/review.json; .runtime/presentation/regression-2026-12-03T16-44-32-458Z/browser-checks.json; .runtime/presentation/dapur-nusantara/2026-12-03T16-45-55-856Z/browser-review.json.


## Microsoft Edge MetaMask preparation

Pemilik meminta melanjutkan instalasi MetaMask dan memilih Microsoft Edge. Pemeriksaan transport aktual: 18 PASS, tujuh signer aplikasi berbeda, chain ID 20261201, gas price laboratorium nol, block height dapat dibaca, RPC administratif/submit tanpa intent/capability salah ditolak dan akun auditor/publik tidak mendapat konfigurasi wallet penulis. Tujuh private key aplikasi sintetis dicocokkan secara lokal dengan alamat backend tanpa mencetak kunci. Helper account diuji pada mode alamat-publik saja; guard copy tanpa --local-demo ditolak. Clipboard rahasia tidak disalin oleh agent. Bukti: .runtime/presentation/metamask-setup/2026-12-03T17-05-40-379Z/readiness.json.

Panduan Edge pemula di [pemasangan MetaMask di Edge](PANDUAN_PENGGUNA_LENGKAP.md#4-memasang-metamask-di-microsoft-edge); perintah lokal node scripts/metamask-account.cjs --role=sppg --copy-key --local-demo hanya dijalankan pemilik saat impor. Tidak ada kunci, seed phrase, token atau RPC capability di panduan/hasil. Tidak ada transaksi bisnis baru. Pemasangan extension, pembuatan wallet/password pribadi, impor melalui extension serta transaksi signature nyata tetap menunggu tindakan pemilik; hasil transport tidak ditafsirkan sebagai uji extension asli.


## Hasil gladi MetaMask bersama pemilik

Pemilik mengonfirmasi memakai extension MetaMask di Microsoft Edge. Alur proposal metamask-sppg-20261204-01 selesai: akun SPPG membuat proposal dan permintaan, BGN/Pemda/Inspektorat menandatangani approval masing-masing, lalu SPPG mengeksekusi proposal. Enam transaksi unik diverifikasi melalui 30 perbandingan receipt pada empat validator serta observer; status proposal 2 (Disetujui), required/voted mask 7, request state 1 (Consumed), dan proyeksi PostgreSQL cocok. SPPG mengirim tiga transaksi melalui wallet transport; tiga approval EIP-712 diteruskan backend sebagai relayer. Ini tidak berarti backend memegang kunci institusi.

Eksekusi terakhir: 0x25e6f388155b9cdf59a927c09577cb650e5db5f4c934df36ea6111d63141f5b3, blok 33249. Bukti tersanitasi: .runtime/presentation/metamask-setup/owner-metamask-proposal-flow-summary.json dan laporan/receipt setiap tahap. Tidak ada transaksi bisnis yang disubmit agent pada pendampingan ini. Laporan instalasi/popup berasal dari pemilik; receipt, event, signer approval, binding payload dan state diperiksa langsung melalui RPC.

Catatan pemulihan: akun yang dipilih di MetaMask juga perlu dihubungkan ke website. Memilih nama akun saja tidak menjamin akun itulah yang diberikan provider kepada website. Pemeriksaan awal Pemda dilakukan sebelum pemilik selesai menyetujui; setelah pemilik menyelesaikan, receipt terkonfirmasi dan tidak ada submit ulang. Query log inspeksi semula melewati limit RPC, lalu diperbaiki menjadi chunk maksimal 1000 blok tanpa mengubah konfigurasi jaringan. Bukti koreksi dipertahankan.

Cakupan lulus adalah proposal dan tiga approval. Alur pengadaan, distribusi, receipt sekolah, individual/batch dan pembayaran belum dijalankan ulang melalui extension asli dalam sesi pendampingan ini; hasil otomatis sebelumnya tetap bukti terpisah. Kamera fisik, gladi kelompok, serta penerimaan akademik tetap pending. Benchmark penelitian tidak diulang.


## Wallet onboarding, readable proposals and confirmation UX

WalletStatus kini berupa panel prasyarat yang selalu terlihat, dengan ikon, status koneksi, langkah jaringan/akun/siap, alamat yang diharapkan dan tombol utama. Pembacaan eth_accounts/chainId bersifat pasif; popup tetap membutuhkan tindakan pengguna. Listener accountsChanged/chainChanged memperbarui kecocokan. Pengaturan RPC ditempatkan di bagian lanjutan. Label status diperbaiki dan grid mobile mencegah badge mempersempit teks.

Dialog sukses di website dipicu hanya setelah status transaksi confirmed dan receipt status 1. Pending, revert, atau receipt yang belum tersedia tidak menghasilkan notifikasi. Dialog berisi nomor blok/referensi, tombol Selesai, dan akses ringkasan. Pengujian pertama menahan respons wallet sebelum broadcast dan memastikan tidak ada dialog sukses prematur; keenam transaksi berikutnya masing-masing menghasilkan dialog setelah receipt berhasil.

Proposal baru cukup berisi nama, rincian kegiatan dan anggaran. API draft menghasilkan ID acak serta digest canonical proposal content v1 dan menyimpan metadata off-chain pada migrasi demo 013. Frontend memverifikasi digest sebelum penandatanganan. Backend memverifikasi metadata dengan digest, scope, ID dan budget on-chain sebelum menampilkannya. Payload substitution, perubahan metadata, field tambahan, scope injection, budget nol dan role tidak berwenang ditolak. Request ulang concurrent untuk author/client key yang sama menghasilkan satu proposal ID. Tidak ada endpoint pengubahan metadata.

Pusat persetujuan menampilkan jenis pengajuan, nama/rincian/anggaran proposal yang terverifikasi, institusi wajib, progres, expiry dan status. Hash dan payload tetap tersedia dalam detail teknis. Eksekusi proposal memilih request yang cocok secara otomatis; tidak ada field hash manual pada alur baru. Proposal lama ditampilkan sebagai ringkasan berdasarkan anggaran/status yang tersedia dan diberi catatan bahwa deskripsi tidak tersedia; tidak ada metadata historis yang direkayasa.

Banner LABORATORIUM SINTETIS dan versi demonstrasi/baseline di area operasional dihapus. Penanda Demo akademik tetap ringkas pada identitas/footer; jumlah anggaran/pembayaran tetap diberi satuan simulasi. Label form dan upload diringkas. Batas interpretasi hasil penelitian dan pemisahan arsip/live tetap dipertahankan. Nama/deskripsi dirender sebagai teks React, bukan HTML.

Hasil: 17 unit integrity/notification PASS; 30 backend smoke regresi PASS; 18 pemeriksaan integrasi aktual PASS dengan enam transaksi baru di namespace terisolasi dan 30 perbandingan receipt pada lima node. Alur melalui browser: create proposal, request, approval BGN/Pemda/Inspektorat, execute. Pengujian transport memakai adapter MetaMask dengan signer sintetis hanya pada host, bukan extension pemilik. Deskripsi fixture sengaja diubah di database untuk negative test, GET proposal ditolak 503, lalu isi aslinya dipulihkan; checkpoint metadataRecoveryRequired=false. Proposal dan transaksi yang dibuat pemilik sebelumnya tidak diulang atau diubah.

Regresi browser 69 dan tema/layout 26 PASS pada build fungsional. Penyempurnaan terakhir hanya teks, font dan grid mobile; typecheck/build akhir PASS, lalu review baca-saja akhir 14 pemeriksaan dan 26 capture pada SPPG/BGN/Inspektorat di 1440/1280/768/390px PASS. Review termasuk dialog desktop/mobile memakai receipt terkonfirmasi yang sudah ada sebagai render smoke, bukan transaksi baru. Screenshot wallet mobile, kartu approval dan dialog ditinjau langsung. Ini verifikasi teknis/visual, bukan uji kegunaan dengan responden awam.

Sumber: proposal-content.ts, migrasi 013, Proposals.tsx, ApprovalCenter.tsx, Presentation.tsx, TransactionFeedback.tsx dan theme.css. Kontrak, konsensus, schema evidence v2, dependency dan dataset/protokol penelitian historis tidak berubah. WSL tetap 3GB; volume dipertahankan; startup docker compose up -d tetap berlaku. Tidak ada benchmark baru. Build logs dan resource baseline disimpan di .runtime/presentation/proposal-ux/. Pemeriksaan negatif yang disengaja dipisahkan dari kegagalan aplikasi; tidak ada kegagalan resource yang dikonfirmasi pada pekerjaan ini.

Bukti integrasi: .runtime/presentation/proposal-ux/2026-12-03T18-07-37-923Z/integration.json. Review akhir: .runtime/presentation/proposal-ux/final-review-2026-12-03T18-20-50-219Z/review.json. Regresi: .runtime/presentation/regression-2026-12-03T18-10-01-070Z; .runtime/presentation/dapur-nusantara/2026-12-03T18-11-24-740Z.

## Pemulihan startup Docker demo

Pemeriksaan 5 Desember 2026 menemukan `CHECKPOINT_BLOCK_MISMATCH`, bukan bukti kehabisan RAM. Database menyimpan hash checkpoint block 49375 yang berbeda dari hash canonical saat pemeriksaan. Lima node sepakat pada hash canonical. Penyebab perubahan hash block belum ditetapkan; jangan mengasumsikan semua restart akan mengalami kasus yang sama.

### Hasil pemulihan aktual

- Sebelum perubahan checkpoint: backup PostgreSQL dibuat di `.runtime/startup-recovery/` dan log kegagalan dipertahankan. Backup bersifat privat, jangan commit.
- 180 block yang berisi event historis diperiksa di lima node: cocok.
- 177 receipt bisnis diperiksa di lima node terhadap receipt tersimpan: cocok.
- Bytecode deployment diperiksa di lima node terhadap manifest: cocok.
- Checkpoint yang berbeda tidak berisi event kontrak aplikasi, dan event tersimpan terakhir berada pada block 48036.
- Hanya hash checkpoint sinkronisasi demo diperbarui; tidak ada transaksi bisnis yang dikirim ulang.
- Setelah rebuild: web `http://127.0.0.1:5283/` dan `/api/health/ready` merespons HTTP 200.

### Perbaikan startup

Backend sekarang menunggu health PostgreSQL, empat validator, dan gateway. Pemeriksaan chain dan bytecode tetap dijalankan. Error checkpoint, chain ID, atau bytecode menghentikan supervisor dengan pesan `BACKEND_RECOVERY_REQUIRED`, tanpa mencoba ulang kondisi integritas yang sama 24 kali. Gangguan koneksi sementara tetap memiliki retry terbatas. Timeout health tetap merupakan batas penantian, bukan bukti OOM.

Pemakaian harian:

```powershell
docker compose up -d
docker compose ps
```

Setelah memperbarui source/image:

```powershell
docker compose up -d --build
```

### Jika checkpoint kembali berbeda

Jangan menghapus checkpoint atau database secara manual. Pengelola dapat memakai helper khusus demo setelah memeriksa log:

```powershell
docker compose stop backend
node scripts/recover-demo-checkpoint.cjs
```

Tanpa argumen, helper hanya memverifikasi. Jika semua pemeriksaan lolos dan checkpoint kosong memenuhi syarat pemulihan, jalankan:

```powershell
node scripts/recover-demo-checkpoint.cjs --apply
docker compose up -d
```

Helper membutuhkan dependency Node dan hasil build backend demo lokal. Ia berhenti jika node tidak sepakat, event/receipt historis berubah, bytecode berbeda, checkpoint mengandung event aplikasi, atau backup gagal. Jika berhenti, pertahankan bukti dan lakukan pemeriksaan lanjutan; jangan memaksa perubahan hash. Ini alat pemulihan terbatas untuk demo, bukan penanganan reorg umum.

### Resource dan batas pengamatan

WSL efektif sekitar 2908 MiB, dengan limit konfigurasi 3 GB tetap dipertahankan. Pagefile Windows aktif: alokasi 7936 MB, penggunaan saat sampel 168 MB. Sampel RAM fisik tersedia sekitar 3,28 GiB setelah pemulihan. Sampel akhir Docker: backend 76 MiB, frontend 19,27 MiB, PostgreSQL 19,28 MiB, gateway 10,2 MiB; masing-masing node Besu sekitar 297–333 MiB working set. Working set Docker tidak sama dengan total cgroup memory. BGN memiliki `memory.current` 353071104 byte pada sampel terpisah, dengan counter oom/oom_kill nol. Sampel tidak membuktikan stabilitas jangka panjang.

Limit container, heap, WSL, consensus, dan jumlah node tidak dikurangi. Tidak ada klaim peningkatan performa atau penghematan RAM dari perbandingan sampel dengan process age berbeda. Hindari server npm ganda di luar Compose. Jangan menjalankan dua network sekaligus atau menghapus volume untuk mempercepat startup.

Validasi meliputi Compose config, syntax launcher/helper, build TypeScript/frontend di Docker, backend smoke suite, dan HTTP readiness aktual. Benchmark historis tidak dijalankan ulang.

## Verifikasi metadata proposal

### Metadata dan integritas

Migrasi demonstrasi `013_proposal_content.sql` menambahkan tabel immutable melalui API untuk teks proposal. Endpoint `POST /proposals/drafts` hanya menerima akun SPPG aktif dan membuat ID acak, metadata, serta digest; endpoint tidak mengirim transaksi atau menandatangani atas nama pengguna. Client key per author membuat permintaan ulang idempotent. Tidak ada endpoint pengubahan deskripsi yang sudah dibuat.

Canonical proposal content v1, terpisah dari evidence schema v2:

```text
JSON.stringify({schemaVersion:1, proposalId, sppg, title, description, budget})
digest = keccak256(UTF8(canonicalJSON))
```

Urutan field di atas tetap. Title dan description di-trim serta dinormalisasi NFC. Budget adalah string bilangan bulat positif tanpa pemisah ribuan dan dibatasi uint256. Frontend memeriksa kembali digest sebelum memanggil kontrak proposal yang sudah ada. Rincian disimpan off-chain; kontrak tetap hanya menerima digest dan field bisnis aslinya.

Saat membaca proposal, backend mencocokkan digest metadata, ID, lingkup SPPG dan budget dengan state kontrak. Deskripsi yang diubah tanpa commitment yang sesuai menghasilkan error integritas, bukan keterangan palsu. Field tambahan yang tidak terikat commitment juga ditolak. Request persetujuan tetap mengikat payload kontrak lengkap, termasuk versi dan expiry; tanda tangannya tidak digantikan oleh metadata.

### Verifikasi yang dapat dijalankan

```powershell
node node_modules/typescript/bin/tsc -p versions/demo/backend/tsconfig.json
node scripts/project.cjs frontend-typecheck:demo
node scripts/proposal-content-tests.cjs
node scripts/backend-smoke.cjs
```

Pengujian integrasi browser `scripts/proposal-ux-integration.cjs` memakai PostgreSQL/Besu nyata dan adapter protokol MetaMask dengan kunci sintetis hanya pada host. Pengujian tersebut telah menghasilkan satu fixture terisolasi dengan enam transaksi; jangan mengulang fixture sukses. Bukti tersimpan di `.runtime/presentation/proposal-ux/`. Script membutuhkan opt-in eksplisit dan menyediakan checkpoint. Hasil adapter bukan klaim pengujian ulang extension milik presenter.

Startup tetap `docker compose up -d`; setelah source berubah gunakan build yang sesuai. Entry point menerapkan migrasi demo dengan lock dan transaksi, mempertahankan volume. Kontrak, schema evidence, konfigurasi konsensus serta dataset eksperimen historis tidak diubah oleh pembaruan ini.
