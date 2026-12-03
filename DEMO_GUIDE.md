# Demo Guide

Ikuti README.md untuk clean install. Acceptance dijalankan dari versions/demo: `node tools/acceptance.cjs`, kemudian `node tools/demo-security.cjs` dan `node tools/demo-independent.cjs`. Journal `.runtime/acceptance` mempertahankan receipt; jangan hapus atau replay transaksi. Langkah bindPayment merupakan konfigurasi deployment berapproval, bukan endpoint pengguna umum. Frontend:5283; backend:3215. Bukti baru tidak menjadi bagian benchmark historis.


## Password presentasi lokal

Jalankan `npm run demo:passwords` dari root setelah PostgreSQL demo aktif dan akun sintetis sudah di-seed. Perintah ini khusus runtime demo chain ID 20261201. Password menjadi bagian username setelah `lab.`: misalnya `lab.inspektorat` memakai `inspektorat`, `lab.school` memakai `school`.

Perintah memeriksa 11 akun dan peran sebelum memperbarui hash secara atomik, mencabut sesi lama, serta menyimpan backup hash lokal di `.runtime/demo/secrets/credential-backups`. Jangan commit, unggah, atau bagikan folder secret. Gunakan password pendek hanya pada demo sintetis dengan endpoint localhost. Kebijakan password normal tetap minimal 12 karakter. Ini tidak mengubah wallet atau memberikan wewenang tanda tangan institusi lain.

File kredensial hasil reset adalah `.runtime/demo/secrets/demo-presentation-users.json`; file `users-new-*.json` lama tetap dipertahankan sebagai arsip dan tidak mewakili password baru setelah reset berhasil. Setelah reset, login kembali pada setiap sesi yang digunakan. Jangan menjalankan seed atau deploy untuk sekadar mengganti password.
