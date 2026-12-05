# Pemulihan startup Docker demo

Pemeriksaan 5 Desember 2026 menemukan `CHECKPOINT_BLOCK_MISMATCH`, bukan bukti kehabisan RAM. Database menyimpan hash checkpoint block 49375 yang berbeda dari hash canonical saat pemeriksaan. Lima node sepakat pada hash canonical. Penyebab perubahan hash block belum ditetapkan; jangan mengasumsikan semua restart akan mengalami kasus yang sama.

## Hasil pemulihan aktual

- Sebelum perubahan checkpoint: backup PostgreSQL dibuat di `.runtime/startup-recovery/` dan log kegagalan dipertahankan. Backup bersifat privat, jangan commit.
- 180 block yang berisi event historis diperiksa di lima node: cocok.
- 177 receipt bisnis diperiksa di lima node terhadap receipt tersimpan: cocok.
- Bytecode deployment diperiksa di lima node terhadap manifest: cocok.
- Checkpoint yang berbeda tidak berisi event kontrak aplikasi, dan event tersimpan terakhir berada pada block 48036.
- Hanya hash checkpoint sinkronisasi demo diperbarui; tidak ada transaksi bisnis yang dikirim ulang.
- Setelah rebuild: web `http://127.0.0.1:5283/` dan `/api/health/ready` merespons HTTP 200.

## Perbaikan startup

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

## Jika checkpoint kembali berbeda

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

## Resource dan batas pengamatan

WSL efektif sekitar 2908 MiB, dengan limit konfigurasi 3 GB tetap dipertahankan. Pagefile Windows aktif: alokasi 7936 MB, penggunaan saat sampel 168 MB. Sampel RAM fisik tersedia sekitar 3,28 GiB setelah pemulihan. Sampel akhir Docker: backend 76 MiB, frontend 19,27 MiB, PostgreSQL 19,28 MiB, gateway 10,2 MiB; masing-masing node Besu sekitar 297–333 MiB working set. Working set Docker tidak sama dengan total cgroup memory. BGN memiliki `memory.current` 353071104 byte pada sampel terpisah, dengan counter oom/oom_kill nol. Sampel tidak membuktikan stabilitas jangka panjang.

Limit container, heap, WSL, consensus, dan jumlah node tidak dikurangi. Tidak ada klaim peningkatan performa atau penghematan RAM dari perbandingan sampel dengan process age berbeda. Hindari server npm ganda di luar Compose. Jangan menjalankan dua network sekaligus atau menghapus volume untuk mempercepat startup.

Validasi meliputi Compose config, syntax launcher/helper, build TypeScript/frontend di Docker, backend smoke suite, dan HTTP readiness aktual. Benchmark historis tidak dijalankan ulang.
