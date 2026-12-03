# Checklist Prototipe Presentasi

## Selesai dan memiliki bukti pengujian

- Login, logout,11akun demo serta password lokal yang mudah diingat.
- Desain login, karakter masuk menghadap kiri lalu menyapa, reduced motion, dan logo dari pemilik.
- Startup melalui `docker compose up -d`, PostgreSQL,4validator dan1observer, serta frontend build statis.
- Registrasi, proposal3institusi, pengadaan, distribusi, receipt sekolah dan QR anti-replay.
- Individual anchoring dan Merkle batching memakai validasi bersama; pembayaran simulasi dan audit proof.
- Pengujian frontend transaksi baru46transaksi,3proof Python dan230perbandingan receipt5node pada fixture lanjutan.
- Research Lab membaca snapshot Phase10,3filter workload dan hasil aktual; eksperimen45run tidak diulang.
- Alur presentasi tertulis dalam `PRESENTATION_FLOW.md`; batas klaim dalam `PRESENTATION_VALIDATION.md`.

## Perubahan halaman utama saat ini

- Sidebar menyatukan logo lebih besar, identitas peran dan navigasi pada latar hangat yang sama.
- Setelah login, setiap peran membuka ringkasannya; publik tetap hanya membuka ringkasan agregat.
- SPPG: pengadaan/distribusi, kebutuhan konfirmasi, dan bukti.
- BGN/Pemda/Inspektorat/Kemendikdasmen: permintaan yang memang membutuhkan institusinya dan belum diberi suara.
- Sekolah: distribusi menunggu konfirmasi dan jumlah tercatat.
- Vendor: pengadaan dan distribusi dalam scope vendor, tanpa tombol operator.
- Auditor: bukti, settlement dan record yang perlu ditinjau; tetap read-only.
- Investigator: sengketa/penolakan yang membutuhkan pemeriksaan.
- Research: metrik snapshot penelitian, terpisah dari diagnostik jaringan live.
- Publik: anggaran agregat serta status distribusi, tanpa identitas atau dokumen internal.

Angka mengikuti API dan state aktual, bukan target presentasi. Kosong berarti belum ada record/tugas pada lingkup tersebut. Review visual dan browser checks terbaru disimpan di `.runtime/presentation/role-homes`.

## Penyelesaian lanjutan yang sudah diuji

- Foto sintetis PNG/JPEG maksimum 1 MiB: preview, digest byte asli, penyimpanan off-chain, pembatasan format/dimensi, unduhan terautentikasi dan attachment/nosniff.
- Verifikasi file binary melalui UI dan verifier Python tanpa mengubah schema evidence v2 atau kontrak.
- Fixture foto baru: 46 transaksi melalui frontend; individual JPEG dan batch dua PNG sampai pembayaran simulasi dan audit. Transaksi lama tidak dikirim ulang.
- Tombol pemilih approval pada registrasi, pengadaan dan pembayaran mencocokkan target, action, proposer, subject dan payload lengkap. Kontrak tetap memvalidasi eksekusi. Input teknis untuk audit dan konfigurasi lanjutan dipertahankan.
- Migrasi demo 011 berjalan otomatis pada startup backend Docker. `docker compose up -d` tetap menjadi perintah startup; volume dan database historis tidak diubah.
- Status proses pemeriksaan selesai diperbaiki agar tidak terus menampilkan "Memproses".

Bukti lanjutan berada di `.runtime/presentation/photo`. Pengujian ini adalah demonstrasi fungsional, bukan benchmark penelitian baru.

## Penyempurnaan visual dashboard

- Empat kartu metrik berwarna hangat, ikon sesuai metrik dan motif dekoratif tanpa tren palsu.
- Panel/table krem dengan baris berselang, state badge dan fokus keyboard yang jelas.
- Empty state approval dengan emblem dan diagram aturan tiga institusi; bukan approval request fiktif.
- 45 pemeriksaan untuk 11 akun lulus; final capture BGN/SPPG/publik pada 1440,1280,768,390px dan kontras label kartu diperiksa. Bukti di `.runtime/presentation/warm-dashboard`.
- MetaMask asli ditunda oleh pemilik; iterasi ini fokus frontend dan tidak membuat transaksi bisnis baru.

## Pemeriksaan manual sebelum presentasi

1. **Wallet presenter:** MetaMask sudah dipilih; jalur `eth_sendTransaction`, intent durable, gateway loopback terbatas dan EIP-712 sudah diimplementasikan. Pengujian protokol/frontend dan keamanan lulus; pemilik mengonfirmasi extension belum terpasang, sehingga instalasi serta verifikasi langsung masih diperlukan lewat `METAMASK_DEMO_GUIDE.md`. Login tidak menggantikan signature institusi.
2. **Kamera presenter:** lifecycle/izin/fallback pemindai diperkuat; 14 pemeriksaan lifecycle, 6 pemeriksaan piksel QR, dan 12 pemeriksaan video canvas dengan decoder asli lulus. Fallback lokal kini bekerja tanpa BarcodeDetector native. Kamera fisik dan izin perangkat presenter tetap perlu diperiksa langsung.
3. **Gladi bersih:** preflight aktual 11 pemeriksaan lulus tanpa transaksi blockchain baru; panduan tersedia di `PRESENTATION_REHEARSAL.md`. Masing-masing presenter tetap perlu mencoba akun, wallet dan perangkat kelas secara langsung.
4. **Persetujuan akademik:** adaptasi PBFT ke QBFT dan model approval EIP-712 tetap perlu penerimaan dosen.

## Tidak menjadi scope prototipe laboratorium

