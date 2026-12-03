# MetaMask di Microsoft Edge — panduan pertama

## Status persiapan

Persiapan layanan dan RPC telah diperiksa terhadap demonstrasi lokal. Pemeriksaan ini bukan bukti extension MetaMask telah dipasang atau transaksi telah ditandatangani melalui extension asli. Password aplikasi berbeda dari password untuk membuka MetaMask. Tidak perlu membeli ETH atau mengirim dana untuk demonstrasi ini.

## 1. Pasang extension

1. Buka Microsoft Edge yang akan dipakai untuk presentasi.
2. Buka [situs resmi MetaMask](https://metamask.com/), pilih **Get MetaMask**, lalu pilihan extension untuk Edge.
3. Di halaman toko extension resmi, pilih **Get/Dapatkan**, lalu **Add extension/Tambahkan ekstensi**.
4. Setelah terbuka, sematkan MetaMask lewat ikon Extensions/Ekstensi pada toolbar Edge.

Urutan resmi untuk Edge tersedia pada [panduan pemasangan MetaMask](https://support.metamask.com/start/getting-started-with-metamask). Nama tombol dapat berbeda menurut versi/bahasa. Jangan memasang berkas extension dari pesan, iklan, atau tautan tidak dikenal.

## 2. Siapkan wallet khusus demonstrasi

Untuk pemasangan baru, pilih pembuatan wallet baru dan ikuti petunjuk extension. Gunakan profil browser/wallet demonstrasi yang terpisah dari dana pribadi. Bila tersedia pilihan pemulihan lewat Secret Recovery Phrase, simpan frase tersebut sendiri secara offline; tidak perlu menyalin frase ke aplikasi SPPG-Chain. Jangan kirim password, frase pemulihan, private key, atau URL RPC ber-capability melalui chat/screenshot.

Akun awal yang dibuat MetaMask belum merupakan akun institusi SPPG-Chain. Akun aplikasi sintetis akan diimpor pada tahap berikut. Password MetaMask dibuat sendiri dan digunakan untuk membuka extension; password `sppg` hanya untuk login aplikasi demo.

## 3. Impor akun operator SPPG terlebih dahulu

Di terminal, masuk ke direktori repository demonstrasi yang berisi `compose.yaml`, lalu:

```powershell
docker compose up -d
node scripts/metamask-account.cjs --role=sppg
```

Perintah kedua hanya menampilkan alamat publik dan memeriksa kecocokan akun dengan backend. Untuk menyalin kunci aplikasi demo ke clipboard secara sadar:

```powershell
node scripts/metamask-account.cjs --role=sppg --copy-key --local-demo
```

Perintah ini tidak mencetak kunci, tidak mengubah akun, tidak membuat transaksi, dan tidak menyalin kunci validator. Ia mencocokkan alamat sesi aplikasi dengan kunci sintetis lokal sebelum menyalin. Jalankan di laptop sendiri di luar screen sharing. Riwayat/sinkronisasi clipboard Windows dapat menyimpan isi clipboard; bersihkan setelah selesai dan jangan gunakan clipboard tersinkronisasi untuk materi ini.

Di MetaMask buka pemilih akun/wallet, pilih **Add wallet/Tambahkan wallet**, lalu **Import an account/Import a wallet** dan metode **Private key**. Tempel dari clipboard di formulir extension tersebut. Jangan tempel ke website SPPG-Chain. Beri label **SPPG Demo - SPPG** dan cocokkan alamat publiknya dengan hasil terminal. Nama menu dapat berbeda menurut versi. [Panduan impor resmi](https://support.metamask.com/start/use-an-existing-wallet/) membedakan impor satu akun dengan private key dari impor seluruh wallet dengan frase pemulihan.

Setelah impor, bersihkan clipboard biasa, misalnya:

```powershell
Set-Clipboard -Value ''
```

Perintah tersebut tidak menjamin riwayat/cloud clipboard sudah terhapus. Bersihkan riwayat melalui Win+V bila digunakan.

## 4. Tambahkan jaringan melalui aplikasi

1. Buka **http://127.0.0.1:5283** pada Edge yang sama.
2. Login `lab.sppg` menggunakan password demo lokal `sppg` bila belum diubah pemilik.
3. Buka panel **Wallet transaksi** di dekat bagian atas halaman.
4. Klik **Siapkan jaringan MetaMask**, lalu tinjau permintaan extension. Jaringan harus **SPPG Chain Demo**, chain ID **20261201**, simbol **LAB**.
5. Setujui penambahan/perpindahan jaringan. Tidak ada pembayaran untuk langkah ini.
6. Pilih akun **SPPG Demo - SPPG**, lalu klik **Hubungkan dan periksa wallet**. Berikan izin koneksi untuk akun yang sesuai.
7. Aplikasi harus menampilkan alamat yang cocok. Jika berbeda, pilih akun yang benar; jangan mengubah aturan otorisasi untuk memaksa koneksi.

URL RPC dibuat secara lokal oleh aplikasi dan mengandung credential transport. Gunakan tombol **Salin RPC untuk MetaMask** hanya bila jaringan yang sudah pernah disimpan perlu diperbarui; jangan masukkan URL tersebut ke slide atau repository. Referensi: [panduan jaringan resmi](https://support.metamask.com/configure/networks/how-to-add-a-custom-network-rpc/).

## 5. Akun institusi lain

Ulangi impor akun yang benar-benar akan digunakan, dengan mengganti `--role=sppg` menjadi `bgn`, `pemda`, `inspektorat`, `kemendikdasmen`, `school`, atau `investigator`. Jangan mengimpor semua akun tanpa kebutuhan. Auditor, vendor, research, dan publik tidak mendapat perintah salin kunci dari helper ini.

Saat berganti peran, logout/login aplikasi serta pilih akun MetaMask yang cocok. BGN, Pemda, dan Inspektorat tetap tiga approver yang berbeda. Di satu laptop ini adalah simulasi pemisahan institusi, bukan custody produksi.

## 6. Pemeriksaan tanda tangan asli

Pemeriksaan koneksi belum membuktikan transaksi berhasil. Setelah koneksi pertama cocok, lakukan satu tindakan demo baru dengan identitas unik dan tinjau payload pada popup MetaMask. Jangan mengulang approval, anchoring, atau pembayaran yang sudah selesai. Hasil dikonfirmasi melalui receipt dan state kontrak, bukan sekadar munculnya popup atau hash. Tahap ini didampingi setelah pemilik menyelesaikan pemasangan; belum ditandai lulus otomatis.

Untuk memeriksa ulang transport tanpa transaksi:

```powershell
node scripts/metamask-readiness.cjs
```

Hasil disimpan tanpa token, private key, atau URL capability pada `.runtime/presentation/metamask-setup/`. Jika ada masalah, bagikan pesan error dan alamat publik saja setelah memeriksa screenshot tidak memuat rahasia.
