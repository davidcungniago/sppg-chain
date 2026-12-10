# Akses HTTPS sementara dari laptop

Gunakan untuk sesi uji atau presentasi dengan dosen. Jaringan tetap permissioned: empat validator QBFT dan satu observer. Tidak ada perubahan kontrak, membership, database, volume, atau hasil eksperimen historis.

## 1. Nyalakan

Jalankan dari folder demo yang biasa dipakai. Docker Desktop harus aktif dan konfigurasi lokal `.runtime/demo` harus sudah tersedia.

```powershell
docker compose up -d --wait
npm run demo:https -- --build
```

Build diperlukan pada pemakaian pertama setelah perubahan kode HTTPS. Berikutnya cukup `npm run demo:https`. Launcher membaca `compose.yaml`, `compose.override.yaml` jika ada, lalu `compose.https.yaml`, sehingga identitas project lokal tetap digunakan. Launcher tidak membuat ulang validator atau menghapus volume.

Tunggu tulisan `HTTPS ready: https://....trycloudflare.com`. Bagikan alamat tersebut kepada dosen. Laptop, Docker, dan koneksi internet harus tetap menyala; nonaktifkan sleep selama presentasi. Tidak perlu membuka port router atau mengekspos PostgreSQL maupun RPC validator.

## 2. Akses aplikasi dan MetaMask

1. Dosen membuka link HTTPS. Public Dashboard bisa dibuka tanpa login.
2. Untuk alur institusi, bagikan akun demonstrasi secara pribadi. Jangan masukkan password atau private key ke Git, laporan, maupun grup publik.
3. Pasang MetaMask dari sumber resminya dan impor **akun uji** yang sesuai dengan akun aplikasi. Pengambilan key tetap menggunakan skrip `scripts/metamask-account.cjs` pada laptop pemilik; kirim hanya melalui saluran pribadi. Jangan memakai wallet berisi aset nyata.
4. Login pada **alamat HTTPS**, buka **Wallet transaksi**, pilih **Siapkan jaringan MetaMask**, kemudian **Hubungkan dan periksa wallet**. Chain ID tetap `20261201`. RPC dihasilkan otomatis dengan alamat HTTPS ini, bukan `localhost`.
5. Jika jaringan dengan chain ID yang sama sudah ada di MetaMask, perbarui URL RPC melalui **Pengaturan lanjutan → Salin RPC untuk MetaMask**. URL RPC memuat capability; jangan membagikannya secara publik. Persetujuan dan transaksi tetap membutuhkan sesi aplikasi, intent, dan tanda tangan yang sah.

Saat tunnel dibuat ulang, link berubah. Perbarui link web dan RPC MetaMask. Akun wallet tidak perlu dibuat ulang karena tunnel tidak mengubah key atau kontrak.

## 3. Periksa atau hentikan

```powershell
node scripts/demo-https.cjs status
node scripts/https-access-check.cjs
npm run demo:https:stop
```

Perintah stop menutup tunnel dan mengembalikan backend/frontend ke mode lokal. Validator dan database tetap berjalan. Untuk mematikan semuanya setelahnya, gunakan `docker compose stop`. Jangan menggunakan `down -v`.

## Pemecahan masalah

- Docker gagal dihubungi: buka Docker Desktop dan tunggu engine siap.
- Readiness gagal: periksa `docker compose logs --tail 60 backend`; pastikan jaringan lokal sudah sehat sebelum membuka tunnel. Jangan reset data untuk memperbaiki konektivitas.
- Tunnel gagal: jalankan `docker compose -f compose.yaml -f compose.override.yaml -f compose.https.yaml logs --tail 60 tunnel`. Hilangkan argumen `-f compose.override.yaml` jika berkas tersebut tidak ada. Koneksi keluar TCP 443/7844 dapat dibatasi firewall/proxy.
- MetaMask tidak terhubung: periksa URL RPC HTTPS terbaru, akun aktif, dan koneksi situs. Kecocokan alamat tidak cukup membuktikan RPC sedang tersedia.
- Setelah mengubah kode: ulangi `npm run demo:https -- --build`.
- Jangan mencampur `docker compose up` lokal yang merekreasi aplikasi dengan launcher HTTPS saat presentasi berlangsung. Gunakan launcher untuk mempertahankan konfigurasi origin HTTPS.