Identitas pemerintah asli, dana nyata, perangkatIoT fisik, HSM/keyvault, custodykunci institusi dan proteksi produksi penuh. Jangan mengklaim fitur tersebut tersedia atau menyebut prototipe production-ready. Publikasi dan ownership/license tetap merupakan gate terpisah dari keberhasilan teknis.

Validasi rolehome terbaru:45pemeriksaan untuk11akun dan69pemeriksaan regresi browser terpisah lulus. Snapshot/screenshot berada di `.runtime/presentation/role-homes`; tidak ada pengulangan benchmark atau transaksi bisnis pada tahap tampilan ini.


## Review checklist terbaru setelah pembaruan tema dan tombol

- Tema Dapur Nusantara, sudut membulat, ornamen ringan, petunjuk per halaman, preferensi gerak, dan footer aksi tabel sudah selesai. Review layout sebelumnya: 26 pemeriksaan, 11 akun, 21 kombinasi peran/menu, empat viewport dan 46 screenshot. Suite ini terpisah dari regresi berikut.
- Review kesiapan terbaru: 11 pemeriksaan preflight PASS, termasuk dua evidence yang sudah dibayar (individual dan batch), dokumen/proof, jaringan empat validator + observer, snapshot penelitian dan allowlist publik. Nol transaksi blockchain baru.
- Regresi browser penuh terbaru: 69 pemeriksaan PASS. Assertion pemandu diperbarui dari judul lama menjadi region aksesibel Petunjuk halaman serta pemeriksaan isi judul/petunjuk. Bukti regresi baru memakai direktori bertimestamp sehingga tidak menimpa bukti sebelumnya.
- Pada awal review, hanya frontend berjalan. Backend, database, gateway dan node teramati berhenti dengan exit 255 pada waktu berdekatan; OOMKilled false pada backend dan node yang diperiksa. Penyebab berhentinya tidak ditetapkan sebagai OOM. docker compose up -d memulihkan layanan tanpa menghapus volume atau mengirim ulang transaksi.

Sisa gate manual tetap: (1) pasang dan uji MetaMask asli dengan akun aplikasi sintetis masing-masing institusi, (2) uji kamera fisik bila akan dipakai; input token manual tetap tersedia, (3) gladi presenter dengan perpindahan akun/wallet, (4) penerimaan dosen atas adaptasi QBFT dan model approval. Tidak ada bukti yang membolehkan menandai keempat gate ini selesai otomatis. Instalasi MetaMask tetap ditunda sesuai arahan pemilik sebelumnya.

Membuka Docker Desktop saja tidak menggantikan perintah startup. Setelah Docker siap, jalankan docker compose up -d lalu periksa http://127.0.0.1:5283/api/health/ready. Jangan memulai demo penandatanganan baru sebelum wallet yang benar siap. Gunakan referensi bukti lama untuk penelusuran baca-saja dan jangan ulangi pembayaran yang sudah selesai.


## UX pemandu dan audit terbaru

- Launcher tetap pada tempatnya; area khusus kanan/bawah mencegah menutupi kontrol.
- Panduan halaman berisi langkah sederhana; penjelasan muncul dalam layout halaman.
- Audit memakai nama aktivitas Indonesia, nama teknis sekunder, penjelasan saat memilih/klik aktivitas, dan pencarian bahasa Indonesia.
- Karakter menjelaskan dengan animasi ringan; pause, reduced-motion, Escape dan fokus keyboard diuji.
- Build/typecheck PASS; suite UX 16 PASS, regresi browser 69 PASS dan tema/layout 26 PASS, dilaporkan terpisah. Tidak ada transaksi bisnis baru. Bukti dan koreksi terperinci di PRESENTATION_VALIDATION.md.
- Uji bersama pengguna awam tetap perlu dilakukan saat gladi; gate MetaMask/perangkat/akademik tidak ditandai selesai oleh perubahan UI.


## Pembaruan gate MetaMask pemilik

- Instalasi Edge, impor/penghubungan akun SPPG/BGN/Pemda/Inspektorat, pembuatan proposal, permintaan, tiga approval dan eksekusi proposal telah didampingi. Enam transaksi unik dan 30 perbandingan receipt lima node PASS; proyeksi database cocok.
- Gate MetaMask yang sebelumnya ditunda kini selesai untuk cakupan proposal tersebut. Gate pemeriksaan end-to-end pengadaan sampai pembayaran melalui extension asli, akun sekolah, kamera fisik, gladi kelompok dan penerimaan akademik tetap terpisah.
- Riwayat hasil otomatis/adapter sebelumnya tidak diubah menjadi klaim hasil extension. Lihat hasil terbaru pada METAMASK_DEMO_GUIDE.md dan PRESENTATION_VALIDATION.md.


## Wallet, proposal dan persetujuan yang mudah dibaca

- Panel wallet terlihat langsung, dengan indikator akun/jaringan dan langkah pengaturan; RPC berada di pengaturan lanjutan.
- Dialog website muncul setelah receipt terkonfirmasi, tidak hanya popup wallet.
- Proposal baru memakai nama, rincian dan anggaran; ID/digest dibuat otomatis dan content terikat ke commitment.
- Pusat persetujuan menampilkan isi proposal, anggaran dan progres institusi; hash berada di detail. Eksekusi memilih request tepat otomatis.
- Banner teknis operasional diringkas; penanda demo dan satuan simulasi tetap wajar. Proposal lama tidak diberi nama/deskripsi rekaan.
- Uji aktual enam transaksi, 30 perbandingan receipt dan negative tampering PASS. Lihat PROPOSAL_AND_APPROVAL_GUIDE.md dan PRESENTATION_VALIDATION.md.
