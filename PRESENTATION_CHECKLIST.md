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
