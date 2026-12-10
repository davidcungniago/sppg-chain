# Panduan akses HTTPS SPPG-Chain

## Akses semua akun demo AWS

Buka [SPPG-Chain di AWS](https://sppg-chain.duckdns.org). Pilih **Public Dashboard** untuk melihat ringkasan anggaran dan distribusi tanpa login. Gunakan akun dari tabel berikut untuk mencoba ruang kerja sesuai peran.

| Username | Nilai `--role` | Kegunaan | Wallet untuk transaksi |
| --- | --- | --- | --- |
| `lab.sppg` | `sppg` | Registrasi, proposal, pengadaan, distribusi, bukti, dan pembayaran simulasi | Ya |
| `lab.bgn` | `bgn` | Meninjau dan memberikan suara atas pengajuan sebagai BGN | Ya |
| `lab.pemda` | `pemda` | Meninjau dan memberikan suara atas pengajuan sebagai Pemda | Ya |
| `lab.inspektorat` | `inspektorat` | Meninjau dan memberikan suara atas pengajuan sebagai Inspektorat | Ya |
| `lab.kemendikdasmen` | `kemendikdasmen` | Meninjau dan memberikan suara atas pengajuan sebagai Kemendikdasmen | Ya |
| `lab.school` | `school` | Meninjau pengiriman dan menandatangani konfirmasi penerimaan | Ya |
| `lab.investigator` | `investigator` | Pemeriksaan dan pengajuan sengketa sesuai izin | Ya |
| `lab.vendor` | `vendor` | Membaca pengadaan dan distribusi dalam lingkup vendor | Tidak |
| `lab.auditor` | `auditor` | Audit, verifikasi bukti, dan monitor jaringan | Tidak |
| `lab.research` | `research` | Laboratorium riset dan peninjauan arsip eksperimen | Tidak |
| `lab.public` | `public` | Melihat agregat publik | Tidak |

### 1. Login sesuai peran

Di laptop Windows pemilik, buka PowerShell dari folder repo `sppg-chain-demo-equal-vote`. Siapkan Node.js dan dependensi repo (`npm ci` jika belum terpasang). Script membaca berkas akses privat `.runtime/aws/cloud-demo-access.json` yang dibuat saat deployment.

```powershell
node hosting/cloud-account.cjs --role=sppg --copy-password
```

Masukkan username `lab.sppg` di website AWS, lalu tempel password dari clipboard. Untuk akun lain, ganti `sppg` dengan nilai `--role` dari tabel. Misalnya, jalankan `node hosting/cloud-account.cjs --role=pemda --copy-password` untuk login sebagai `lab.pemda`.

Password AWS dibuat acak. Akun dengan username yang sama pada demo laptop memakai kredensial sesuai deployment masing-masing. Untuk dosen, pemilik dapat memberikan link dan kredensial akun demo yang diperlukan melalui saluran pribadi. Simpan berkas akses lengkap di laptop pemilik.

### 2. Impor wallet jika akan menandatangani transaksi

Pasang MetaMask dari sumber resmi. Di PowerShell, salin private key wallet demo cloud sesuai peran setelah selesai menempel password.

```powershell
node hosting/cloud-account.cjs --role=sppg --copy-key
```

1. Di MetaMask, buka pemilih akun lalu pilih **Add account or hardware wallet → Import account → Private key**. Tempel key dan impor akun.
2. Beri nama seperti **SPPG Cloud - SPPG**. Cocokkan alamat publik MetaMask dengan alamat yang ditampilkan script.
3. Ulangi untuk peran penandatangan yang diperlukan, misalnya `--role=bgn` atau `--role=school`. Gunakan wallet demo sintetis dan bersihkan clipboard serta riwayat clipboard setelah impor.

Jalankan opsi salin password dan key secara terpisah karena keduanya memakai clipboard yang sama. Simpan password, private key, dan URL RPC yang disalin dari aplikasi di luar Git, chat publik, dan tangkapan layar.

### 3. Siapkan jaringan dan ganti peran

1. Login di [alamat HTTPS AWS](https://sppg-chain.duckdns.org), buka **Wallet transaksi**, lalu pilih **Siapkan jaringan MetaMask**. Jaringan demo memakai chain ID **20261201**.
2. Pilih akun **SPPG Cloud** yang sesuai di MetaMask, izinkan koneksi ke situs, lalu klik **Hubungkan dan periksa wallet**. Pastikan alamatnya cocok dengan akun aplikasi.
3. Jika MetaMask sudah menyimpan chain ID yang sama untuk demo laptop, buka **Wallet transaksi → Pengaturan lanjutan → Salin RPC untuk MetaMask**. Tambahkan atau ubah RPC di pengaturan jaringan MetaMask, lalu pilih RPC HTTPS cloud sebagai RPC aktif. Ambil URL langsung dari website AWS.
4. Untuk berganti peran, logout lalu login dengan akun berikutnya. Jika akan menandatangani, pilih akun wallet cloud yang cocok dan hubungkan kembali. Pada alur persetujuan, kumpulkan tiga suara setuju dari empat institusi yang berhak menggunakan akun masing-masing.

### 4. Jika akses bermasalah

- **Berkas akses privat tidak ditemukan** — Gunakan laptop pemilik yang menerima berkas tersebut. Untuk clone lain, minta kredensial akun tertentu kepada pemilik melalui saluran pribadi.
- **Login gagal** — Pastikan URL AWS terbuka, username sesuai peran, dan jalankan ulang perintah `--copy-password`. Jika akun dirotasi atau server dideploy ulang, minta berkas akses baru dari pengelola.
- **Wallet berbeda** — Pilih akun **SPPG Cloud** dengan alamat yang sama seperti di kartu **Wallet transaksi**. Periksa akun yang diizinkan terhubung ke situs melalui MetaMask.
- **MetaMask gagal terhubung** — Periksa [kesehatan layanan AWS](https://sppg-chain.duckdns.org/api/health/ready). Jika layanan sehat, pilih RPC HTTPS cloud yang terbaru dan periksa kembali jaringan serta akun yang diizinkan.

Pengelola dapat melihat cara menyalakan kembali server, memperbarui DNS, dan menghentikan biaya komputasi di [panduan hosting AWS](hosting/README.md).

## Alternatif akses sementara dari laptop

Gunakan untuk sesi uji atau presentasi dengan dosen. Jaringan tetap permissioned: empat validator QBFT dan satu observer. Tidak ada perubahan kontrak, membership, database, volume, atau hasil eksperimen historis.

### 1. Nyalakan

Jalankan dari folder demo yang biasa dipakai. Docker Desktop harus aktif dan konfigurasi lokal `.runtime/demo` harus sudah tersedia.

```powershell
docker compose up -d --wait
npm run demo:https -- --build
```

Build diperlukan pada pemakaian pertama setelah perubahan kode HTTPS. Berikutnya cukup `npm run demo:https`. Launcher membaca `compose.yaml`, `compose.override.yaml` jika ada, lalu `compose.https.yaml`, sehingga identitas project lokal tetap digunakan. Launcher tidak membuat ulang validator atau menghapus volume.

Tunggu tulisan `HTTPS ready: https://....trycloudflare.com`. Bagikan alamat tersebut kepada dosen. Laptop, Docker, dan koneksi internet harus tetap menyala; nonaktifkan sleep selama presentasi. Tidak perlu membuka port router atau mengekspos PostgreSQL maupun RPC validator.

### 2. Akses aplikasi dan MetaMask

1. Dosen membuka link HTTPS. Public Dashboard bisa dibuka tanpa login.
2. Untuk alur institusi, bagikan akun demonstrasi secara pribadi. Jangan masukkan password atau private key ke Git, laporan, maupun grup publik.
3. Pasang MetaMask dari sumber resminya dan impor **akun uji** yang sesuai dengan akun aplikasi. Pengambilan key tetap menggunakan skrip `scripts/metamask-account.cjs` pada laptop pemilik; kirim hanya melalui saluran pribadi. Jangan memakai wallet berisi aset nyata.
4. Login pada **alamat HTTPS**, buka **Wallet transaksi**, pilih **Siapkan jaringan MetaMask**, kemudian **Hubungkan dan periksa wallet**. Chain ID tetap `20261201`. RPC dihasilkan otomatis dengan alamat HTTPS ini, bukan `localhost`.
5. Jika jaringan dengan chain ID yang sama sudah ada di MetaMask, perbarui URL RPC melalui **Pengaturan lanjutan → Salin RPC untuk MetaMask**. URL RPC memuat capability; jangan membagikannya secara publik. Persetujuan dan transaksi tetap membutuhkan sesi aplikasi, intent, dan tanda tangan yang sah.

Saat tunnel dibuat ulang, link berubah. Perbarui link web dan RPC MetaMask. Akun wallet tidak perlu dibuat ulang karena tunnel tidak mengubah key atau kontrak.

### 3. Periksa atau hentikan

```powershell
node scripts/demo-https.cjs status
node scripts/https-access-check.cjs
npm run demo:https:stop
```

Perintah stop menutup tunnel dan mengembalikan backend/frontend ke mode lokal. Validator dan database tetap berjalan. Untuk mematikan semuanya setelahnya, gunakan `docker compose stop`. Jangan menggunakan `down -v`.

### Pemecahan masalah tunnel

- Docker gagal dihubungi: buka Docker Desktop dan tunggu engine siap.
- Readiness gagal: periksa `docker compose logs --tail 60 backend`; pastikan jaringan lokal sudah sehat sebelum membuka tunnel. Jangan reset data untuk memperbaiki konektivitas.
- Tunnel gagal: jalankan `docker compose -f compose.yaml -f compose.override.yaml -f compose.https.yaml logs --tail 60 tunnel`. Hilangkan argumen `-f compose.override.yaml` jika berkas tersebut tidak ada. Koneksi keluar TCP 443/7844 dapat dibatasi firewall/proxy.
- MetaMask tidak terhubung: periksa URL RPC HTTPS terbaru, akun aktif, dan koneksi situs. Kecocokan alamat tidak cukup membuktikan RPC sedang tersedia.
- Setelah mengubah kode: ulangi `npm run demo:https -- --build`.
- Jangan mencampur `docker compose up` lokal yang merekreasi aplikasi dengan launcher HTTPS saat presentasi berlangsung. Gunakan launcher untuk mempertahankan konfigurasi origin HTTPS.

### Batas akses dan pengujian tunnel

Link tunnel dapat diakses siapa pun yang memilikinya. Login aplikasi tetap berlaku, tetapi password demo yang mudah ditebak bukan kontrol untuk layanan produksi. Bagikan link hanya selama sesi uji dan hentikan setelah selesai. HTTPS berakhir di Cloudflare, lalu lalu lintas diteruskan ke frontend melalui tunnel; data transit diproses oleh penyedia tunnel.

Origin eksternal diizinkan secara eksplisit tanpa wildcard. Cookie sesi memakai `Secure`, `HttpOnly`, dan `SameSite=Strict`. Gateway wallet tetap memfilter metode RPC serta memerlukan intent untuk pengiriman transaksi. Port database dan validator tetap terikat loopback.

Quick Tunnel tidak menjamin uptime, hostname berubah saat tunnel dibuat ulang, dan bukan hosting permanen. Sumber: [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/). Jangan menambahkan gerbang PIN/email interaktif di depan RPC MetaMask tanpa jalur RPC yang kompatibel; extension tidak bisa melewati login browser tersebut secara otomatis.

Pengujian HTTP otomatis tidak menggantikan uji akhir MetaMask pada perangkat dosen. Tidak ada pengulangan benchmark historis.

### Catatan dependensi saat persiapan

Audit runtime tanggal 8 Desember 2026 mencatat dua entri high (`ethers` dan dependensi transitif `ws`), keduanya terkait [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr). Lockfile memasang `ws` 8.21.0; advisory menyebut perbaikan pada 8.23.0. Serangan memerlukan koneksi WebSocket untuk membanjiri respons pong. Akses yang disiapkan di sini memakai server HTTP statis dan `JsonRpcProvider` melalui HTTP, tanpa server WebSocket atau proxy upgrade. Jalur tersebut tidak menyediakan transport yang diperlukan advisory ini, tetapi temuan dependensi tetap terbuka dan bukan dinyatakan sudah ditambal. Dependensi dan lockfile historis tidak diubah.

Build juga menampilkan temuan pada paket pengembangan. Vite dev server dan Hardhat tidak dipublikasikan oleh tunnel ini. Hasil audit bukan jaminan keamanan menyeluruh; tinjau ulang dependensi sebelum hosting permanen.

### Hasil verifikasi implementasi tunnel — 8 Desember 2026

- Docker image berhasil dibangun; kompilasi TypeScript backend dan build frontend berhasil.
- 20 pemeriksaan HTTP HTTPS lulus, termasuk login/logout, flag cookie, identitas chain, CORS extension, capability tidak sah, dan metode RPC terlarang. Bukti lokal: `.runtime/demo/https-validation.json`.
- Halaman login dan Public Dashboard berhasil dimuat melalui browser pada URL eksternal. Respons `/api/me` 401 sebelum login merupakan perilaku yang diharapkan.
- Stop dan start ulang tunnel berhasil. Mode lokal kembali menggunakan RPC loopback; host yang tidak diizinkan ditolak. URL baru diperoleh setelah start ulang.
- Sepuluh container berjalan; sembilan layanan aplikasi/jaringan sehat dan container tunnel berjalan. Snapshot Docker melaporkan `OOMKilled=false` untuk seluruh container saat pemeriksaan; ini bukan bukti stabilitas jangka panjang. Bukti lokal: `.runtime/demo/https-resource-check.json`.
- Pemindaian pola pada 1.353 berkas tidak menemukan kecocokan. Direktori runtime privat dikecualikan; hasil ini bukan jaminan tidak ada seluruh kemungkinan data sensitif.
- Tidak ada transaksi blockchain baru dari pengujian akses ini. Tidak ada perubahan Git pada `versions/historical` maupun `research`. Akun MetaMask pada perangkat dosen belum diuji langsung.
