# SPPG-Chain

SPPG-Chain adalah prototipe akademik untuk menelusuri dan mengaudit distribusi Makan Bergizi Gratis (MBG) dengan data sintetis. Versi demo menyediakan alur registrasi lembaga, proposal, pengadaan, distribusi, penerimaan sekolah, pencatatan bukti, dan pembayaran simulasi.

## Menjelajahi aplikasi

- Pilih **Transparansi publik** di halaman awal untuk melihat ringkasan agregat tanpa akun. Pengguna institusi mengisi **Nama pengguna** dan **Kata sandi**, lalu memilih **Masuk**.
- Menu ruang kerja mengikuti peran dan lingkup akun. Operator SPPG mengelola pengajuan dan distribusi, institusi meninjau pengajuan di **Pusat persetujuan**, dan sekolah menandatangani penerimaan melalui **Penerimaan & QR**.
- **Wallet transaksi** digunakan untuk menyiapkan jaringan MetaMask dan memeriksa kecocokan akun. Semua jenis pengajuan pada deployment equal-vote memerlukan persetujuan minimal tiga dari empat institusi, yaitu BGN, Pemda, Inspektorat, dan Kemendikdasmen.
- Auditor dapat menelusuri **Jejak audit**, memeriksa bukti dan melihat kondisi jaringan. Akun peneliti dapat membuka arsip eksperimen di **Laboratorium riset**.