## Batas akses dan pengujian

Link tunnel dapat diakses siapa pun yang memilikinya. Login aplikasi tetap berlaku, tetapi password demo yang mudah ditebak bukan kontrol untuk layanan produksi. Bagikan link hanya selama sesi uji dan hentikan setelah selesai. HTTPS berakhir di Cloudflare, lalu lalu lintas diteruskan ke frontend melalui tunnel; data transit diproses oleh penyedia tunnel.

Origin eksternal diizinkan secara eksplisit tanpa wildcard. Cookie sesi memakai `Secure`, `HttpOnly`, dan `SameSite=Strict`. Gateway wallet tetap memfilter metode RPC serta memerlukan intent untuk pengiriman transaksi. Port database dan validator tetap terikat loopback.

Quick Tunnel tidak menjamin uptime, hostname berubah saat tunnel dibuat ulang, dan bukan hosting permanen. Sumber: [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/). Jangan menambahkan gerbang PIN/email interaktif di depan RPC MetaMask tanpa jalur RPC yang kompatibel; extension tidak bisa melewati login browser tersebut secara otomatis.

Pengujian HTTP otomatis tidak menggantikan uji akhir MetaMask pada perangkat dosen. Tidak ada pengulangan benchmark historis.

## Catatan dependensi saat persiapan

Audit runtime tanggal 8 Desember 2026 mencatat dua entri high (`ethers` dan dependensi transitif `ws`), keduanya terkait [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr). Lockfile memasang `ws` 8.21.0; advisory menyebut perbaikan pada 8.23.0. Serangan memerlukan koneksi WebSocket untuk membanjiri respons pong. Akses yang disiapkan di sini memakai server HTTP statis dan `JsonRpcProvider` melalui HTTP, tanpa server WebSocket atau proxy upgrade. Jalur tersebut tidak menyediakan transport yang diperlukan advisory ini, tetapi temuan dependensi tetap terbuka dan bukan dinyatakan sudah ditambal. Dependensi dan lockfile historis tidak diubah.

Build juga menampilkan temuan pada paket pengembangan. Vite dev server dan Hardhat tidak dipublikasikan oleh tunnel ini. Hasil audit bukan jaminan keamanan menyeluruh; tinjau ulang dependensi sebelum hosting permanen.

## Hasil verifikasi implementasi — 8 Desember 2026

- Docker image berhasil dibangun; kompilasi TypeScript backend dan build frontend berhasil.
- 20 pemeriksaan HTTP HTTPS lulus, termasuk login/logout, flag cookie, identitas chain, CORS extension, capability tidak sah, dan metode RPC terlarang. Bukti lokal: `.runtime/demo/https-validation.json`.
- Halaman login dan Public Dashboard berhasil dimuat melalui browser pada URL eksternal. Respons `/api/me` 401 sebelum login merupakan perilaku yang diharapkan.
- Stop dan start ulang tunnel berhasil. Mode lokal kembali menggunakan RPC loopback; host yang tidak diizinkan ditolak. URL baru diperoleh setelah start ulang.
- Sepuluh container berjalan; sembilan layanan aplikasi/jaringan sehat dan container tunnel berjalan. Snapshot Docker melaporkan `OOMKilled=false` untuk seluruh container saat pemeriksaan; ini bukan bukti stabilitas jangka panjang. Bukti lokal: `.runtime/demo/https-resource-check.json`.
- Pemindaian pola pada 1.353 berkas tidak menemukan kecocokan. Direktori runtime privat dikecualikan; hasil ini bukan jaminan tidak ada seluruh kemungkinan data sensitif.
- Tidak ada transaksi blockchain baru dari pengujian akses ini. Tidak ada perubahan Git pada `versions/historical` maupun `research`. Akun MetaMask pada perangkat dosen belum diuji langsung.
