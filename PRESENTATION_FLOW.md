# Alur Presentasi SPPG-Chain

Semua data, saldo, institusi, dan dokumen adalah simulasi akademik. Versi demo ini terpisah dari baseline eksperimen empat validator. Jangan menjalankan benchmark atau menghapus volume untuk presentasi.

## Persiapan

1. Nyalakan Docker Desktop; jalankan `docker compose up -d` di root. Setelah perubahan source frontend, gunakan `docker compose up -d --build` untuk memperbarui image.
2. Periksa `docker compose ps`, lalu `http://127.0.0.1:5283/api/health/ready`. Respons harus menyatakan database dan blockchain siap.
3. Siapkan akun demo dan wallet EVM sintetis yang sesuai. Login tidak memberikan hak menandatangani sebagai institusi lain. Jangan memasukkan private key pada formulir aplikasi.
4. Jika ingin password mudah, jalankan `npm run demo:passwords` sekali saat database aktif. Gunakan username `lab.<peran>` dan password `<peran>`. Ini mencabut sesi lama. Jangan tampilkan file secret atau backup saat screen sharing.
5. Gunakan identifier baru untuk transaksi baru. Untuk demonstrasi lanjutan, telusuri state dan receipt lama sebelum mengirim ulang. Jangan mengulang settlement yang sudah selesai.

## Jalur A — individual anchoring

| Tahap | Aktor | Tindakan dan bukti yang ditunjukkan |
|---|---|---|
| Registrasi | SPPG | Ajukan entitas sintetis SPPG/vendor/sekolah sesuai kebutuhan fixture; tampilkan payload dan request. |
| Persetujuan | BGN, Pemda, Inspektorat | Login dan hubungkan wallet masing-masing, periksa payload, lalu tandatangani secara terpisah. Kemendikdasmen bukan pengganti approver wajib. |
| Aktivasi | SPPG | Eksekusi registrasi yang sudah disetujui; tampilkan status aktif dan hash transaksi. |
| Proposal | SPPG dan tiga approver | Buat proposal, ajukan approval yang mengikat payload, lalu eksekusi setelah syarat terpenuhi. Proposal bukan pembayaran otomatis. |
| Prasyarat anggaran | SPPG dan approver sesuai kebijakan | Periksa konfigurasi governance/payment binding serta alokasi anggaran fixture; hanya ajukan perubahan bila memang belum ada. |
| Pengadaan | SPPG dan approver sesuai kebijakan | Pilih vendor aktif; masukkan jumlah, harga unit simulasi dan digest; ajukan lalu eksekusi setelah approval. |
| Distribusi | SPPG | Buat record dari pengadaan dan sekolah tujuan dengan jumlah valid serta dokumen teks sintetis yang tepat. |
| Penerimaan | SPPG/sekolah | Terbitkan QR terikat record. Sekolah memeriksa jumlah dan digest, mengonsumsi token dan menandatangani receipt. Hasil akhir ditentukan receipt blockchain. |
| Bukti | SPPG | Unggah teks sintetis yang sesuai dengan digest distribusi, lengkapi metadata canonical evidence v2 dan tanda tangan; pilih individual anchoring. |
| Pembayaran | SPPG dan approver sesuai kebijakan | Ajukan approval pembayaran; setelah seluruh syarat terpenuhi, otorisasi lalu settlement unit simulasi. |
| Audit | Auditor | Periksa event, receipt, proof dan komitmen aktual; observer membaca ledger tanpa voting. |

## Jalur B — Merkle batching

Gunakan distribusi dan evidence baru yang setara dengan jalur A. Jangan memakai evidence yang sudah terjangkar. Prasyarat bisnis dan signature sama. Masukkan beberapa record eligible ke antrean, periksa jumlah aktual, lalu siapkan dan tandatangani batch. Tunjukkan batch ID, root, jumlah record, proof per record, dan hash transaksi yang sama untuk anggota batch. Lanjutkan pembayaran sesuai aturan setiap distribusi dan verifikasi audit. Satu record dalam batch tetap valid sebagai smoke test, tetapi tidak menunjukkan manfaat amortisasi batch penuh.