[Panduan langkah demi langkah](PANDUAN_PENGGUNA_LENGKAP.md) ? [Akun dan peran](#akun-dan-peran) · [MetaMask](#memasang-metamask-di-microsoft-edge) · [Panduan fitur](#panduan-fitur) · [Persiapan presentasi](#persiapan-presentasi) · [Verifikasi dan reproduksi](#verifikasi-dan-reproduksi)

## Menjalankan demo lokal

Untuk akses dosen melalui HTTPS dari laptop, ikuti [Panduan HTTPS sementara](HTTPS_DEMO_GUIDE.md). Setelah demo lokal sehat, jalankan `npm run demo:https -- --build`. Laptop dan Docker harus tetap menyala selama link digunakan.

Untuk deployment demo terpisah di AWS dengan DuckDNS dan HTTPS, ikuti [Panduan hosting server](hosting/README.md). Data, akun, dan key cloud terpisah dari runtime lokal.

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

Instalasi ini membuat runtime, identitas, dan deployment demo terisolasi. File `compose.override.yaml` menetapkan nama proyek Docker yang sesuai dengan runtime kuorum. Akun hasil seed berada di `.runtime/demo/secrets/users-new-*.json`. Pengelola dapat menjalankan `npm run demo:passwords` sekali untuk menerapkan [password presentasi lokal](#akun-dan-peran). Simpan `.runtime` secara lokal.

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

Arsip Phase 10 mencakup 45 run, 15 kelompok perbandingan berpasangan, dan 15.750 record terukur. Pada workload batch penuh Group A, gas per record turun dari 306.300,51 untuk pencatatan individual menjadi 264.003,80 pada batch 10 dan 254.514,16 pada batch 30. Hasil bergantung pada workload. Lihat [laporan Phase 10](research/phase-10-report/) dan [cara mereproduksi analisis](#verifikasi-dan-reproduksi).

## Alur bisnis dan istilah

Urutan alur bisnis demo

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

Pada deployment equal-vote, setiap jenis pengajuan dapat dijalankan setelah tiga institusi berbeda dari BGN, Pemda, Inspektorat, dan Kemendikdasmen memberi persetujuan. Satu penolakan tetap membuka kesempatan bagi tiga institusi lain untuk menyetujui; dua penolakan menutup pengajuan. Deployment lama dapat memiliki kebijakan berbeda. **Pusat persetujuan** menampilkan daftar institusi dan jumlah minimum. Secara terpisah, empat validator menjalankan konsensus QBFT dan observer membaca ledger tanpa voting.

## Akun dan peran

Berikut akun presentasi lokal **jika pengelola telah menerapkan password presentasi dan belum menggantinya**. Ini bukan kredensial produksi atau password MetaMask.

| Username | Password presentasi lokal | Pekerjaan utama | Wallet untuk alur panduan |
|---|---|---|---|
| `lab.sppg` | `sppg` | Operator: registrasi, proposal, pengadaan, distribusi, evidence, pembayaran | SPPG |
| `lab.bgn` | `bgn` | Meninjau dan menyetujui/menolak pengajuan BGN | BGN |
| `lab.pemda` | `pemda` | Meninjau dan menyetujui/menolak pengajuan Pemda | Pemda |
| `lab.inspektorat` | `inspektorat` | Meninjau dan menyetujui/menolak pengajuan Inspektorat | Inspektorat |
| `lab.kemendikdasmen` | `kemendikdasmen` | Meninjau registrasi dan proposal sesuai kuorum deployment | Kemendikdasmen |
| `lab.vendor` | `vendor` | Membaca pengadaan/distribusi dalam lingkup yang diizinkan | Tidak perlu untuk alur baca |
| `lab.school` | `school` | Meninjau pengiriman dan menandatangani penerimaan sekolah | School |
| `lab.auditor` | `auditor` | Membaca audit, memverifikasi bukti, memantau jaringan | Tidak perlu; baca-saja |
| `lab.investigator` | `investigator` | Pemeriksaan dan pengajuan sengketa yang diizinkan | Investigator untuk mutasi |
| `lab.research` | `research` | Research Lab, verifikasi, audit, dan monitor jaringan | Tidak perlu untuk membaca |
| `lab.public` | `public` | Agregat publik yang diizinkan | Tidak perlu |

1. Isi **Nama pengguna** dan **Kata sandi** di halaman login.
2. Klik **Masuk** pada panel **Masuk ke ruang kerja**.
3. Periksa peran/institusi di bagian atas dan menu sidebar.
4. Menu berbeda menurut izin. Menu yang tidak muncul bukan berarti perlu memaksa URL/API.
5. Untuk berganti peran, klik ikon **Keluar**, lalu login akun berikutnya.

Pengunjung dapat membuka **Transparansi publik** tanpa login. Auditor tidak boleh melakukan mutasi; investigator adalah peran terpisah.

Jika password di tabel tidak berlaku, tanyakan pengelola. Pengelola dapat menjalankan `npm run demo:passwords` secara sadar pada runtime demo untuk menerapkan password pendek. Perintah itu mencabut sesi lama; **jangan menjalankannya setiap kali membuka aplikasi**. Jangan membuka file secrets saat presentasi.

Reset memeriksa 11 akun, mencabut sesi lama, dan menyimpan backup hash di `.runtime/demo/secrets/credential-backups`. Gunakan file terbaru `.runtime/demo/secrets/demo-presentation-users.json` setelah reset dan simpan kredensial secara lokal.

## Memasang MetaMask di Microsoft Edge

Langkah ini hanya sekali per profil browser. Jika sudah terpasang dan wallet sudah dibuat, lanjutkan ke [Menghubungkan MetaMask](#menghubungkan-metamask).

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
3. Ulangi untuk `bgn`, `pemda`, `inspektorat`, `kemendikdasmen`, dan `school` dengan mengganti nilai `--role`. Jangan bagikan private key atau recovery phrase.
4. Login sebagai SPPG, buka **Wallet transaksi**, klik **Siapkan jaringan MetaMask**, lalu konfirmasi jaringan **SPPG Chain Demo** dengan chain ID **20261201**.
5. Pilih akun SPPG di MetaMask, klik **Hubungkan dan periksa wallet**, dan pastikan status cocok. Saat berganti peran, logout/login, pilih akun MetaMask yang sesuai, dan beri izin koneksi akun tersebut ke situs.
6. Jika jaringan tersimpan masih mengarah ke runtime lama, pilih **Salin RPC untuk MetaMask** pada pengaturan lanjutan panel wallet. Perbarui RPC jaringan di MetaMask secara privat karena URL memuat kredensial transport lokal.
7. Baca permintaan MetaMask dan tunggu konfirmasi transaksi di website. Login aplikasi dan tanda tangan wallet adalah dua langkah berbeda. Tidak perlu membeli ETH.

Dialog **Transaksi berhasil dikonfirmasi** muncul setelah receipt sukses terverifikasi. Jika hasil belum pasti, gunakan **Periksa / kirim ulang transaksi yang sama** untuk memeriksa pengiriman sebelumnya.

### Registrasi lembaga

1. Login SPPG dan buka **Registrasi**. Gunakan lembaga aktif yang sudah tersedia jika sesuai.
2. Untuk lembaga baru, isi identitas unik dan pilih jenis SPPG, vendor, atau sekolah. Klik **Ajukan persetujuan registrasi** dan konfirmasi wallet.
3. Ikuti langkah **Pusat persetujuan** di bawah hingga jumlah persetujuan minimum tercapai.
4. Kembali sebagai SPPG, isi identitas dan jenis yang sama pada **Eksekusi setelah disetujui**, pilih persetujuan yang cocok, lalu klik **Eksekusi registrasi**.

### Pusat persetujuan

1. Login sebagai salah satu institusi yang berwenang, hubungkan wallet institusi tersebut, dan buka **Pusat persetujuan**.
2. Cari pengajuan yang benar, buka rinciannya, periksa isi dan masa berlakunya, lalu klik **Setujui** dan tanda tangani di MetaMask.
3. Ulangi pada pengajuan yang sama dengan akun dan wallet institusi lain hingga kuorum terpenuhi.
4. Kembali ke SPPG untuk menjalankan tindakan yang telah disetujui. Setelah kuorum terpenuhi, operator tetap perlu menjalankan eksekusi.

Untuk tindakan lain, ikuti daftar institusi dan jumlah minimum pada pengajuan terkait.

### Proposal proyek

1. Login SPPG, buka **Proposal proyek**, lalu isi **Nama proposal**, **Tujuan dan rincian kegiatan**, serta **Anggaran yang diajukan** dalam bilangan bulat positif. ID dan digest dibuat otomatis.
2. Klik **Buat proposal proyek**, konfirmasi MetaMask, lalu pilih **Ajukan persetujuan institusi**.
3. Penuhi jumlah minimum melalui **Pusat persetujuan**.
4. Login kembali sebagai SPPG dan klik **Aktifkan proposal yang disetujui**. Tunggu konfirmasi dan periksa statusnya.

Proposal lama dapat tampil dengan ringkasan anggaran dan status jika rincian deskriptif belum tersedia. Pada proposal baru, backend mencocokkan metadata off-chain dengan digest on-chain.

### Pengadaan

1. Login SPPG dan buka **Pengadaan**. Pastikan vendor aktif dan anggaran cukup. Gunakan **Beri nama** atau **Ubah nama** untuk menyimpan nama vendor di database; ID blockchain tetap tersedia.
2. Isi identitas pengadaan unik, vendor, jumlah, harga per unit, dan **Referensi dokumen pengadaan**. Untuk latihan, teks seperti `dokumen-latihan-001` dapat dimasukkan dan akan diubah menjadi identifier; teks ini bukan hash file yang diunggah.
3. Biarkan ID persetujuan kosong, klik **Ajukan / eksekusi pengadaan**, dan konfirmasi wallet. Catat semua isian.
4. Lakukan persetujuan institusi pada request pengadaan yang sama.
5. Kembali ke SPPG, isi ulang seluruh field dengan nilai yang sama, klik **Pilih persetujuan yang cocok**, lalu **Ajukan / eksekusi pengadaan**. Periksa hasilnya di daftar pengadaan.

### Distribusi dan penerimaan sekolah

1. Sebagai SPPG, buka **Distribusi** dan isi ID distribusi baru, pengadaan, sekolah tujuan, dan jumlah yang tidak melebihi sisa pengadaan.
2. Unggah dokumen sintetis atau isi teks bukti. Simpan dokumen yang sama untuk tahap evidence. Klik **Catat distribusi melalui wallet** dan tunggu konfirmasi.
3. Buka **Penerimaan & QR**, pilih distribusi, dan klik **Terbitkan token QR**. Gunakan waktu kedaluwarsa yang ditampilkan setelah token diterbitkan. Konfigurasi Compose menetapkan default 24 jam.
4. Login sebagai sekolah tujuan dan hubungkan wallet sekolah. Buka **Penerimaan & QR**, pindai QR atau tempel token lengkap.
5. Periksa sekolah, distribusi, dan jumlah diterima. Klik **Validasi token & tandatangani penerimaan**, tanda tangani di MetaMask, lalu tunggu konfirmasi. Token saja tidak menggantikan otorisasi sekolah.

### Evidence dan individual anchoring

1. Login SPPG, buka **Pengelolaan bukti**, dan pilih distribusi yang sudah dikonfirmasi sekolah.
2. Isi identitas evidence baru, unggah dokumen yang sama persis dengan dokumen distribusi. Isi rincian bukti.
3. Klik **Validasi dokumen & tandatangani evidence** dan tanda tangani di MetaMask. Status tersimpan berarti belum terjangkar.
4. Pada **Status evidence**, klik **Anchor individual**, konfirmasi MetaMask, dan tunggu status **Anchored**.

Dokumen dapat berupa TXT UTF-8, PNG, atau JPEG sintetis hingga 1 MiB. Gambar maksimal 4 megapiksel dengan sisi maksimum 4096 piksel. PNG menggunakan format 8-bit non-interlaced grayscale, RGB, atau RGBA. Jangan gunakan foto siswa asli.

### Merkle batching

1. Siapkan distribusi dan evidence baru yang belum digunakan untuk individual anchoring; konfirmasi setiap distribusi oleh sekolah.
2. Untuk beberapa bukti, tanda tangani lalu antrekan mulai dari bukti pertama. Aplikasi menentukan urutan penandatanganan secara otomatis.
3. Klik **Antrekan batch** sesuai urutan record, lalu **Tinjau & kirim batch sekarang**.
4. Konfirmasi di MetaMask dan tunggu semua record berstatus **Anchored**. Maksimum 30 record per batch. Jika batch gagal, periksa error dan status sebelum mencoba ulang.

### Verifikasi independen

1. Login sebagai SPPG, auditor, atau research, lalu buka **Verifikasi independen**.
2. Tempel evidence ID lengkap dan klik **Verifikasi bukti**. Periksa metode, digest, referensi blockchain, dan hasilnya.
3. Pilih **Ekspor paket proof** jika diperlukan. Pada **Uji paket proof atau dokumen yang diubah**, masukkan paket dan dokumen untuk menguji integritas.

Verifikasi menunjukkan kecocokan bukti dengan komitmen blockchain; hal itu tidak membuktikan pengiriman fisik benar terjadi.

### Pembayaran simulasi

1. Sebagai SPPG, buka **Pembayaran simulasi**. Pastikan penerimaan sekolah valid, evidence terjangkar, tidak ada sengketa, dan anggaran cukup.
2. Pilih distribusi dan tindakan **Ajukan / eksekusi otorisasi**. Biarkan ID approval kosong, lalu klik **Proses pembayaran simulasi**.
3. Institusi yang diminta menyetujui request melalui Pusat persetujuan. Kembali sebagai SPPG, pilih distribusi dan approval yang cocok, lalu proses otorisasi.
4. Setelah status diotorisasi, pilih **Settlement setelah otorisasi**, proses sekali, dan tunggu status diselesaikan. Ini pembukuan simulasi, bukan transfer uang.

### Sengketa dan koreksi

1. Sebagai SPPG, sekolah, atau investigator yang berwenang, buka **Distribusi > Sengketa & koreksi pengiriman**. Pilih distribusi, isi alasan, dan klik **Ajukan sengketa**.
2. Untuk koreksi, SPPG mengisi distribusi dan dokumen koreksi, mengajukan approval, lalu mengeksekusi koreksi dengan payload dan approval yang sama setelah disetujui.
3. Revisi memerlukan konfirmasi sekolah dan evidence baru. Auditor hanya memiliki akses baca.

### Audit dan monitor jaringan

1. Login sebagai auditor atau research dan buka **Jejak audit**. Gunakan filter dan pencarian untuk melihat aktivitas, hash transaksi, dan block.
2. Buka **Monitor jaringan** untuk melihat empat validator, ketersediaan, tinggi block, dan konsistensi jaringan. Observer adalah node baca-saja, bukan validator kelima.

### Research Lab dan transparansi publik

1. Login `lab.research` dan buka **Laboratorium riset**. Pilih workload batch penuh, steady-state, atau overload untuk melihat hasil penelitian yang sudah diarsipkan.
2. Gunakan ekspor yang tersedia bila diperlukan. Mencatat metadata tidak otomatis menjalankan benchmark. Hasil arsip berbeda dari kondisi jaringan saat ini.
3. Dari halaman login, pilih **Transparansi publik** untuk melihat agregat yang diizinkan tanpa login.

## Mengatasi masalah

- Jika wallet tidak cocok, periksa akun aplikasi, akun MetaMask, jaringan, dan izin koneksi situs. Jangan bagikan URL RPC atau private key.
- Jika approval tidak ditemukan, periksa institusi, request, expiry, dan kesamaan semua isian. Jika QR kedaluwarsa, periksa status distribusi sebelum menerbitkan token baru.
- Jika transaksi tertunda, periksa hash dan status sebelum mengirim ulang; jangan mengulangi pembayaran yang sudah selesai.

## Persiapan presentasi

- Jalankan `node scripts/presentation-preflight.cjs` ketika layanan siap untuk memeriksa peran, jaringan, arsip riset, agregat publik, dan proof yang sudah tercatat. Pemeriksaan tidak membuat transaksi blockchain baru. Hasil lokal tersimpan di `.runtime/presentation/rehearsal/preflight.json`.
- Gunakan distribusi dan evidence berbeda untuk menunjukkan individual anchoring dan Merkle batching. Pada batch, tampilkan root Merkle, proof tiap record, dan hash transaksi bersama. Saat membuat transaksi baru, gunakan identitas unik dan periksa status sebelumnya.
- Pilih **Pindai QR dengan kamera**, beri izin melalui browser, uji pembacaan kode, lalu tutup kamera dan pastikan indikator kamera padam. Pemindai memakai decoder lokal ketika BarcodeDetector tidak tersedia. Jika kamera tidak dapat digunakan, masukkan token secara manual.
- Uji perpindahan akun, koneksi wallet, dan kamera pada perangkat presentasi. Cakupan pengujian terdahulu tersedia di [riwayat validasi demo](PRESENTATION_VALIDATION.md).

## Verifikasi dan reproduksi

Untuk acceptance pada runtime demo yang sudah siap, jalankan dari folder `versions/demo`: `node tools/acceptance.cjs`, `node tools/demo-security.cjs`, lalu `node tools/demo-independent.cjs`. Pertahankan jurnal `.runtime/acceptance` untuk memeriksa receipt sebelum melanjutkan. Binding pembayaran merupakan konfigurasi deployment yang memerlukan approval.

Untuk pengujian kontrak, jalankan `npm run test:demo` dan `npm run test:historical` setelah `npm ci` di root. Untuk analisis historis offline, siapkan Python 3.12, buat virtualenv, pasang `requirements-analysis.txt`, lalu jalankan `python scripts/repository.py analysis` dari root. Data, protokol, dan hasil eksperimen tersedia di [arsip penelitian](research/).

## Batasan

Prototipe memakai node pada satu host. Adaptasi AF3, QBFT, dan persetujuan EIP-712 masih memerlukan persetujuan akademik. Eksperimen mencakup lima blok berpasangan per konfigurasi dan tidak menetapkan signifikansi pada taraf 5%. Pengukuran throughput serial tidak menetapkan kapasitas maksimum jaringan. Demo menggunakan bukti sintetis dan pembukuan simulasi.

## Dokumen pendukung

- [Riwayat validasi demo dan pemulihan startup](PRESENTATION_VALIDATION.md)
- [Keamanan](SECURITY.md), [atribusi ilustrasi](THIRD_PARTY_NOTICES.md#atribusi-aset-ilustrasi-dan-logo), dan [lisensi dependensi](THIRD_PARTY_NOTICES.md)

Source aplikasi berada di `versions/demo` dan `versions/historical`. Runner eksperimen asli berada di `research/frozen-main-source`. Laporan tersedia di `research`, sedangkan spesifikasi dan artefak verifikasi tersedia di `evidence`. Ketentuan atribusi aset dan status lisensi proyek tercantum pada dokumen pendukung.
