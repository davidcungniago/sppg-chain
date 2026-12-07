# Panduan Lengkap Penggunaan SPPG-Chain

Panduan langkah demi langkah untuk operator SPPG, pemberi persetujuan institusi, sekolah, auditor, investigator, peneliti, dan pengunjung publik.

**Versi panduan:** 8 Desember 2026. Nama tombol mengikuti source versi demonstrasi saat panduan disusun. Panduan ini menjelaskan cara penggunaan; bukan laporan bahwa transaksi baru telah dijalankan.

SPPG-Chain merupakan prototipe akademik menggunakan data dan pembukuan simulasi. Tidak ada transfer uang pemerintah atau kebutuhan membeli cryptocurrency. Gunakan dokumen sintetis tanpa identitas siswa. Hasil penelitian historis dan versi demonstrasi adalah dua lingkungan yang berbeda; panduan ini memakai versi demonstrasi.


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

**Tiga persetujuan bisnis tidak sama dengan konsensus blockchain.** Pada demo kuorum, registrasi dan proposal memerlukan tiga dari empat institusi: BGN, Pemda, Inspektorat, dan Kemendikdasmen. Untuk tindakan lain, ikuti kebijakan pada permintaan terkait. Empat validator QBFT menjalankan konsensus jaringan; observer BPK/BPKP hanya membaca dan tidak ikut voting.

## 2. Menyalakan dan membuka aplikasi

### 2.1 Pemakaian harian pada instalasi yang sudah tersedia

1. Nyalakan Docker Desktop dan tunggu engine siap.
2. Buka PowerShell/terminal di **root repository demo kuorum** yang berisi `compose.yaml` dan `package.json`.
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
| `lab.kemendikdasmen` | `kemendikdasmen` | Pemberi persetujuan keempat; haknya setara untuk registrasi dan proposal | Kemendikdasmen |
| `lab.vendor` | `vendor` | Membaca pengadaan/distribusi dalam lingkup yang diizinkan | Tidak perlu untuk alur baca |
| `lab.school` | `school` | Meninjau pengiriman dan menandatangani penerimaan sekolah | School |
| `lab.auditor` | `auditor` | Membaca audit, memverifikasi bukti, memantau jaringan | Tidak perlu; baca-saja |
| `lab.investigator` | `investigator` | Pemeriksaan dan pengajuan sengketa yang diizinkan | Investigator untuk mutasi |
| `lab.research` | `research` | Research Lab, verifikasi, audit, dan monitor jaringan | Tidak perlu untuk membaca |
| `lab.public` | `public` | Agregat publik yang diizinkan | Tidak perlu |

1. Isi **Nama pengguna** dan **Kata sandi** di halaman login.
2. Klik **Masuk**.
3. Periksa peran/institusi di bagian atas dan menu sidebar.
4. Menu berbeda menurut izin. Menu yang tidak muncul bukan berarti perlu memaksa URL/API.
5. Untuk berganti peran, klik ikon **Keluar**, lalu login akun berikutnya.

Pengunjung dapat membuka **Buka transparansi publik** tanpa login. Auditor tidak boleh melakukan mutasi; investigator adalah peran terpisah.

Jika password di tabel tidak berlaku, tanyakan pengelola. Pengelola dapat menjalankan `npm run demo:passwords` secara sadar pada runtime demo untuk menerapkan password pendek. Perintah itu mencabut sesi lama; **jangan menjalankannya setiap kali membuka aplikasi**. Jangan membuka file secrets saat presentasi.

## 4. Memasang MetaMask di Microsoft Edge

Langkah ini hanya sekali per profil browser. Jika sudah terpasang dan wallet sudah dibuat, lanjutkan ke bagian Menghubungkan MetaMask.