## Skenario penolakan

- Auditor membuka tindakan mutasi: harus ditolak backend/kontrak; tidak cukup tombol disembunyikan.
- Dua approval atau substitusi Kemendikdasmen: registrasi/proposal belum dapat dieksekusi bila tiga institusi wajib belum lengkap.
- QR yang sudah digunakan: harus ditolak; jangan menyebut token baru sebagai replay.
- Dokumen berubah: digest/proof tidak cocok; tampilkan kegagalan verifikasi sebenarnya.
- Evidence duplikat lintas strategi dan pembayaran prematur/ganda: harus ditolak. Rekonsiliasi transaksi lama dahulu; uji baru memakai fixture sintetis yang terkontrol.

## Penutup penelitian

Login sebagai research untuk membuka arsip Phase 10: 45 run, 15 kelompok perbandingan, 15.750 record terukur, 750 warm-up, 6.310 transaksi anchoring terukur, dan 16.500 package tercatat lolos verifikasi independen. Bandingkan batch penuh, kandidat steady-state, dan overload secara terpisah. Hasil arsip bukan metrik jaringan live. Tidak ada klaim signifikansi 5%, penghematan uang, kapasitas maksimum jaringan, atau bukti kebenaran fisik pengiriman.

## Kondisi yang belum selesai

Panduan ini menjelaskan urutan kerja; laporan pengujian transaksi baru tersedia pada bagian Continuation di PRESENTATION_VALIDATION.md. Password pendek sudah diterapkan pada runtime demo laptop ini; instalasi baru perlu menjalankan reset secara eksplisit. Dokumen sekarang mendukung TXT UTF8 serta PNG/JPEG sintetis maksimum 1 MiB. Pilih berkas yang sama pada distribusi dan evidence; digest dihitung dari byte asli. PNG dibatasi 8-bit non-interlaced grayscale/RGB/RGBA, maksimum 4 megapiksel dan sisi 4096 piksel. Foto tidak membuktikan pengiriman fisik. Persetujuan akademik adaptasi PBFT ke QBFT dan model approval EIP-712 tetap perlu ditindaklanjuti.


## Pemilihan approval dan bukti foto

Pada eksekusi registrasi, pengadaan, dan pembayaran, isi field bisnis dahulu lalu klik **Pilih persetujuan yang cocok**. Aplikasi mencocokkan target kontrak, action, proposer, subject, payload, kelengkapan approval, status dan expiry; hasil tetap divalidasi kontrak saat eksekusi. Jika tidak ada kecocokan, ajukan request dan gunakan tiga akun institusi secara independen. ID manual tetap tersedia untuk audit.

Untuk foto, gunakan gambar sintetis tanpa data pribadi. File diperiksa ukuran dan strukturnya pada backend, disimpan off-chain dengan nama digest SHA-256, dan diunduh sebagai attachment melalui akses terautentikasi. Validasi struktur bukan pemindaian malware menyeluruh. Verifikasi independen mendukung file binary yang sama; jangan mengubah gambar setelah digest distribusi dibuat.

Saat `docker compose up -d`, entrypoint backend menerapkan migrasi pending hanya pada database demo, dengan lock dan transaksi per migrasi. Data dan volume tetap dipertahankan. Jangan menjalankan `down -v`.


## Alur proposal tanpa field hash

Lihat [PROPOSAL_AND_APPROVAL_GUIDE.md](PROPOSAL_AND_APPROVAL_GUIDE.md). Operator mengisi nama proposal, tujuan/rincian, dan anggaran; ID serta digest dibuat otomatis. Tiga institusi melihat rincian terverifikasi pada kartu persetujuan. Setelah lengkap, SPPG menekan Aktifkan proposal yang disetujui tanpa menyalin request ID. Tunggu dialog konfirmasi receipt sebelum melanjutkan.
