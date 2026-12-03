# Proposal dan Persetujuan

## Alur pengguna

1. Login dan hubungkan akun MetaMask yang sesuai. Panel **Wallet transaksi** menampilkan akun yang harus digunakan, jaringan, dan hasil pemeriksaan koneksi. Pengaturan RPC berada di bagian lanjutan.
2. Operator SPPG membuka **Proposal proyek**, mengisi **Nama proposal**, **Tujuan dan rincian kegiatan**, serta **Anggaran yang diajukan**. Gunakan bilangan bulat positif; satuannya adalah unit simulasi.
3. Klik **Buat proposal proyek**, tinjau permintaan MetaMask, dan tunggu dialog konfirmasi di website. Nomor proposal serta digest dibuat otomatis; pengguna tidak perlu menjalankan script atau menghitung hash.
4. Pada kartu proposal, klik **Ajukan tiga persetujuan institusional**. Permintaan yang masih aktif tidak diajukan lagi oleh tombol ini.
5. BGN, Pemda, dan Inspektorat login serta menghubungkan wallet masing-masing. **Pusat persetujuan** menampilkan nama, rincian, anggaran, institusi wajib, perkembangan persetujuan dan masa berlaku. Periksa rincian sebelum menandatangani. Referensi teknis tersedia di bagian yang dapat dibuka.
6. Setelah tiga persetujuan lengkap, operator SPPG klik **Aktifkan proposal yang disetujui**. Aplikasi memilih request yang tepat berdasarkan target, action, subject, payload, status dan masa berlaku. Pengguna tidak perlu menyalin hash request.

Otorisasi aplikasi, tanda tangan institusi dan validasi kontrak tetap berlaku. Validator konsensus tidak menggantikan tiga persetujuan bisnis.

## Arti konfirmasi

Popup MetaMask adalah tahap penandatanganan. Dialog **Transaksi berhasil dikonfirmasi** di website baru muncul setelah layanan transaksi menerima status confirmed dengan receipt status 1. Transaksi pending, ditolak, atau tanpa receipt sukses tidak menghasilkan notifikasi ini. Referensi dan nomor blok tersedia pada dialog. Jangan mengirim transaksi baru untuk mengganti hasil yang masih belum pasti; gunakan pemeriksaan transaksi sebelumnya.

## Proposal lama

Proposal sebelum pembaruan hanya menyimpan commitment di blockchain dan proyeksi teknis. Deskripsi aslinya tidak dapat diperoleh kembali dari hash. Kartu lama memakai ringkasan dari anggaran dan status yang benar-benar tersedia, disertai penjelasan bahwa rincian deskriptif belum tersedia. Tidak ada nama atau deskripsi historis yang direkayasa.

## Metadata dan integritas

Migrasi demonstrasi `013_proposal_content.sql` menambahkan tabel immutable melalui API untuk teks proposal. Endpoint `POST /proposals/drafts` hanya menerima akun SPPG aktif dan membuat ID acak, metadata, serta digest; endpoint tidak mengirim transaksi atau menandatangani atas nama pengguna. Client key per author membuat permintaan ulang idempotent. Tidak ada endpoint pengubahan deskripsi yang sudah dibuat.

Canonical proposal content v1, terpisah dari evidence schema v2:

```text
JSON.stringify({schemaVersion:1, proposalId, sppg, title, description, budget})
digest = keccak256(UTF8(canonicalJSON))
```

Urutan field di atas tetap. Title dan description di-trim serta dinormalisasi NFC. Budget adalah string bilangan bulat positif tanpa pemisah ribuan dan dibatasi uint256. Frontend memeriksa kembali digest sebelum memanggil kontrak proposal yang sudah ada. Rincian disimpan off-chain; kontrak tetap hanya menerima digest dan field bisnis aslinya.

Saat membaca proposal, backend mencocokkan digest metadata, ID, lingkup SPPG dan budget dengan state kontrak. Deskripsi yang diubah tanpa commitment yang sesuai menghasilkan error integritas, bukan keterangan palsu. Field tambahan yang tidak terikat commitment juga ditolak. Request persetujuan tetap mengikat payload kontrak lengkap, termasuk versi dan expiry; tanda tangannya tidak digantikan oleh metadata.

## Verifikasi yang dapat dijalankan

```powershell
node node_modules/typescript/bin/tsc -p versions/demo/backend/tsconfig.json
node scripts/project.cjs frontend-typecheck:demo
node scripts/proposal-content-tests.cjs
node scripts/backend-smoke.cjs
```

Pengujian integrasi browser `scripts/proposal-ux-integration.cjs` memakai PostgreSQL/Besu nyata dan adapter protokol MetaMask dengan kunci sintetis hanya pada host. Pengujian tersebut telah menghasilkan satu fixture terisolasi dengan enam transaksi; jangan mengulang fixture sukses. Bukti tersimpan di `.runtime/presentation/proposal-ux/`. Script membutuhkan opt-in eksplisit dan menyediakan checkpoint. Hasil adapter bukan klaim pengujian ulang extension milik presenter.

Startup tetap `docker compose up -d`; setelah source berubah gunakan build yang sesuai. Entry point menerapkan migrasi demo dengan lock dan transaksi, mempertahankan volume. Kontrak, schema evidence, konfigurasi konsensus serta dataset eksperimen historis tidak diubah oleh pembaruan ini.