1. Buka [situs resmi MetaMask](https://metamask.com/) melalui Edge.
2. Pilih **Get MetaMask** dan pilihan extension browser yang ditawarkan untuk Edge.
3. Pada toko extension resmi, pilih **Get/Dapatkan** lalu **Add extension/Tambahkan ekstensi**.
4. Buka menu Extensions/Ekstensi di toolbar Edge dan sematkan MetaMask agar mudah ditemukan.
5. Buka extension dan ikuti pilihan pembuatan wallet baru jika belum memiliki wallet khusus demonstrasi.
6. Buat password pembuka MetaMask sendiri. Password ini berbeda dari password aplikasi `sppg`, `bgn`, dan seterusnya.
7. Jika alur pembuatan menggunakan Secret Recovery Phrase, simpan sendiri secara aman dan offline. Jangan masukkan phrase pada SPPG-Chain, terminal, chat, atau screenshot.
8. Gunakan profil/wallet khusus demonstrasi, terpisah dari wallet yang menyimpan aset pribadi.

Nama menu dapat berbeda menurut versi/bahasa. Rujukan pemasangan: [panduan resmi MetaMask untuk browser](https://support.metamask.com/start/getting-started-with-metamask/). Tidak perlu membeli ETH, menghubungkan bank, atau mengisi saldo cryptocurrency untuk SPPG-Chain lokal.


## Panduan fitur

### Menghubungkan MetaMask

1. Di Edge, buat wallet khusus demo di MetaMask dan simpan recovery phrase secara privat.
2. Di terminal repository, jalankan `node scripts/metamask-account.cjs --role=sppg` untuk melihat alamat publik. Lalu jalankan `node scripts/metamask-account.cjs --role=sppg --copy-key --local-demo` dan tempel kunci hanya pada menu **Import account > Private key** di MetaMask. Bersihkan clipboard dengan `Set-Clipboard -Value ''` dan bersihkan riwayat clipboard jika aktif.
3. Ulangi untuk `bgn`, `pemda`, `inspektorat`, `kemendikdasmen`, `school`, dan `investigator` jika digunakan, dengan mengganti nilai `--role`. Jangan bagikan private key atau recovery phrase.
4. Login sebagai SPPG, buka **Wallet transaksi**, klik **Siapkan jaringan MetaMask**, lalu konfirmasi jaringan **SPPG Chain Demo** dengan chain ID **20261201**.
5. Pilih akun SPPG di MetaMask, klik **Hubungkan dan periksa wallet**, dan pastikan status cocok. Saat berganti peran, logout/login, pilih akun MetaMask yang sesuai, dan beri izin koneksi akun tersebut ke situs.
6. Baca permintaan MetaMask dan tunggu konfirmasi transaksi di website. Login aplikasi dan tanda tangan wallet adalah dua langkah berbeda. Tidak perlu membeli ETH.

### 1. Siapkan data demo

Gunakan **SPPG - Tangerang** untuk latihan jika lingkup akun operator memang terhubung ke SPPG tersebut dan anggarannya tersedia. Jika belum, gunakan SPPG aktif yang sudah terhubung untuk alur harian. Registrasi aktif dan akses akun adalah dua hal yang berbeda.

Di **Entitas terdaftar**, filter **SPPG**, **Vendor**, atau **Sekolah**. Pilih vendor aktif, misalnya **Vendor Mami-Marie**, dan sekolah aktif yang cocok dengan akun sekolah penguji. Gunakan **Salin ID** jika memerlukan referensi lengkap. **Ubah nama** menyimpan nama tampilan di database dan mempertahankan ID blockchain.

Jalankan latihan dengan satu pengadaan dan tiga pengiriman, masing-masing dua porsi. Ganti `01` dengan nomor unik pada latihan berikutnya.

| Isian | Contoh |
|---|---|
| Proposal | Demo MBG Tangerang 01 |
| Tujuan proposal | Distribusi enam porsi ke sekolah demo dan verifikasi bukti penerimaan. |
| Anggaran proposal | 100 unit simulasi |
| Identitas pengadaan | Pengadaan MBG Tangerang 01 |
| Jumlah pengadaan | 6 |
| Harga per unit | 10 |
| Referensi dokumen pengadaan | SURAT-DEMO-TGR-01 |
| Pengiriman individual | Pengiriman Individual TGR 01 |
| Dua pengiriman untuk batch | Pengiriman Batch TGR 01-A dan Pengiriman Batch TGR 01-B |

Pastikan anggaran yang tersedia menutup 60 unit pengadaan. Angka pada proposal tidak otomatis menambah anggaran.

### 2. Daftarkan entitas bila diperlukan

1. Sebagai SPPG, buka **Registrasi**. Isi nama unik, pilih jenis SPPG, Vendor atau Sekolah, lalu klik **Ajukan persetujuan registrasi**.
2. Ikuti **Langkah persetujuan** di bawah untuk request itu.
3. Kembali sebagai SPPG. Di **Eksekusi setelah disetujui**, ulangi identitas dan jenis yang persis sama. Klik **Pilih persetujuan yang cocok ? Eksekusi registrasi**.
4. Periksa nama dan status **Aktif** di **Entitas terdaftar**. Ulangi pola yang sama untuk jenis entitas lain jika perlu. Entitas aktif yang sudah sesuai dapat langsung dipakai.

### Langkah persetujuan

Gunakan langkah ini setiap kali panduan meminta persetujuan.

1. Salin atau catat ID request pengajuan yang baru dibuat. Buka **Pusat persetujuan** sebagai salah satu institusi yang berhak dan hubungkan wallet institusi tersebut.
2. Buka request yang sama. Cocokkan jenis tindakan, rincian, ID, dan masa berlaku. Klik **Setujui**, tanda tangani di MetaMask, dan pastikan suara tercatat.
3. Ulangi langkah yang sama untuk akun institusi berikutnya sampai request siap dieksekusi. Kembali ke akun pengaju untuk eksekusi.

**Deployment demo baru dengan aturan suara setara:** semua jenis pengajuan dapat disetujui oleh tiga institusi mana pun dari empat. Setiap institusi hanya dapat memberikan satu keputusan per pengajuan. Satu penolakan masih memberi kesempatan bagi tiga institusi lainnya untuk menyetujui. Pengajuan langsung ditutup setelah dua penolakan. Gunakan deployment yang terisolasi untuk mencoba aturan ini. Deployment sebelumnya tetap memakai ketentuan di paragraf berikut.

**Registrasi dan proposal** memakai tiga dari empat institusi dengan hak suara setara: BGN, Pemda, Inspektorat, dan Kemendikdasmen. Untuk memperagakan Kemendikdasmen, gunakan Kemendikdasmen, BGN, dan Pemda pada salah satu request. Untuk memperlihatkan peran keempat institusi, gunakan kombinasi tiga akun yang berbeda pada request berikutnya. Tombol Setujui dinonaktifkan setelah minimum terpenuhi. **Pengadaan, koreksi, pengaturan akses, anggaran, dan pembayaran** mengikuti daftar institusi pada request masing-masing. Konfigurasi awal memakai BGN, Pemda, dan Inspektorat untuk tindakan tersebut. Persetujuan bisnis ini terpisah dari konsensus QBFT.

### 3. Siapkan akses dan anggaran bila perlu

- **Scope akun aplikasi** berada di **Registrasi ? Lingkup akses & anggaran**. Gunakan jika wallet memang perlu dikaitkan ke SPPG atau sekolah yang berbeda. Isi alamat wallet akun yang tepat, peran, dan ID entitas dari daftar registrasi. Ajukan dengan ID persetujuan kosong, ikuti **Langkah persetujuan**, lalu isi data yang sama dengan ID persetujuan untuk menerapkan perubahan. Setelahnya, periksa lingkup akun yang dipakai. Menu ini mengubah akses wallet yang ada; registrasi entitas tidak otomatis membuat pengguna aplikasi.
- **Alokasi anggaran simulasi** juga ada di panel tersebut. Isi ID SPPG yang akan menerima anggaran dan jumlah unit alokasi. Ajukan, ikuti **Langkah persetujuan**, lalu eksekusi dengan data yang sama dan ID persetujuan. Lewati jika akun dan anggaran demo sudah siap.

### 4. Proposal proyek

1. Sebagai SPPG, buka **Proposal proyek**. Isi nama, tujuan dan rincian, serta anggaran contoh. Klik **Buat proposal proyek**.
2. Pada kartu proposal, klik **Ajukan persetujuan institusi**. Ikuti **Langkah persetujuan**.
3. Kembali sebagai SPPG. Klik **Aktifkan proposal yang disetujui** dan pastikan statusnya **Disetujui**.

### 5. Pengadaan

1. Buka **Pengadaan ? Pengadaan baru**. Isi identitas pengadaan, pilih vendor aktif, lalu isi jumlah, harga per unit, dan referensi dokumen.
2. Kosongkan ID persetujuan dan klik **Ajukan / eksekusi pengadaan**. Ikuti **Langkah persetujuan**.
3. Kembali sebagai SPPG dan isi ulang semua nilai yang sama. Klik **Pilih persetujuan yang cocok**, lalu **Ajukan / eksekusi pengadaan**. Periksa nama pengadaan, vendor, dan sisa jumlah di daftar.

### 6. Distribusi dan konfirmasi sekolah

1. Sebagai SPPG, buka **Distribusi ? Catat pengiriman**. Isi nama pengiriman individual, pilih pengadaan, sekolah tujuan dan jumlah dua porsi. Isi teks bukti, misalnya `Bukti pengiriman Individual TGR 01 - 2 porsi.`, atau unggah dokumen sintetis. Klik **Catat distribusi melalui wallet**.
2. Buka **Penerimaan & QR**. Pilih pengiriman tadi dan klik **Terbitkan token QR**. Kirim QR atau token lengkap ke akun sekolah tujuan. Ikuti tanggal kedaluwarsa pada layar; konfigurasi Compose demo menggunakan 24 jam secara bawaan.
3. Login sebagai **Petugas sekolah** yang sesuai, cocokkan wallet, lalu pindai QR atau tempel token lengkap di halaman **Penerimaan & QR**. Periksa tujuan, isi jumlah diterima **2**, tandai penerimaan, lalu klik **Validasi token & tandatangani penerimaan**. Tunggu status **Dikonfirmasi**.
4. Ulangi langkah yang sama untuk dua pengiriman batch, masing-masing dengan nama dan dokumen sendiri. Total alokasi dari ketiganya menjadi enam porsi.
5. Untuk memperagakan penolakan penggunaan ulang, coba token yang **sudah menghasilkan konfirmasi**. Aplikasi harus menolak token itu. Periksa status penerimaan sebelum menerbitkan token pengganti. Gunakan **Batalkan token ini** hanya untuk token yang masih berlaku bila perlu menggantinya.

### 7. Sengketa dan koreksi

1. Pilih salah satu pengiriman yang belum diselesaikan dan belum dijangkarkan, misalnya **Pengiriman Batch TGR 01-B**. Sebagai investigator yang berwenang, buka **Distribusi ? Sengketa & koreksi pengiriman**, isi alasan, lalu klik **Ajukan sengketa**. Periksa status **Dalam sengketa**.
2. Sebagai SPPG, pilih pengiriman yang sama di **Ajukan koreksi pengiriman**. Isi dokumen koreksi, misalnya `Koreksi Batch TGR 01-B - 2 porsi.`. Kosongkan ID persetujuan saat mengajukan, lalu ikuti **Langkah persetujuan**.
3. Kembali sebagai SPPG. Isi dokumen yang sama persis dan tempel ID request koreksi yang disetujui dari **Pusat persetujuan**. Klik **Ajukan / eksekusi koreksi**.
4. Ulangi penerbitan token dan konfirmasi sekolah seperti langkah 6 untuk revisi itu. Gunakan dokumen koreksi tadi pada tahap evidence.

### 8. Simpan evidence, lalu catat ke blockchain

1. Sebagai SPPG, buka **Pengelolaan bukti**. Pilih pengiriman individual yang sudah dikonfirmasi. Isi identitas baru seperti `Bukti Individual TGR 01`, masukkan dokumen asli pengiriman dan rincian berkas bukti, lalu klik **Validasi dokumen & tandatangani evidence**.
2. Pada **Status evidence**, klik **Anchor individual**. Konfirmasi MetaMask dan tunggu status **Anchored**.
3. Ulangi pembuatan evidence untuk **Batch TGR 01-A** dan **Batch TGR 01-B**, dengan ID bukti dan dokumen masing-masing. Jika memakai skenario koreksi, gunakan dokumen koreksi dan penerimaan terbaru untuk 01-B.
4. Di **Status evidence**, klik **Antrekan batch** untuk kedua bukti sesuai urutan penandatanganan. Setelah keduanya masuk antrean, klik **Tinjau & kirim batch sekarang**, konfirmasi wallet, dan tunggu keduanya **Anchored**.

Gunakan berkas yang sama atau teks persis sama, termasuk huruf besar, spasi, dan baris baru. Anda bisa mendemokan foto sintetis dengan unggahan PNG atau JPEG hingga 1 MiB. Gunakan bukti berbeda untuk jalur individual dan batch.

### 9. Verifikasi independen

1. Buka **Verifikasi independen** sebagai SPPG atau auditor. Isi **Cari nama distribusi**, lalu pilih hasil dan klik **Verifikasi bukti**. Jika nama tidak ditemukan dalam data yang dimuat, salin ID bukti lengkap dari **Status evidence**.
2. Verifikasi ketiga bukti. Untuk jalur individual, lihat metode **individual**. Untuk dua bukti batch, cocokkan **Batch**, **Root**, dan **Transaksi** antara keduanya. Periksa **Leaf** yang berbeda untuk tiap bukti. Referensi bersama menunjukkan kedua bukti dicatat dalam batch yang sama.
3. Gunakan **Ekspor paket proof**. Di **Uji paket proof atau dokumen yang diubah**, uji paket dengan dokumen asli, lalu ulangi dengan salinan yang telah diubah. Dokumen asli harus lolos dan salinan yang berubah harus gagal. Pemeriksaan ini menguji integritas dokumen terhadap blockchain.

### 10. Pembayaran simulasi

1. Sebagai SPPG, buka **Pembayaran simulasi**. Pilih pengiriman yang memenuhi syarat. Pilih **Ajukan / eksekusi otorisasi**, kosongkan ID persetujuan, lalu klik **Proses pembayaran simulasi**.
2. Ikuti **Langkah persetujuan**. Kembali sebagai SPPG, pilih pengiriman yang sama, klik **Pilih persetujuan yang cocok**, dan proses otorisasi. Periksa status **Diotorisasi**.
3. Pilih **Settlement setelah otorisasi**, jalankan sekali, lalu pastikan status **Diselesaikan** di **Kelayakan pembayaran simulasi**. Ulangi pola yang sama untuk setiap pengiriman batch yang ingin diselesaikan. Satu batch evidence tetap dapat mencakup beberapa pembayaran distribusi terpisah.

### 11. Perlihatkan hasil untuk peran lain

- **Vendor**: Login sebagai akun vendor dengan lingkup yang sesuai, lalu periksa pengadaan dan distribusi yang terkait.
- **Auditor**: Buka **Jejak audit**, cari hash transaksi yang tadi disimpan, lalu buka detail event dan blok. Di **Monitor jaringan**, tunjukkan 4 validator QBFT dan 1 observer baca-saja.
- **Peneliti**: Buka **Laboratorium riset**, pilih **Batch penuh**, **Steady-state**, dan **Overload**, lalu bandingkan gas, latensi, dan ukuran batch aktual dari arsip. Jangan jalankan benchmark untuk presentasi ini.
- **Publik**: Dari halaman login, buka **Transparansi publik**. Tunjukkan agregat anggaran dan distribusi simulasi yang tersedia tanpa login.

### Mengatasi masalah dan berhenti

- Jika website terbuka tetapi data gagal dimuat, periksa `docker compose ps`, `docker compose logs --tail 80 backend`, dan `http://127.0.0.1:5283/api/health/ready`.
- Jika wallet tidak cocok, periksa akun aplikasi, akun MetaMask, jaringan, dan izin koneksi situs. Jangan bagikan URL RPC atau private key.
- Jika approval tidak ditemukan, periksa institusi, request, expiry, dan kesamaan semua isian. Jika QR kedaluwarsa, periksa status distribusi sebelum menerbitkan token baru.
- Jika transaksi tertunda, periksa hash dan status sebelum mengirim ulang; jangan mengulangi pembayaran yang sudah selesai.
- Untuk berhenti tanpa menghapus data, jalankan `docker compose stop`. Saat melanjutkan, jalankan `docker compose up -d` dan periksa status transaksi terakhir. Jangan gunakan `docker compose down -v` atau hapus volume.

Panduan MetaMask resmi: https://support.metamask.com/start/getting-started-with-metamask/. Untuk instalasi awal dan pengaturan lanjutan, lihat [README](README.md) dan [panduan MetaMask Edge](METAMASK_EDGE_FIRST_RUN.md).
