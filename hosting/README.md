# Hosting demo pada AWS

Konfigurasi ini menambahkan pintu masuk HTTPS untuk deployment demo terpisah. Tidak mengubah kontrak atau baseline eksperimen. Empat validator dan satu observer tetap berada di jaringan Docker privat pada satu server; deployment ini tidak membuktikan pemisahan institusi secara fisik.

## Konfigurasi server

- Ubuntu 24.04 x86_64; Docker Compose dengan dukungan `include`.
- Kandidat yang diizinkan Free Plan saat persiapan: `c7i-flex.large`, 2 vCPU dan RAM 4 GiB. Kelayakan harus diperiksa kembali untuk setiap akun.
- Disk gp3 terenkripsi 40 GiB. Disk dipertahankan saat instance dihapus; biaya penyimpanan dapat tetap berjalan.
- Security group hanya membuka TCP 80 dan 443. Administrasi menggunakan AWS Systems Manager; tidak membuka SSH, PostgreSQL, atau RPC validator ke internet.
- Role EC2 memakai `AmazonSSMManagedInstanceCore`. Hak transfer source dibatasi ke satu objek S3 privat, dengan HTTPS dan enkripsi at rest.
- Cap validator 512 MiB dan heap 256 MiB tetap mengikuti konfigurasi demo. WSL2 laptop tidak diubah.

`ec2-bootstrap.sh` memasang alat host pada instance baru. Tidak menjalankan benchmark atau menginisialisasi ulang runtime yang ada.

Pada Linux, setelah inisialisasi runtime dan image Besu tersedia, jalankan `sudo bash hosting/runtime-permissions.sh` sebelum menyalakan validator. Skrip menyesuaikan kepemilikan private key node ke pengguna Besu dan mempertahankan mode `0600`; hanya konfigurasi publik dan kode gateway yang dibuat dapat dibaca container. Ini tidak mengubah isi berkas atau key. Jangan menjalankannya terhadap baseline historis.

## Nama domain dan HTTPS

Untuk instalasi **baru** pada server kosong, setelah prasyarat bootstrap tersedia, jalankan dari direktori source. Jangan menjalankan inisialisasi atau deployment lagi pada runtime yang sudah berisi data.

```bash
npm ci --ignore-scripts
npm ci --prefix versions/demo/frontend --ignore-scripts
npm run build:demo
npm run network:init -- --variant=demo --quorum-demo
node hosting/render-compose.cjs
docker compose -f .runtime/demo/compose.hosted.json build backend
docker compose -f .runtime/demo/compose.hosted.json pull bgn pemda inspektorat kemendikdasmen observer gateway postgres
sudo bash hosting/runtime-permissions.sh
docker compose -f .runtime/demo/compose.hosted.json up -d --wait bgn pemda inspektorat kemendikdasmen observer gateway postgres
npm run db:init -- --variant=demo
npm run deploy -- --variant=demo
npm run seed -- --variant=demo --lab-fixtures
docker compose -f .runtime/demo/compose.hosted.json up -d --wait
curl --fail http://127.0.0.1:5283/api/health/ready
```

Daftarkan subdomain pada akun DuckDNS pemilik dan arahkan A record ke IPv4 publik instance. Jangan memasang token DuckDNS dalam source, compose, Git, screenshot, atau log.

Setelah deployment demo lokal di server sehat dan domain benar-benar dikuasai pemilik, jalankan dari direktori aplikasi server:

```bash
node hosting/render-compose.cjs --host=sppg-chain.duckdns.org
docker compose -f .runtime/demo/compose.hosted.json config --quiet
docker compose -f .runtime/demo/compose.hosted.json up -d --wait
curl --fail https://sppg-chain.duckdns.org/api/health/ready
```

Ganti hostname jika nama yang diinginkan tidak tersedia. Renderer mempertahankan konfigurasi jaringan yang dihasilkan pada `.runtime/demo/compose.json`, lalu menambahkan aplikasi dan HTTPS ke berkas terpisah. Ini menghindari konflik resource `include` pada Compose server. Jangan mengedit berkas hasil render secara manual.

Caddy mengelola sertifikat dan redirect HTTPS; DNS dan konektivitas port 80/443 harus benar sebelum sertifikat dapat diterbitkan. Konfigurasi tidak memakai tunnel laptop. Jangan gabungkan konfigurasi hosted dengan `compose.https.yaml`. Untuk build awal tanpa membuka akses publik, jalankan renderer tanpa `--host` lalu build image dan inisialisasi demo menggunakan konfigurasi hasil render tersebut.

