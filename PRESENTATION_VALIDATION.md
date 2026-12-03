# Presentation Prototype Validation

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
