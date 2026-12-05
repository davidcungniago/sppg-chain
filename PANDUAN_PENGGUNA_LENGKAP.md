# Panduan Lengkap Penggunaan SPPG-Chain

Panduan langkah demi langkah untuk operator SPPG, pemberi persetujuan institusi, sekolah, auditor, investigator, peneliti, dan pengunjung publik.

**Versi panduan:** 5 Desember 2026. Nama tombol mengikuti source versi demonstrasi saat panduan disusun. Panduan ini menjelaskan cara penggunaan; bukan laporan bahwa transaksi baru telah dijalankan.

SPPG-Chain merupakan prototipe akademik menggunakan data dan pembukuan simulasi. Tidak ada transfer uang pemerintah atau kebutuhan membeli cryptocurrency. Gunakan dokumen sintetis tanpa identitas siswa. Hasil penelitian historis dan versi demonstrasi adalah dua lingkungan yang berbeda; panduan ini memakai versi demonstrasi.

## Daftar isi

1. [Gambaran alur dan istilah](#1-gambaran-alur-dan-istilah)
2. [Menyalakan dan membuka aplikasi](#2-menyalakan-dan-membuka-aplikasi)
3. [Akun, password, dan pembagian peran](#3-akun-password-dan-pembagian-peran)
4. [Memasang MetaMask di Microsoft Edge](#4-memasang-metamask-di-microsoft-edge)
5. [Mengimpor akun aplikasi ke MetaMask](#5-mengimpor-akun-aplikasi-ke-metamask)
6. [Menghubungkan jaringan dan wallet](#6-menghubungkan-jaringan-dan-wallet)
7. [Navigasi, pemandu, dan status transaksi](#7-navigasi-pemandu-dan-status-transaksi)
8. [Registrasi SPPG, vendor, dan sekolah](#8-registrasi-sppg-vendor-dan-sekolah)
9. [Pusat persetujuan: langkah bersama](#9-pusat-persetujuan-langkah-bersama)
10. [Proposal proyek](#10-proposal-proyek)
11. [Scope akun dan anggaran: konfigurasi lanjutan](#11-scope-akun-dan-anggaran-konfigurasi-lanjutan)
12. [Pengadaan](#12-pengadaan)
13. [Distribusi](#13-distribusi)
14. [Penerimaan sekolah dan QR](#14-penerimaan-sekolah-dan-qr)
15. [Dokumen dan evidence](#15-dokumen-dan-evidence)
16. [Individual anchoring](#16-individual-anchoring)
17. [Merkle batching](#17-merkle-batching)
18. [Verifikasi bukti independen](#18-verifikasi-bukti-independen)
19. [Otorisasi dan penyelesaian pembayaran](#19-otorisasi-dan-penyelesaian-pembayaran)
20. [Sengketa dan koreksi](#20-sengketa-dan-koreksi)
21. [Audit trail dan observer](#21-audit-trail-dan-observer)
22. [Monitor jaringan](#22-monitor-jaringan)
23. [Research Lab](#23-research-lab)
24. [Transparansi publik](#24-transparansi-publik)
25. [Dua skenario latihan lengkap](#25-dua-skenario-latihan-lengkap)
26. [Penanganan masalah](#26-penanganan-masalah)
27. [Berhenti dan melanjutkan dengan aman](#27-berhenti-dan-melanjutkan-dengan-aman)
28. [Checklist presentasi dan referensi](#28-checklist-presentasi-dan-referensi)

## 1. Gambaran alur dan istilah

Urutan bisnis yang akan Anda gunakan:

```text
Lembaga aktif dan akun sesuai scope
  -> proposal + persetujuan institusi + aktivasi proposal
  -> anggaran tersedia
  -> pengadaan + persetujuan institusi + eksekusi pengadaan
  -> distribusi
  -> konfirmasi sekolah
  -> unggah dan tandatangani evidence
  -> individual anchoring ATAU Merkle batching
  -> persetujuan pembayaran + otorisasi + settlement
  -> verifikasi dan audit
```

Proposal yang sudah disetujui tidak otomatis membuat pengadaan atau mencairkan anggaran. Setiap tahapan memiliki syarat sendiri. Registrasi, proposal, dan konfigurasi awal yang sudah selesai tidak perlu diulang untuk setiap pengiriman.

| Istilah | Arti bagi pengguna |
|---|---|
| Pengadaan | Catatan kebutuhan dari vendor: jumlah, harga per unit, dan dokumen terkait. |
| Distribusi | Catatan pengiriman sebagian atau seluruh jumlah pengadaan ke sekolah. |
| Receipt sekolah | Pernyataan penerimaan atau penolakan yang ditandatangani sekolah tujuan. |
| Evidence | Catatan bukti yang mengikat distribusi, dokumen, penerimaan, dan otorisasi terkait. |
| Digest / hash | Sidik jari digital. Perubahan isi dapat menghasilkan sidik jari berbeda. Bukan nama lembaga. |
| Anchoring | Mencatat komitmen bukti tervalidasi ke blockchain. Unggah dokumen saja belum merupakan anchoring. |
| Individual | Satu evidence tervalidasi dicatat dalam satu transaksi anchoring. |
| Merkle batch | Beberapa evidence divalidasi lalu dicatat bersama melalui satu akar Merkle. |
| Request approval | Permintaan persetujuan untuk tindakan dan payload tertentu, dengan batas waktu. |
| Nonce | Nomor urut keamanan untuk mencegah penggunaan ulang tanda tangan. |
| Scope | Lembaga/resource yang boleh dikelola akun. Punya peran sama belum tentu punya scope sama. |
| Settlement | Penyelesaian pembukuan simulasi setelah pembayaran diotorisasi. Bukan transfer bank. |

**Tiga persetujuan bisnis tidak sama dengan konsensus blockchain.** BGN, Pemda, dan Inspektorat wajib memberi persetujuan registrasi/proposal. Kemendikdasmen tidak dapat menggantikan salah satunya. Empat validator QBFT menjalankan konsensus jaringan; observer BPK/BPKP hanya membaca dan tidak ikut voting.

## 2. Menyalakan dan membuka aplikasi

### 2.1 Pemakaian harian pada instalasi yang sudah tersedia

1. Nyalakan Docker Desktop dan tunggu engine siap.
2. Buka PowerShell/terminal di **root repository publikasi** yang berisi `compose.yaml` dan `package.json`.
3. Jalankan:

   ```powershell
   docker compose up -d
   docker compose ps
   ```

4. Tunggu backend siap. Frontend bergantung pada health backend; munculnya container belum berarti seluruh layanan siap.
5. Buka **http://127.0.0.1:5283** di Edge.
6. Jika belum siap, periksa:

   ```powershell
   docker compose logs --tail 80 backend
   ```

7. Buka **http://127.0.0.1:5283/api/health/ready**. Status HTTP 200 menunjukkan readiness berhasil saat diperiksa. UI juga menampilkan **Layanan terhubung**.

Backend berada pada port **3215**. Frontend mengaksesnya melalui proxy `/api`; gunakan port **5283** untuk pengguna. Jangan menyalakan `npm run frontend:demo` atau `npm run backend:demo` bersamaan dengan layanan Compose yang memakai port sama.

Sesudah perubahan source/image, pengelola dapat menjalankan `docker compose up -d --build`. Pemakaian normal cukup `docker compose up -d`. Jangan menginisialisasi ulang network atau deployment hanya karena laptop sempat dimatikan.

### 2.2 Jika ini benar-benar instalasi baru

Pembuatan network, secrets lokal, migrasi, deployment, dan seed merupakan pekerjaan pengelola **sekali pada instalasi baru**, bukan tugas setiap pengguna. Ikuti [README](README.md), [REPRODUCIBILITY](REPRODUCIBILITY.md), dan [DEMO_GUIDE](DEMO_GUIDE.md). Jika `.runtime/demo/compose.json` belum ada, selesaikan prosedur instalasi tersebut dahulu. Jangan membuat runtime baru di atas deployment yang sudah memiliki transaksi.

Pertahankan WSL2 3 GB. Jika laptop melambat, periksa penggunaan resource; jangan menaikkan limit atau menghentikan container proyek lain secara sembarang.

## 3. Akun, password, dan pembagian peran

Berikut akun presentasi lokal **jika pengelola telah menerapkan password presentasi dan belum menggantinya**. Ini bukan kredensial produksi atau password MetaMask.

| Username | Password presentasi lokal | Pekerjaan utama | Wallet untuk alur panduan |
|---|---|---|---|
| `lab.sppg` | `sppg` | Operator: registrasi, proposal, pengadaan, distribusi, evidence, pembayaran | SPPG |
| `lab.bgn` | `bgn` | Meninjau dan menyetujui/menolak pengajuan BGN | BGN |
| `lab.pemda` | `pemda` | Meninjau dan menyetujui/menolak pengajuan Pemda | Pemda |
| `lab.inspektorat` | `inspektorat` | Meninjau dan menyetujui/menolak pengajuan Inspektorat | Inspektorat |
| `lab.kemendikdasmen` | `kemendikdasmen` | Akses institusional sesuai kebijakan; bukan pengganti approver wajib | Hanya jika diminta kebijakan |
| `lab.vendor` | `vendor` | Membaca pengadaan/distribusi dalam lingkup yang diizinkan | Tidak perlu untuk alur baca |
| `lab.school` | `school` | Meninjau pengiriman dan menandatangani penerimaan sekolah | School |
| `lab.auditor` | `auditor` | Membaca audit, memverifikasi bukti, memantau jaringan | Tidak perlu; baca-saja |
| `lab.investigator` | `investigator` | Pemeriksaan dan pengajuan sengketa yang diizinkan | Investigator untuk mutasi |
| `lab.research` | `research` | Research Lab, verifikasi, audit, dan monitor jaringan | Tidak perlu untuk membaca |
| `lab.public` | `public` | Agregat publik yang diizinkan | Tidak perlu |

1. Isi **Nama pengguna** dan **Kata sandi** di halaman login.
2. Klik **Masuk ke ruang kerja**.
3. Periksa peran/institusi di bagian atas dan menu sidebar.
4. Menu berbeda menurut izin. Menu yang tidak muncul bukan berarti perlu memaksa URL/API.
5. Untuk berganti peran, klik ikon **Keluar**, lalu login akun berikutnya.

Pengunjung dapat membuka **Buka transparansi publik** tanpa login. Auditor tidak boleh melakukan mutasi; investigator adalah peran terpisah.

Jika password di tabel tidak berlaku, tanyakan pengelola. Pengelola dapat menjalankan `npm run demo:passwords` secara sadar pada runtime demo untuk menerapkan password pendek. Perintah itu mencabut sesi lama; **jangan menjalankannya setiap kali membuka aplikasi**. Jangan membuka file secrets saat presentasi.

## 4. Memasang MetaMask di Microsoft Edge

Langkah ini hanya sekali per profil browser. Jika sudah terpasang dan wallet sudah dibuat, lanjutkan ke bagian 5 atau 6.

1. Buka [situs resmi MetaMask](https://metamask.com/) melalui Edge.
2. Pilih **Get MetaMask** dan pilihan extension browser yang ditawarkan untuk Edge.
3. Pada toko extension resmi, pilih **Get/Dapatkan** lalu **Add extension/Tambahkan ekstensi**.
4. Buka menu Extensions/Ekstensi di toolbar Edge dan sematkan MetaMask agar mudah ditemukan.
5. Buka extension dan ikuti pilihan pembuatan wallet baru jika belum memiliki wallet khusus demonstrasi.
6. Buat password pembuka MetaMask sendiri. Password ini berbeda dari password aplikasi `sppg`, `bgn`, dan seterusnya.
7. Jika alur pembuatan menggunakan Secret Recovery Phrase, simpan sendiri secara aman dan offline. Jangan masukkan phrase pada SPPG-Chain, terminal, chat, atau screenshot.
8. Gunakan profil/wallet khusus demonstrasi, terpisah dari wallet yang menyimpan aset pribadi.

Nama menu dapat berbeda menurut versi/bahasa. Rujukan pemasangan: [panduan resmi MetaMask untuk browser](https://support.metamask.com/start/getting-started-with-metamask/). Tidak perlu membeli ETH, menghubungkan bank, atau mengisi saldo cryptocurrency untuk SPPG-Chain lokal.

## 5. Mengimpor akun aplikasi ke MetaMask

Wallet baru biasanya membuat akun awal seperti Account 1. Akun itu **belum tentu terdaftar sebagai operator atau institusi SPPG-Chain**. Gunakan akun aplikasi sintetis milik runtime lokal yang sesuai.

### 5.1 Impor operator SPPG

1. Pastikan Compose dan web sudah siap.
2. Buka terminal di root repository. Node.js dan dependency root harus tersedia untuk helper lokal ini.
3. Periksa alamat publik yang benar:

   ```powershell
   node scripts/metamask-account.cjs --role=sppg
   ```

4. Untuk menyalin private key akun aplikasi demo ke clipboard Windows, jalankan secara privat:

   ```powershell
   node scripts/metamask-account.cjs --role=sppg --copy-key --local-demo
   ```

5. Di **extension MetaMask**, buka pemilih akun/wallet. Pilih menu tambah/impor akun dan metode **Private key**. Nama menu mengikuti versi MetaMask; lihat [panduan impor resmi](https://support.metamask.com/start/use-an-existing-wallet/).
6. Tempel hanya pada formulir impor private key milik extension. **Jangan tempel pada formulir website SPPG-Chain.**
7. Selesaikan impor, beri label **SPPG Demo - SPPG**, lalu cocokkan alamat publik dengan hasil helper.
8. Bersihkan clipboard:

   ```powershell
   Set-Clipboard -Value ''
   ```

9. Jika riwayat/sinkronisasi clipboard aktif, bersihkan juga melalui **Win+V** dan pengaturan clipboard. Perintah di atas hanya membersihkan clipboard biasa.

Helper membaca kunci akun aplikasi sintetis lokal, bukan kunci validator, dan tidak mencetak kunci. Jangan menjalankannya saat layar dibagikan. Jika helper gagal, selesaikan readiness/password/runtime terlebih dahulu; jangan menampilkan isi `.runtime/demo/secrets` untuk mencari kunci di depan penonton.

### 5.2 Impor akun yang diperlukan berikutnya

Ulangi prosedur satu per satu dengan peran berikut; jangan hanya mengganti nama akun SPPG menjadi BGN.

| Peran | Perintah penyalinan lokal | Label MetaMask yang disarankan |
|---|---|---|
| BGN | `node scripts/metamask-account.cjs --role=bgn --copy-key --local-demo` | SPPG Demo - BGN |
| Pemda | `node scripts/metamask-account.cjs --role=pemda --copy-key --local-demo` | SPPG Demo - PEMDA |
| Inspektorat | `node scripts/metamask-account.cjs --role=inspektorat --copy-key --local-demo` | SPPG Demo - INSPEKTORAT |
| Sekolah | `node scripts/metamask-account.cjs --role=school --copy-key --local-demo` | SPPG Demo - SCHOOL |
| Investigator | `node scripts/metamask-account.cjs --role=investigator --copy-key --local-demo` | SPPG Demo - INVESTIGATOR |
| Kemendikdasmen | `node scripts/metamask-account.cjs --role=kemendikdasmen --copy-key --local-demo` | SPPG Demo - KEMENDIKDASMEN |

Impor investigator/Kemendikdasmen hanya jika akan melakukan tindakan yang diizinkan. Auditor, research, public, dan vendor tidak memperoleh fungsi salin kunci dari helper ini. Akun yang sudah diimpor tidak perlu diimpor setiap login.

## 6. Menghubungkan jaringan dan wallet

### 6.1 Koneksi pertama

1. Buka **http://127.0.0.1:5283** pada profil Edge yang memiliki MetaMask.
2. Login sebagai `lab.sppg`.
3. Temukan panel **Wallet transaksi**, dengan informasi koneksi dan alamat akun yang diharapkan.
4. Klik **Siapkan jaringan MetaMask**.
5. Tinjau permintaan extension. Untuk runtime demo ini, konfigurasi yang diharapkan:

   | Parameter | Nilai |
   |---|---|
   | Nama jaringan | SPPG Chain Demo |
   | Chain ID | 20261201 |
   | Simbol | LAB |
   | RPC | Diatur melalui aplikasi lokal, bukan URL publik acak |

6. Setujui penambahan/perpindahan jaringan di extension.
7. Pilih **SPPG Demo - SPPG** di MetaMask.
8. Klik **Hubungkan dan periksa wallet**. Saat sudah tersambung, tombol dapat menampilkan **Periksa koneksi wallet**.
9. Beri izin koneksi untuk akun SPPG yang benar, bukan hanya Account 1.
10. Pastikan panel menunjukkan kecocokan wallet, jaringan benar, dan alamat sesuai akun aplikasi sebelum mengirim tindakan bisnis.

Jika jaringan lama menyimpan RPC yang tidak berlaku, buka **Pengaturan lanjutan** dan gunakan **Salin RPC untuk MetaMask** untuk memperbarui RPC jaringan yang sama. URL ini mengandung credential transport lokal: jangan bagikan, masukkan ke Git, atau tampilkan dalam screenshot. Jangan mengubah chain ID agar wallet yang salah terlihat cocok.

### 6.2 Setiap kali berganti institusi

1. Keluar dari aplikasi.
2. Login sebagai akun yang akan bertindak, misalnya `lab.bgn`.
3. Pilih **SPPG Demo - BGN** di MetaMask.
4. Hubungkan akun BGN ke situs melalui izin akun MetaMask dan tombol koneksi aplikasi.
5. Pastikan indikator **Cocok** sebelum menyetujui.
6. Ulangi langkah yang sama untuk Pemda, Inspektorat, sekolah, lalu kembali SPPG.

**Memilih akun di extension belum selalu memberi izin akun itu ke situs.** Jika alamat berbeda, periksa daftar akun yang terhubung ke situs di MetaMask. Jangan mengubah role/scope backend untuk menutupi kesalahan koneksi.

Persetujuan membutuhkan tanda tangan institusi masing-masing. Password login SPPG tidak dapat menggantikan signature BGN, Pemda, atau Inspektorat. Mengimpor beberapa akun pada satu browser hanya fasilitas demonstrasi satu laptop, bukan pengelolaan kunci institusi produksi.

## 7. Navigasi, pemandu, dan status transaksi

### 7.1 Memahami halaman utama

1. Gunakan **Ringkasan** untuk melihat tindakan dan data sesuai peran.
2. Gunakan sidebar untuk berpindah halaman. Pada layar kecil, buka tombol navigasi terlebih dahulu.
3. Tekan **Muat ulang** untuk meminta data terbaru jika perubahan belum muncul.
4. Pilih **Panduan halaman** atau karakter pemandu untuk penjelasan kontekstual. Pemandu bukan tombol yang menjalankan transaksi.
5. Tutup penjelasan jika sudah selesai. Pengaturan gerak pada pemandu dapat dipakai untuk mengurangi animasi.
6. Gunakan ikon salin di samping ID untuk menyalin **nilai lengkap**, bukan teks pendek seperti `0x123...abc`.

### 7.2 Arti urutan konfirmasi

| Tahap | Yang perlu dilakukan |
|---|---|
| Formulir siap | Periksa isian, peran, wallet, dan jaringan. |
| Popup MetaMask | Baca permintaan signature/transaksi, lalu setujui jika benar. |
| Signature dibuat / transaksi dikirim | Tunggu. Ini belum berarti transaksi bisnis sukses. |
| Pending | Jangan klik berulang atau membuat request pengganti tanpa pemeriksaan. |
| Receipt sukses | Website menampilkan **Transaksi berhasil dikonfirmasi**, hash/block, dan data terkait berubah. |
| Rejected / reverted | Baca error; jangan menganggap popup yang ditutup sebagai keberhasilan. |

Dialog sukses dapat ditutup dengan **Selesai** atau **Ke ringkasan**. Menyimpan dokumen/metadata atau antrean di database tidak selalu menampilkan dialog transaksi blockchain; baca status tindakan tersebut.

Jika tersedia **Periksa / kirim ulang transaksi yang sama**, pakai untuk memeriksa intent yang tertunda. Rekonsiliasi hash dan state dahulu; jangan membuat ID/nonce baru hanya karena tampilan belum berubah.

## 8. Registrasi SPPG, vendor, dan sekolah

### 8.1 Tentukan apakah perlu registrasi baru

1. Login SPPG dan buka **Registrasi**.
2. Periksa **Entitas terdaftar**: ID, jenis, dan status aktif.
3. Jika entitas latihan sudah aktif, gunakan entitas itu. Jangan mendaftarkan ulang ID yang sama.
4. Untuk entitas baru, tentukan ID unik, misalnya `vendor-latihan-20261205-01`.

### 8.2 Mengajukan dan mengaktifkan entitas

1. Isi **Identitas lembaga** dengan ID yang disepakati. Aplikasi mengubah label menjadi identitas digital; Anda tidak perlu menghitung hash sendiri.
2. Pilih **Jenis registrasi**: SPPG, Vendor, atau Sekolah.
3. Klik **Ajukan persetujuan registrasi**, konfirmasi MetaMask, dan tunggu receipt sukses.
4. Catat ID request dan isian asli; ID hash tetap dapat dilihat untuk audit.
5. Jalankan tiga persetujuan menurut [bagian 9](#9-pusat-persetujuan-langkah-bersama).
6. Kembali sebagai SPPG dan hubungkan wallet SPPG.
7. Pada **Eksekusi setelah disetujui**, isi **Identitas entitas** dan **Jenis** yang sama persis.
8. Klik **Pilih persetujuan yang cocok** atau isi **ID request yang disetujui** dengan referensi lengkap yang benar.
9. Klik **Eksekusi registrasi** dan konfirmasi MetaMask.
10. Pastikan entitas muncul dengan status **Aktif**.

Registrasi entitas tidak otomatis membuat login baru, mengimpor wallet, memindahkan scope akun, atau mengalokasikan anggaran. Untuk presentasi pertama, gunakan akun dan entitas fixture yang sudah cocok. Pembuatan binding/scope baru adalah konfigurasi pengelola pada bagian 11.

## 9. Pusat persetujuan: langkah bersama

Gunakan langkah ini setiap kali operator mengajukan registrasi, proposal, pengadaan, anggaran, koreksi, atau pembayaran. Daftar institusi yang diperlukan ditampilkan pada request. Registrasi/proposal wajib BGN, Pemda, dan Inspektorat; kebijakan tindakan lain mengikuti konfigurasi yang berlaku.

### 9.1 BGN

1. Keluar dari sesi operator, login `lab.bgn`, dan hubungkan wallet BGN.
2. Buka **Pusat persetujuan**.
3. Pada **Tampilkan**, pilih **Menunggu tindakan saya**.
4. Cari request yang tepat melalui **Cari pengajuan**. Gunakan nama proposal, jenis tindakan, atau ID request.
5. Periksa jenis pengajuan, status, institusi wajib, dan masa berlaku.
6. Buka **Lihat rincian lengkap dan referensi**. Untuk pengadaan, bandingkan subject, vendor, jumlah, harga, dan payload dengan catatan operator. Jangan menyetujui request lain yang kebetulan mirip.
7. Klik **Setujui**, tinjau data signature di MetaMask, lalu tanda tangani.
8. Tunggu konfirmasi aplikasi. Pastikan BGN tercatat sudah menyetujui.

### 9.2 Pemda dan Inspektorat

1. Ulangi langkah yang sama dengan `lab.pemda` dan wallet Pemda.
2. Kemudian ulangi dengan `lab.inspektorat` dan wallet Inspektorat.
3. Pastikan ketiga institusi tercatat pada **request yang sama**.
4. Kembali ke SPPG untuk **mengeksekusi tindakan bisnis**. Tiga signature lengkap belum otomatis membuat pengadaan/aktivasi/otorisasi selesai.

### 9.3 Penolakan, riwayat, dan kedaluwarsa

- Klik **Tolak** hanya jika memang ingin menolak request; tindakan ini juga memerlukan otorisasi wallet.
- Gunakan **Semua permintaan dalam lingkup** untuk mencari request yang hilang dari antrean karena sudah ditandatangani, selesai, atau kedaluwarsa.
- Dua akun dari institusi sama tidak dihitung sebagai dua institusi. Kemendikdasmen tidak dapat menggantikan approver wajib.
- Request kedaluwarsa atau ditolak tidak dapat dipaksakan untuk eksekusi. Operator harus memeriksa state bisnis dan mengajukan request baru bila tindakan belum dijalankan.
- Rincian proposal baru menampilkan nama/deskripsi yang diikat digest. Pengajuan lama atau jenis tindakan lain belum selalu memiliki penjelasan lengkap dalam bahasa umum; gunakan detail teknis dan catatan operator, bukan menebak isi hash.

## 10. Proposal proyek

### 10.1 Membuat proposal sebagai SPPG

1. Login dan hubungkan wallet SPPG.
2. Buka **Proposal proyek**.
3. Isi contoh berikut dengan nama unik untuk latihan baru:

   | Field | Contoh |
   |---|---|
   | Nama proposal | Distribusi makan siang latihan 05 Desember |
   | Tujuan dan rincian kegiatan | Menyiapkan 10 porsi makanan sintetis untuk latihan penerimaan dan audit sekolah. |
   | Anggaran yang diajukan | `20` |

4. Gunakan bilangan bulat positif untuk anggaran. Ini unit simulasi, bukan Rupiah atau token wallet.
5. Klik **Buat proposal proyek**, tinjau MetaMask, dan konfirmasi.
6. Tunggu dialog sukses dan kartu proposal muncul. Nomor proposal dan digest dibuat otomatis; tidak perlu menjalankan script atau mengisi hash.
7. Klik **Ajukan tiga persetujuan institusional** pada kartu yang benar.
8. Tunggu request berhasil, lalu jalankan persetujuan BGN, Pemda, dan Inspektorat pada bagian 9.
9. Kembali SPPG, buka proposal yang sama, lalu klik **Aktifkan proposal yang disetujui**.
10. Konfirmasi MetaMask dan pastikan status proposal menjadi **Disetujui**.

Detail ID, digest, revision, dan scope tersedia di **Detail teknis dan referensi**. Proposal lama yang belum memiliki deskripsi tersimpan tidak dapat diubah hash-nya menjadi deskripsi asli secara otomatis.

**Hasil akhir tahap ini:** rencana proyek disetujui. Belum ada pengadaan, pengiriman, atau pembayaran otomatis.

## 11. Scope akun dan anggaran: konfigurasi lanjutan

Bagian ini untuk pengelola yang memahami binding akun. Jangan mengubah akun fixture yang sedang dipakai hanya untuk mencoba tombol.

1. Login SPPG dan buka **Registrasi**.
2. Buka **Konfigurasi scope dan anggaran simulasi ... memerlukan persetujuan institusi**.
3. Jika akun operator/sekolah perlu memakai entitas baru, gunakan **Scope akun aplikasi**:
   - **Alamat akun aplikasi**: alamat wallet aplikasi yang benar, bukan alamat validator.
   - **Scope resource baru**: identitas resource aktif yang akan diikat.
   - **Role**: operator SPPG atau sekolah sesuai kebutuhan.
   - Kosongkan **ID approval konfigurasi** untuk mengajukan terlebih dahulu.
4. Klik **Ajukan / eksekusi scope**, kumpulkan persetujuan yang diminta, lalu eksekusi dengan ID approval yang tepat dan payload sama.
5. Periksa ulang sesi/scope/wallet sesudah perubahan. Jangan memberikan role sekolah ke akun operator tanpa rancangan yang jelas.

Untuk anggaran:

1. Periksa anggaran pada halaman pengadaan terlebih dahulu.
2. Pada **Alokasi anggaran simulasi**, isi **Identitas SPPG untuk anggaran** dan **Jumlah unit simulasi** sesuai keputusan pengelola.
3. Kosongkan **ID approval anggaran** untuk mengajukan, lalu klik **Ajukan / alokasikan anggaran**.
4. Kumpulkan persetujuan sesuai request.
5. Isi ulang payload yang sama dengan ID approval yang disetujui, lalu eksekusi.
6. Verifikasi state anggaran sebelum membuat pengadaan. Jangan menganggap alokasi tambahan/total secara sembarang; efek akhir mengikuti kontrak dan state aktual.

Pembuatan user/password baru dan kebijakan governance yang tidak tersedia sebagai formulir ramah pengguna bukan fitur signup publik. Pengelola harus mengikuti prosedur administrasi yang sudah ada, bukan berbagi satu kunci institusi.

## 12. Pengadaan

### 12.1 Prasyarat dan nama vendor

1. Login SPPG dan pastikan wallet cocok.
2. Buka **Pengadaan**.
3. Periksa nilai **Anggaran / reservasi / terpakai**. Reservasi adalah anggaran yang sudah terikat kebutuhan; jangan membaca seluruh alokasi sebagai dana bebas.
4. Pastikan vendor aktif tersedia.
5. Di daftar pengadaan, pilih **Beri nama** atau **Ubah nama** jika vendor masih berupa ID.
6. Isi **Nama vendor**, misalnya `Vendor Pangan Latihan`, lalu **Simpan nama**.
7. Nama tersimpan di PostgreSQL, bukan hanya browser. Refresh atau login ulang tidak mengharuskan penamaan ulang selama database/volume yang sama dipertahankan.

Nama tersebut adalah label tampilan off-chain. ID vendor tetap ditampilkan untuk audit dan tidak berubah. Menamai vendor tidak mendaftarkan atau menyetujui vendor baru. Jika muncul konflik perubahan nama, muat ulang sebelum mengedit lagi.

### 12.2 Mengajukan pengadaan

Catat isian di bawah agar dapat dimasukkan **sama persis** sesudah pergantian akun:

| Field | Contoh latihan baru | Penjelasan |
|---|---|---|
| Identitas pengadaan | `pengadaan-latihan-20261205-01` | Unik; jangan gunakan ulang ID yang sudah tercatat. |
| Vendor aktif | Vendor Pangan Latihan | Pilih vendor aktif yang benar. Nama membantu membaca; ID tetap menjadi identitas. |
| Jumlah | `10` | Jumlah porsi/unit yang akan dapat dialokasikan ke distribusi. |
| Harga / unit simulasi | `2` | Total kebutuhan contoh: 10 x 2 = 20 unit. |
| Digest dokumen pengadaan | `dokumen-pengadaan-latihan-20261205-01` | Untuk latihan terkontrol, input teks ini diubah menjadi identifier oleh UI. Bukan otomatis hash file yang diunggah. |
| ID persetujuan | Kosong | Kosong berarti mengajukan request; belum mengeksekusi pengadaan. |

1. Isi formulir **Pengadaan baru**.
2. Klik **Ajukan / eksekusi pengadaan** dengan ID persetujuan kosong.
3. Tinjau MetaMask dan konfirmasi.
4. Tunggu konfirmasi request dan catat ID request.
5. Jalankan persetujuan BGN, Pemda, dan Inspektorat sesuai request pada bagian 9.

**Tentang field digest:** label ini masih teknis pada versi sekarang. Untuk penggunaan dokumen yang benar-benar memiliki digest, gunakan digest yang telah diverifikasi, bukan mengklaim contoh teks di atas sebagai SHA-256 isi file. Tidak diperlukan script tambahan untuk contoh latihan ini. Field ini berbeda dari upload bukti distribusi yang menghitung SHA-256 byte dokumen.

### 12.3 Mengeksekusi setelah persetujuan

1. Keluar dari institusi terakhir, login SPPG, pilih wallet SPPG, dan pastikan cocok.
2. Buka **Pengadaan** dan isi ulang **semua field bisnis yang sama** seperti saat mengajukan.
3. Klik **Pilih persetujuan yang cocok**. Bila perlu, isi ID persetujuan secara manual dengan nilai lengkap yang telah diverifikasi.
4. Jangan mengganti vendor, jumlah, harga, ID, atau digest setelah approval; signature terikat payload tersebut.
5. Klik **Ajukan / eksekusi pengadaan** sekali.
6. Konfirmasi MetaMask, tunggu receipt sukses, lalu periksa **Daftar pengadaan**.
7. Pastikan jumlah `10`, harga `2`, vendor benar, dan **Dialokasikan** masih `0` jika belum ada distribusi.

Formulir pengadaan belum otomatis memulihkan seluruh draft setelah logout. Menyimpan catatan isian masih diperlukan. Jika tombol pencocokan tidak menemukan approval, periksa kesamaan field dan expiry; jangan mengajukan ulang pengadaan yang sudah sukses.

## 13. Distribusi

1. Login SPPG dan buka **Distribusi**.
2. Periksa **Jejak distribusi** untuk memastikan pengiriman ini belum tercatat.
3. Pada **Catat pengiriman**, isi:

   | Field | Contoh |
   |---|---|
   | Identitas distribusi | `distribusi-individual-20261205-01` |
   | Pengadaan | Pilih pengadaan latihan yang sudah dieksekusi |
   | Sekolah tujuan | Pilih sekolah yang cocok dengan akun `lab.school` |
   | Jumlah dikirim | `5` |

4. Pilih dokumen TXT/PNG/JPEG melalui **Unggah dokumen bukti**, atau isi **Isi dokumen bukti** dengan teks, misalnya `Bukti pengiriman latihan A: 5 porsi.`
5. Simpan file/teks asli itu. Anda harus menggunakan **byte dokumen yang sama** pada tahap evidence.
6. Klik **Catat distribusi melalui wallet**, konfirmasi MetaMask, dan tunggu sukses.
7. Pastikan distribusi tercatat dan alokasi pengadaan bertambah sesuai jumlah.

Jumlah distribusi tidak boleh melampaui sisa pengadaan. Untuk contoh pengadaan 10 porsi, pengiriman 5 porsi menyisakan 5 porsi. Sekolah masih dapat tampil sebagai ID pendek; cocokkan ID lengkap dengan scope sekolah, jangan memilih secara acak. Jika tidak tahu binding sekolah, minta pengelola memeriksa akun fixture dahulu.

## 14. Penerimaan sekolah dan QR

### 14.1 SPPG menerbitkan token

1. Login SPPG dan buka **Penerimaan & QR**.
2. Pilih distribusi yang masih tercatat dan belum dikonfirmasi.
3. Klik **Terbitkan token QR**.
4. QR dan **Token lengkap (masukan manual aman)** akan tersedia. Token berlaku sekitar lima menit pada konfigurasi UI saat ini.
5. Untuk latihan satu laptop, salin token JSON lengkap sementara. Jangan menambahkan data siswa ke payload.

### 14.2 Sekolah memeriksa dan menandatangani

1. Keluar dari SPPG, login `lab.school`, lalu hubungkan wallet **SPPG Demo - SCHOOL**.
2. Buka **Penerimaan & QR**.
3. Pilih salah satu cara memasukkan token:
   - Tempel JSON pada **Token lengkap (masukan manual aman)**; atau
   - Gunakan **Pindai QR dengan kamera**, beri izin kamera, lalu arahkan ke QR; atau
   - Jika diizinkan untuk distribusi sekolah sendiri, pilih distribusi dan terbitkan token baru yang sesuai.
4. Periksa distribusi, sekolah tujuan, revision, dan masa berlaku yang ditampilkan.
5. Isi **Jumlah diterima (kosong = jumlah tercatat)** dengan jumlah sebenarnya dalam latihan.
6. Pilih **Keputusan sekolah**: konfirmasi atau penolakan penerimaan.
7. Untuk jalur berhasil contoh, konfirmasi `5` porsi sesuai pengiriman.
8. Klik **Validasi token & tandatangani penerimaan**.
9. Periksa dan tandatangani permintaan MetaMask.
10. Tunggu receipt sukses. Periksa status distribusi telah dikonfirmasi.

Scan QR saja tidak memberikan hak konfirmasi. Akun harus sekolah tujuan dan wallet harus cocok. Token kedaluwarsa, sudah dikonsumsi, berbeda revision, atau dimodifikasi akan ditolak. Apabila tanda tangan dibatalkan setelah token dikonsumsi, periksa state terlebih dahulu; jika receipt belum tercatat, terbitkan token baru, jangan memaksa replay token lama.

Jika jumlah kiriman `1000` tetapi sekolah melaporkan `700`, jangan mengubah angka menjadi cocok demi melanjutkan pembayaran. Sistem menahan kasus ketidaksesuaian untuk peninjauan; bukti dan pembayaran tidak mengikuti jalur normal.

Kamera membutuhkan dukungan browser/perizinan. Cara manual merupakan alternatif yang memakai otorisasi sama. `127.0.0.1` pada ponsel menunjuk ponsel itu sendiri, bukan laptop; panduan ini tidak menyuruh mengekspos RPC atau layanan ke internet untuk scanning.

## 15. Dokumen dan evidence

### 15.1 Menyimpan dan menandatangani evidence

1. Kembali ke akun dan wallet SPPG.
2. Buka **Pengelolaan bukti**.
3. Pada **Distribusi dikonfirmasi**, pilih distribusi yang sudah diterima dan belum terjangkar.
4. Isi **Identitas evidence** baru, misalnya `evidence-individual-20261205-01`.
5. Untuk individual, gunakan **Offset nonce untuk urutan batch** = `0`.
6. Unggah **file asli yang sama** atau isi teks **sama persis** seperti tahap distribusi, termasuk spasi/baris baru. Jangan memilih gambar yang sudah dikompresi ulang.
7. Isi **Rincian berkas bukti**, misalnya `Catatan latihan A, sekolah mengonfirmasi 5 porsi.`
8. Klik **Validasi dokumen & tandatangani evidence**.
9. Periksa signature di MetaMask dan tanda tangani.
10. Pastikan status **Evidence tersimpan - belum terjangkar**. Lanjutkan ke bagian 16 atau 17.

ID evidence, dokumen, dan distribusi tidak boleh dipakai ulang untuk mengakali batasan pembayaran/anchoring. Jangan mengedit payload JSON/tanda tangan secara manual untuk memaksa penerimaan.

### 15.2 Batas berkas

- Gunakan TXT UTF-8, PNG, atau JPEG sintetis berukuran **1 byte sampai 1 MiB**.
- Gambar maksimum **4 megapiksel**, setiap sisi maksimum **4096 piksel**.
- PNG didukung dengan batas 8-bit, non-interlaced, grayscale/RGB/RGBA.
- File disimpan off-chain; digest dan komitmen terkait dipakai pada blockchain.
- Mengganti ekstensi file tidak mengubah isi menjadi format yang valid.
- Dokumen yang diubah atau hilang harus menghasilkan kegagalan integritas, bukan tampilan sukses pengganti.

## 16. Individual anchoring

1. Pada **Status evidence**, cari evidence yang baru disimpan.
2. Pastikan status belum terjangkar dan ID/distribusi benar.
3. Klik **Anchor individual** sekali.
4. Periksa transaksi di MetaMask dan konfirmasi.
5. Tunggu konfirmasi website, bukan hanya popup MetaMask selesai.
6. Pastikan status berubah menjadi **Terjangkar**.
7. Catat/salin evidence ID dan hash transaksi untuk verifikasi/audit.
8. Lanjutkan ke pembayaran setelah semua prasyarat terpenuhi.

Evidence yang sudah di-anchor tidak dapat dipindahkan lagi menjadi evidence baru pada batch. Tombol nonaktif untuk record tersebut adalah perilaku pencegahan duplikasi.

## 17. Merkle batching

Batch menggunakan prasyarat bisnis dan validasi yang sama dengan individual. Gunakan distribusi/evidence **berbeda** dari jalur individual.

### 17.1 Latihan batch satu record

1. Siapkan satu distribusi baru dan konfirmasi sekolahnya.
2. Buat evidence baru dengan offset nonce `0`.
3. Klik **Antrekan batch** pada evidence yang belum terjangkar.
4. Pastikan aplikasi menyatakan evidence masuk antrean. Ini belum konfirmasi blockchain.
5. Klik **Tinjau & kirim batch sekarang**.
6. Periksa transaksi di MetaMask, konfirmasi, dan tunggu receipt sukses.
7. Periksa status evidence dan paket proof yang memuat batch/root.

Batch satu record valid untuk memeriksa fungsi, tetapi tidak menunjukkan penghematan gas batch penuh.

### 17.2 Latihan beberapa record

Antarmuka saat ini masih meminta pengaturan offset nonce; ikuti urutan berikut dengan hati-hati:

1. Pastikan tidak ada evidence bertanda tangan atau antrean lama yang belum diselesaikan untuk akun yang sama. Jika ada, rekonsiliasi dahulu.
2. Siapkan beberapa distribusi berbeda dengan receipt sekolah valid, misalnya dua distribusi masing-masing 2 dan 3 porsi dari sisa pengadaan 5 porsi.
3. Sebelum melakukan anchoring lain, buat evidence pertama dengan offset `0`, evidence kedua dengan offset `1`, dan seterusnya.
4. Offset disesuaikan terhadap nonce aktif saat draft dibuat. Jika ada transaksi yang mengonsumsi nonce di tengah persiapan, draft berikutnya harus ditinjau ulang; jangan berasumsi urutan lama tetap valid.
5. Klik **Antrekan batch** mengikuti urutan evidence yang ditandatangani: `0`, `1`, dan seterusnya.
6. Jangan melakukan individual anchoring dari signer yang sama di sela-sela persiapan batch.
7. Klik **Tinjau & kirim batch sekarang**, periksa dan konfirmasi MetaMask.
8. Tunggu receipt sukses dan pastikan seluruh anggota batch menjadi **Terjangkar**.
9. Verifikasi setiap evidence secara terpisah. Anggota batch memiliki root/batch ID/transaksi yang sama, tetapi leaf dan proof dapat berbeda.

Ukuran maksimum kontrak adalah **30 record**. Waktu tunggu dan target batch dikelola konfigurasi backend, bukan otomatis diubah dengan menulis angka pada halaman penelitian. Tombol kirim sekarang adalah permintaan flush manual. Jangan menganggap target batch selalu sama dengan jumlah record aktual.

Jika satu record invalid, batch ditolak tanpa mengesahkan sebagian record. Baca error dan rekonsiliasi state sebelum mencoba lagi. Mempunyai banyak record bertanda tangan tidak berarti nonce-nya pasti valid; bagian ini masih merupakan area UX teknis yang membutuhkan pendampingan saat latihan pertama.

## 18. Verifikasi bukti independen

### 18.1 Memeriksa komitmen asli

1. Login sebagai SPPG, auditor, atau research yang memiliki akses.
2. Buka **Verifikasi independen**.
3. Isi **Evidence ID (bytes32)** dengan ID lengkap, bukan nama latihan atau teks terpotong `0x...`.
4. Klik **Verifikasi bukti**.
5. Backend mengambil komitmen autentik dari blockchain dan memeriksa bukti/dokumen yang terkait.
6. Jika berhasil, periksa **Commitment on-chain terverifikasi**, metode, schema, digest, leaf/root, batch, chain ID, alamat kontrak, dan transaksi.
7. Buka **Proof dan record kanonis** untuk data lengkap.
8. Klik **Ekspor paket proof** untuk menyimpan JSON verifikasi.

### 18.2 Menguji dokumen atau paket yang diubah

1. Simpan paket asli dan file asli terlebih dahulu. Buat salinan untuk uji; jangan ubah file evidence yang dipakai aplikasi.
2. Buka **Uji paket proof atau dokumen yang diubah**.
3. Gunakan **Impor paket proof JSON** atau isi **Paket proof yang diperiksa**. Batas input file paket adalah 1 MiB.
4. Pilih dokumen asli melalui komponen dokumen, atau masukkan teks UTF-8 asli.
5. Klik **Uji integritas paket & dokumen**. Salinan asli seharusnya cocok dengan commitment autentik.
6. Untuk uji negatif, ubah satu karakter pada **salinan dokumen**, lalu ulangi pemeriksaan. Harapkan pesan **Verifikasi gagal**.
7. Penggantian root, chain, kontrak, leaf, atau metadata juga tidak boleh lolos hanya karena paket mengklaim dirinya benar.

Paket valid membuktikan integritas/keanggotaan terhadap komitmen yang diperiksa. Ini **tidak membuktikan makanan benar-benar dikirim secara fisik**. Python verifier dan petunjuk reproduksi teknis tersedia pada [REPRODUCIBILITY.md](REPRODUCIBILITY.md); pengguna biasa dapat memakai UI tanpa menjalankan Python.

## 19. Otorisasi dan penyelesaian pembayaran

### 19.1 Memeriksa kelayakan

1. Login SPPG dan buka **Pembayaran simulasi**.
2. Periksa distribusi pada **Kelayakan pembayaran simulasi**.
3. Pastikan receipt sekolah valid, evidence terjangkar dan terikat distribusi yang benar, tidak ada sengketa, dan anggaran mencukupi.
4. Bila status diblokir, selesaikan penyebabnya dahulu. Jangan mengganti ID evidence/distribusi untuk melewati pemeriksaan.

### 19.2 Mengajukan dan mengeksekusi otorisasi

1. Pada **Otorisasi & settlement**, pilih **Distribusi eligible** yang benar.
2. Pilih **Tindakan: Ajukan / eksekusi otorisasi**.
3. Kosongkan **ID approval (kosong untuk mengajukan)** dan klik **Proses pembayaran simulasi**.
4. Konfirmasi request melalui wallet dan tunggu receipt.
5. Di pusat persetujuan, institusi yang diminta meninjau dan menandatangani request pembayaran tersebut. Ikuti daftar institusi pada kebijakan/request aktif; approval proposal/pengadaan tidak menggantikannya.
6. Kembali sebagai SPPG, pilih distribusi dan tindakan otorisasi yang sama.
7. Klik **Pilih persetujuan yang cocok** atau masukkan ID approval pembayaran lengkap yang benar.
8. Klik **Proses pembayaran simulasi**, konfirmasi MetaMask, dan tunggu status **Diotorisasi**.

### 19.3 Melakukan settlement

1. Masih sebagai SPPG, pilih distribusi yang telah diotorisasi.
2. Ubah **Tindakan** menjadi **Settlement setelah otorisasi**.
3. Klik **Proses pembayaran simulasi**, konfirmasi MetaMask, dan tunggu receipt sukses.
4. Periksa status **Diselesaikan**, perubahan pembukuan, dan jejak audit.
5. Jangan mengulangi settlement distribusi yang sama. Jika halaman terputus, periksa state/receipt sebelum mengirim apa pun.

Otorisasi dan settlement adalah dua langkah terpisah. Satuan pembukuan adalah integer simulasi; tidak ada uang keluar dari MetaMask, rekening bank, atau dana pemerintah.

## 20. Sengketa dan koreksi

Gunakan hanya pada fixture latihan yang sengaja disiapkan untuk kasus masalah, bukan transaksi presentasi yang sudah benar.

### 20.1 Menahan distribusi

1. Login sebagai SPPG, sekolah, atau investigator yang berwenang pada resource terkait.
2. Buka **Distribusi** dan **Sengketa & koreksi pengiriman**.
3. Pada **Tahan distribusi untuk peninjauan**, pilih **Distribusi untuk ditinjau** yang belum settled.
4. Isi **Alasan pemeriksaan** dengan alasan nyata pada latihan, misalnya jumlah diterima berbeda.
5. Klik **Ajukan sengketa**, konfirmasi wallet, dan tunggu receipt.
6. Pastikan distribusi ditahan dan pembayaran tidak dapat diteruskan.

### 20.2 Membuka ulang dengan revisi

1. Login SPPG dan buka **Buka ulang setelah persetujuan koreksi**.
2. Pilih **Distribusi ditahan** dan isi **Dokumen koreksi** yang disepakati.
3. Kosongkan **ID approval koreksi** lalu klik **Ajukan / eksekusi koreksi** untuk mengajukan.
4. Kumpulkan persetujuan yang diperlukan melalui pusat persetujuan.
5. Kembali SPPG, masukkan payload koreksi yang sama beserta ID approval lengkap, lalu eksekusi.
6. Pada revision baru, ulangi konfirmasi sekolah dan buat evidence baru sesuai ketentuan nonce/revision.
7. Periksa riwayat lama tetap ada. Koreksi bukan menghapus blockchain atau menimpa proof historis.

Auditor baca-saja tidak boleh menjalankan sengketa. Investigator adalah aktor mutasi khusus, bukan nama lain dari observer.

## 21. Audit trail dan observer

1. Login `lab.auditor` atau `lab.research` sesuai kebutuhan.
2. Buka **Jejak audit**.
3. Gunakan filter **Jenis aktivitas** serta **Cari aktivitas atau transaksi** untuk mempersempit hasil.
4. Bila filter institusi tersedia untuk jenis approval, pilih institusi yang relevan. Filter tidak selalu berlaku untuk semua jenis event.
5. Klik aktivitas untuk penjelasan dan detail. Nama teknis seperti `IndividualAnchored` berarti komitmen satu evidence berhasil dicatat, bukan pembayaran otomatis.
6. Periksa hash transaksi, block, referensi procurement/distribution/evidence, dan status rekonsiliasi yang tersedia.
7. Salin ID lengkap jika ingin mencocokkannya dengan halaman verifikasi.
8. Jika belum menemukan event, muat ulang dan periksa batas daftar/filter. Jumlah baris yang dimuat bukan selalu seluruh jumlah event ledger.

Akun auditor hanya membaca. Node observer BPK/BPKP merupakan infrastruktur pembaca ledger yang terpisah dari akun login auditor. Observer bukan validator kelima; antarmuka observer tidak boleh menerima pengiriman transaksi/administrasi.

## 22. Monitor jaringan

1. Login auditor atau research.
2. Buka **Monitor jaringan**.
3. Periksa empat validator: BGN, Pemda, Inspektorat, dan Kemendikdasmen.
4. Periksa ketersediaan RPC, chain ID, membership, tinggi block, konsistensi hash, dan latensi respons yang ditampilkan.
5. Periksa observer bila ditampilkan pada versi demonstrasi: status sinkronisasi tidak membuatnya ikut voting.
6. Muat ulang dan catat waktu pengamatan saat mengambil bukti presentasi.

Node tidak tersedia belum membuktikan perilaku Byzantine. Empat container pada satu laptop bukan empat institusi fisik independen. Jangan mematikan validator untuk latihan pengguna biasa; fault injection hanya untuk pengujian pengelola yang terkontrol.

## 23. Research Lab

### 23.1 Membaca arsip hasil penelitian

1. Login `lab.research`.
2. Buka **Laboratorium riset**.
3. Cari bagian arsip penelitian Phase 10. Data dimuat dari snapshot read-only yang diperiksa checksum, bukan hasil eksperimen baru saat Anda membuka halaman.
4. Periksa ringkasan: **45 valid run**, **15 paired comparison block**, **15.750 record terukur**, **750 warm-up dikecualikan**, **6.310 transaksi anchoring terukur**, dan **16.500 paket tercatat diverifikasi independen**.
5. Gunakan filter **Workload penelitian** untuk membandingkan:
   - Batch penuh / Group A.
   - Kandidat steady-state / 0,2 record per detik.
   - Overload / 1 record per detik.
6. Bandingkan Individual, Batch 10, dan Batch 30 dalam workload yang sama.
7. Baca gas per record, throughput serial teramati, P50/P95 pipeline, batch aktual, dan overhead proof beserta satuannya.
8. Gunakan **Ekspor arsip JSON** jika ingin memeriksa data arsip di luar aplikasi.

### 23.2 Diagnostik live dan metadata

1. Bedakan bagian **Diagnostik integrasi** dari arsip penelitian.
2. Jika hanya ingin demonstrasi, cukup baca observasi yang sudah tersedia; jangan menyalakan benchmark baru.
3. Jika perlu mencatat metadata kegiatan, isi **Identitas dataset** dan **Lingkup pengukuran**, lalu **Catat metadata eksperimen**.
4. Tombol itu hanya mencatat metadata, bukan mengeksekusi eksperimen otomatis atau membuat hasil performa.
5. Gunakan **Ekspor JSON** atau **Ekspor CSV** pada observasi diagnostik yang tersedia.
6. Jika tidak ada observasi lengkap, terima empty state; jangan mengisi grafik dengan angka buatan.

Hasil historis memakai empat validator tanpa observer. Versi demo lima node bukan konfigurasi benchmark tersebut. Throughput serial bukan kapasitas maksimum jaringan; gas bukan biaya uang nyata; lima pasangan observasi tidak menetapkan signifikansi 5% melalui exact two-sided sign-flip. Group B mengukur evidence application pipeline setelah prasyarat bisnis disiapkan, bukan seluruh registrasi sampai pembayaran atau overhead browser.

## 24. Transparansi publik

1. Dari login, klik **Buka transparansi publik**, atau login `lab.public`.
2. Baca agregat yang diizinkan: alokasi anggaran, pengeluaran/remaining simulasi, jumlah distribusi, serta ringkasan status yang tersedia.
3. Jangan menafsirkan unit simulasi sebagai anggaran resmi pemerintah.
4. Akun publik tidak memperoleh dokumen internal, data akun, rincian otorisasi, atau akses RPC tak terbatas.
5. Untuk kembali ke fungsi internal, keluar dari tampilan publik lalu login dengan akun berwenang.

## 25. Dua skenario latihan lengkap

Gunakan suffix baru untuk setiap latihan, misalnya tanggal dan nomor sesi. Contoh ID pada panduan bukan jaminan belum pernah dipakai. Catat identitas, request, dokumen, dan hash yang benar-benar dihasilkan pada sesi Anda.

### 25.1 Skenario A: individual

1. Operator menyalakan Compose dan memeriksa readiness.
2. Periksa entitas/scope/anggaran fixture; lewati registrasi yang sudah aktif.
3. Jika proposal belum tersedia untuk latihan, buat dan ajukan proposal.
4. BGN, Pemda, dan Inspektorat menyetujui proposal secara terpisah.
5. SPPG mengaktifkan proposal.
6. SPPG mengajukan pengadaan 10 porsi x 2 unit, mencatat semua isian.
7. Tiga institusi menyetujui request pengadaan.
8. SPPG mengeksekusi pengadaan dengan payload yang sama.
9. SPPG membuat distribusi A sebanyak 5 porsi beserta dokumen A.
10. Sekolah tujuan mengonfirmasi 5 porsi melalui QR/token dan wallet sekolah.
11. SPPG menyimpan evidence A dengan dokumen A yang sama dan offset 0.
12. SPPG melakukan **Anchor individual** dan menunggu receipt.
13. SPPG mengajukan approval pembayaran A; institusi yang diwajibkan menyetujui.
14. SPPG mengeksekusi otorisasi lalu settlement A secara terpisah.
15. Auditor memverifikasi evidence A dan membaca jejak audit.

### 25.2 Skenario B: Merkle batch dua record

1. Gunakan sisa 5 porsi pengadaan yang sama jika masih tersedia, atau pengadaan baru yang sudah mendapat approval.
2. Buat distribusi B1 sebanyak 2 porsi dan B2 sebanyak 3 porsi, masing-masing dengan dokumen sendiri.
3. Sekolah mengonfirmasi B1 dan B2 dengan token masing-masing.
4. SPPG menyiapkan evidence B1 offset 0 dan B2 offset 1 tanpa anchoring lain di antaranya.
5. Antrekan B1 lalu B2, flush batch, dan konfirmasi MetaMask.
6. Pastikan kedua evidence terjangkar dan proof masing-masing mengarah ke batch autentik yang sama.
7. Ajukan approval pembayaran B1 dan B2 sesuai kebijakan. Setiap distribusi memerlukan otorisasi/settlement-nya sendiri.
8. Lakukan otorisasi dan settlement setelah approval masing-masing lengkap.
9. Auditor memeriksa kedua paket proof dan event pembayaran.

Pengadaan 10 porsi tidak boleh diklaim sebagai dua pengiriman masing-masing 10 porsi. Pembayaran seluruh distribusi contoh tidak boleh melampaui pembukuan sahnya. Skenario ini demonstrasi fungsi, bukan benchmark perbandingan performa.

## 26. Penanganan masalah

| Gejala | Pemeriksaan dan tindakan aman |
|---|---|
| Frontend bisa dibuka tetapi data tidak muncul | Halaman statis dapat hidup sementara backend gagal. Periksa `/api/health/ready`, `docker compose ps`, dan log backend. |
| `ECONNREFUSED` pada database | Pastikan PostgreSQL proyek hidup dan migrasi/readiness selesai. Jangan menghapus volume untuk memperbaikinya. |
| `ECONNRESET` saat chain verification | Validator/gateway mungkin belum siap atau koneksi terputus. Periksa log, tunggu recovery, lalu ulangi pemeriksaan readiness sebelum transaksi. |
| MetaMask tidak terdeteksi | Pastikan extension aktif pada profil Edge yang membuka situs; muat ulang halaman. Browser pengujian otomatis bukan browser pribadi Anda. |
| Alamat wallet berbeda dari akun aplikasi | Cocokkan sesi login, akun MetaMask aktif, dan izin akun situs. Klik hubungkan ulang; memilih akun tanpa izin situs belum cukup. |
| Jaringan salah / RPC lama | Gunakan Siapkan jaringan MetaMask; periksa chain ID 20261201. Perbarui RPC dari tombol aplikasi bila perlu tanpa membagikan URL rahasianya. |
| MetaMask meminta beli ETH untuk demo | Jangan membeli. Periksa Anda benar-benar memakai jaringan demo dan transaksi yang dimaksud. Minta pengelola memeriksa konfigurasi bila wallet tetap menolak. |
| Popup MetaMask tidak terlihat | Buka ikon extension dan periksa permintaan tertunda. Jangan klik tombol aplikasi berkali-kali. |
| Signature dibatalkan | Tidak dianggap sukses. Periksa apakah ada transaksi/intent yang sudah dikirim sebelum mencoba ulang. QR yang terlanjur dikonsumsi memerlukan token baru setelah state diperiksa. |
| Persetujuan tidak ditemukan | Periksa filter pending/semua, scope, jenis tindakan, ID request, expiry, dan apakah institusi sudah menyetujui. |
| Tidak ada persetujuan yang cocok | Field bisnis harus sama dengan request: target, action, subject, payload, proposer, scope, status, dan expiry. Jangan menyalin request proposal ke pengadaan. |
| Entitas aktif tetapi dropdown tidak cocok | Registrasi resource tidak otomatis memindahkan scope akun. Pengelola perlu memeriksa binding operator/sekolah. |
| Nama vendor belum tersimpan | Tunggu respons simpan sukses. Jika konflik, muat ulang. Jangan bergantung pada nama yang hanya masih ada dalam input. |
| Pengadaan sudah disetujui tetapi belum ada di tabel | Tiga approval baru memberi izin; kembali SPPG dan eksekusi pengadaan dengan payload sama. |
| QR kedaluwarsa / replay | Jangan menonaktifkan validasi. Periksa state distribusi; jika belum confirmed, terbitkan token baru yang sah. |
| Distribusi tidak tersedia untuk evidence | Harus sudah dikonfirmasi sekolah, tidak disengketakan, dan belum terjangkar. Periksa scope dan receipt aktual. |
| Dokumen ditolak | Periksa format/ukuran dan kesamaan byte dengan dokumen distribusi. Jangan mengubah file asli agar error seolah hilang. |
| Batch gagal nonce / record invalid | Hentikan submission baru, periksa nonce aktif, antrean, record, dan receipt. Jangan mengulang batch dengan signature lama secara membabi buta. |
| Pembayaran tidak bisa dipilih | Periksa receipt, anchoring, sengketa, settlement lama, scope, dan anggaran. Bukan masalah yang diselesaikan dengan menyembunyikan tombol. |
| Transaksi pending setelah reload | Periksa intent/hash yang tersimpan dan state kontrak. Gunakan pemeriksaan transaksi yang sama bila tersedia; jangan langsung membuat transaksi baru. |
| Sesi habis | Login ulang akun yang sama, hubungkan wallet yang sesuai, lalu rekonsiliasi tindakan terakhir. |
| Port sudah dipakai | Jangan jalankan server npm dan Compose pada port sama. Identifikasi proses pemilik port; jangan mematikan layanan lain tanpa izin. |
| Laptop lambat / alokasi Node gagal | Ukur RAM, Windows committed memory/pagefile, WSL, dan cgroup container. Pertahankan WSL 3 GB; tutup aplikasi tidak perlu secara manual. Jangan menyebut semua timeout sebagai OOM. |

Pemeriksaan transport tambahan tanpa membuat transaksi bisnis:

```powershell
node scripts/metamask-readiness.cjs
```

Jika harus meminta bantuan, bagikan nama langkah, waktu, pesan error, dan hash transaksi/alamat publik yang relevan. Jangan kirim private key, seed phrase, password, token sesi, isi secrets, atau URL RPC ber-credential.

## 27. Berhenti dan melanjutkan dengan aman

### 27.1 Sebelum menutup laptop

1. Selesaikan atau catat transaksi pending: ID request, hash transaksi, tahap terakhir, dan akun yang digunakan.
2. Simpan catatan formulir yang belum dieksekusi tanpa private key/token rahasia.
3. Keluar dari aplikasi dan kunci MetaMask.
4. Hentikan hanya layanan Compose proyek ini dari root repository:

   ```powershell
   docker compose stop
   ```

5. Tunggu berhenti secara aman sebelum shutdown Windows.

**Jangan gunakan `docker compose down -v`, menghapus `.runtime`, atau menghapus volume blockchain/database.** Tindakan tersebut bukan prosedur logout dan dapat menghilangkan state yang diperlukan.

### 27.2 Saat melanjutkan

1. Nyalakan Docker Desktop, kemudian `docker compose up -d`.
2. Tunggu readiness, buka web, login ulang, dan buka/koneksikan wallet yang sesuai.
3. Periksa state bisnis dan receipt terakhir sebelum membuat transaksi baru.
4. Jika transaksi sudah sukses, lanjutkan tahap berikutnya; jangan mengulang registrasi, approval, anchoring, atau settlement.
5. QR dan approval dapat kedaluwarsa selama laptop mati. Terbitkan/ajukan pengganti hanya jika state menunjukkan tindakan belum selesai dan pengganti memang diperlukan.
6. Data nama vendor/proposal/evidence tersimpan pada database/storage/chain runtime, bukan bergantung pada tab browser tetap terbuka. Pemulihan tetap mensyaratkan volume dan secrets lokal dipertahankan.

## 28. Checklist presentasi dan referensi

### 28.1 Checklist singkat

- [ ] Docker hidup dan readiness backend berhasil.
- [ ] Browser memakai http://127.0.0.1:5283 dan profil Edge yang benar.
- [ ] MetaMask tersedia; akun institusi yang diperlukan telah diimpor secara privat.
- [ ] Chain ID 20261201 dan wallet cocok dengan sesi aplikasi.
- [ ] Entitas aktif, scope sekolah/operator benar, vendor jelas, dan anggaran cukup.
- [ ] ID baru tidak bertabrakan; isian pengadaan dan file bukti asli dicatat.
- [ ] Tiga institusi menyetujui request yang sama, bukan request dengan referensi berbeda.
- [ ] Operator mengeksekusi tindakan setelah approval; receipt sukses diperiksa.
- [ ] Sekolah mengonfirmasi dengan identitas sendiri; QR tidak dipakai ulang.
- [ ] Evidence tersimpan dibedakan dari evidence terjangkar.
- [ ] Batch memiliki urutan nonce benar dan anggota valid.
- [ ] Otorisasi pembayaran dibedakan dari settlement.
- [ ] Proof diverifikasi terhadap commitment autentik; audit dapat dibaca tanpa izin mutasi.
- [ ] Arsip penelitian dipisahkan dari diagnostik live; tidak menjalankan benchmark baru.
- [ ] Screenshot tidak memuat secrets, QR/token yang tidak perlu, atau URL RPC rahasia.

### 28.2 Rujukan implementasi dan panduan terkait

Panduan ini diperiksa terhadap source versi demo berikut:

- [Compose](compose.yaml), [README](README.md), dan [entrypoint proyek](scripts/project.cjs): startup dan port.
- [Helper akun MetaMask](scripts/metamask-account.cjs) dan [readiness](scripts/metamask-readiness.cjs): impor akun sintetis lokal.
- [App](versions/demo/frontend/src/App.tsx): navigasi, registrasi, pengadaan, distribusi, receipt, evidence, pembayaran, dan governance.
- [Proposals](versions/demo/frontend/src/Proposals.tsx) dan [ApprovalCenter](versions/demo/frontend/src/ApprovalCenter.tsx): proposal dan persetujuan.
- [VendorNames](versions/demo/frontend/src/VendorNames.tsx): label vendor tersimpan.
- [DocumentInput](versions/demo/frontend/src/DocumentInput.tsx), [Verification](versions/demo/frontend/src/Verification.tsx), dan [Disputes](versions/demo/frontend/src/Disputes.tsx): dokumen, proof, sengketa.
- [Panduan pertama MetaMask di Edge](METAMASK_EDGE_FIRST_RUN.md), [panduan proposal](PROPOSAL_AND_APPROVAL_GUIDE.md), dan [alur presentasi](PRESENTATION_FLOW.md).
- Dokumentasi eksternal resmi: [pemasangan MetaMask](https://support.metamask.com/start/getting-started-with-metamask/), [wallet baru](https://support.metamask.com/start/creating-a-new-wallet/), [impor wallet/akun](https://support.metamask.com/start/use-an-existing-wallet/), dan [jaringan kustom](https://support.metamask.com/configure/networks/how-to-add-a-custom-network-rpc/). Menu extension dapat berubah; ikuti situs resmi, bukan tautan iklan atau berkas extension dari pihak lain.

Penggunaan website tidak memerlukan script untuk setiap transaksi bisnis. Script lokal pada panduan ini hanya untuk persiapan akun MetaMask, diagnosis, dan pengelolaan layanan yang memang belum dipindahkan menjadi tindakan UI pengguna.