Login dan siapkan MetaMask dari URL HTTPS server. Deployment baru memiliki kontrak, akun uji, password acak, dan key tersendiri; akun wallet lokal tidak otomatis cocok. Kredensial hasil seed berada di `.runtime/demo/secrets/` pada server. Jangan menerapkan password presentasi sederhana pada layanan internet.

Pada laptop pemilik, hasil transfer terenkripsi disimpan di `.runtime/aws/cloud-demo-access.json` dan dikecualikan dari Git. Untuk login sebagai SPPG, jalankan dari root repository, lalu tempel clipboard ke kolom kata sandi:

```powershell
node hosting/cloud-account.cjs --role=sppg --copy-password
```

Username-nya `lab.sppg`. Untuk impor wallet cloud ke MetaMask, jalankan perintah terpisah setelah password selesai digunakan:

```powershell
node hosting/cloud-account.cjs --role=sppg --copy-key
```

Ganti peran dengan `bgn`, `pemda`, `inspektorat`, `kemendikdasmen`, `school`, atau `investigator` untuk wallet penandatangan terkait. Akun `vendor`, `auditor`, `research`, dan `public` tersedia untuk penyalinan password saja. Observer tidak diberi key untuk transaksi bisnis. Helper memverifikasi akun terhadap server sebelum menyalin dan tidak mencetak rahasia. Bersihkan clipboard setelah dipakai.

File akses ini hanya ada pada laptop pemilik, bukan pada clone GitHub. Jangan membagikan seluruh file kepada dosen; bagikan hanya kredensial akun uji yang diperlukan melalui saluran pribadi. Jika server dibuat ulang atau password diganti, perbarui handoff privat agar helper tidak memakai binding lama.

## Biaya dan penghentian

Harga komputasi `c7i-flex.large` Sydney yang diperiksa melalui AWS Pricing saat persiapan adalah US$0,11072/jam (US$2,65728/24 jam), belum termasuk disk, IPv4, trafik, serta layanan lain dalam akun. Ini harga berdasarkan pemakaian yang dapat mengurangi kredit, bukan hosting gratis selamanya. Tanggal kedaluwarsa kredit tidak menjamin kredit mencukupi sampai tanggal tersebut.

Hentikan instance lewat EC2 ketika tidak digunakan. Jangan terminate atau menghapus volume tanpa cadangan. Stop menghentikan komputasi tetapi disk tetap berbiaya. IPv4 otomatis dapat berubah setelah stop/start; perbarui DuckDNS bila berubah. Tidak ada Elastic IP atau updater DuckDNS otomatis yang disiapkan tanpa konfigurasi tambahan.

Setelah start ulang instance, buka Session Manager, perbarui DuckDNS jika IP berubah, lalu gunakan runtime yang ada:

```bash
cd /opt/sppg-chain/app
docker compose -f .runtime/demo/compose.hosted.json up -d --wait
curl --fail https://sppg-chain.duckdns.org/api/health/ready
```

Jangan menjalankan `network:init`, `deploy`, atau `down -v` sebagai cara pemulihan konektivitas.

## Status verifikasi

Lihat checkpoint privat `.runtime/aws/checkpoint.json` dan hasil perintah Systems Manager pada `.runtime/aws/`. Resource AWS yang sudah dibuat dan biaya yang berjalan harus dilaporkan meskipun HTTPS belum siap.

Pada deployment awal, 23 pemeriksaan HTTPS/API lulus, termasuk blok kanonik konsisten pada empat validator, observer sinkron tanpa membership voting, login/logout, cookie Secure, dan pembatasan gateway wallet. Pengujian tersebut tidak mengirim transaksi bisnis baru. Uji extension MetaMask dari perangkat dosen dan kestabilan jangka panjang tetap belum dibuktikan oleh pemeriksaan ini.

Sebelum menyatakan siap digunakan, verifikasi instalasi, readiness, DNS, sertifikat, login, gateway wallet, pembatasan RPC, sinkronisasi observer, serta penggunaan memori aktual. Konfigurasi ini bukan pernyataan production readiness.

Sumber: [Free Tier EC2](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-free-tier-usage.html), [Caddy automatic HTTPS](https://caddyserver.com/docs/automatic-https), [DuckDNS](https://www.duckdns.org/).
