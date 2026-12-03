# MetaMask untuk Presentasi Lokal

## Status verifikasi

Integrasi protokol sudah diuji terhadap backend, PostgreSQL dan Besu nyata melalui adapter wallet host yang memakai antarmuka MetaMask. **Gladi extension bersama pemilik kini lulus untuk alur proposal dan tiga approval; lihat hasil terbaru di akhir panduan.** Pengujian ini tidak memasukkan private key ke browser pengujian, tidak mengganti akun institusi dengan signer terpusat, dan tidak mengulang benchmark historis.

Hasil: 27 pemeriksaan keamanan gateway, 6 transaksi frontend pada proposal dengan tiga approval institusi, 2 transaksi smoke setelah hardening akhir, dan 40 perbandingan receipt pada lima node. Pengujian reload setelah respons wallet hilang tidak menandatangani ulang transaksi. Empat panggilan RPC duplikat pada smoke akhir menghasilkan hanya dua transaksi unik.

## Panduan pertama untuk Microsoft Edge

Pemilik memilih Microsoft Edge. Mulai dari [METAMASK_EDGE_FIRST_RUN.md](METAMASK_EDGE_FIRST_RUN.md). Helper lokal scripts/metamask-account.cjs memeriksa akun aplikasi dan hanya menyalin kunci jika --copy-key --local-demo diberikan secara eksplisit. Kunci tidak dicetak dan tidak dikirim lewat API.

## Persiapan presenter

1. Gunakan profil browser khusus demonstrasi. Pasang MetaMask dari [situs resminya](https://metamask.io/), melalui petunjuk extension resmi. Jangan gunakan wallet berisi dana pribadi untuk fixture laboratorium.
2. Jalankan `docker compose up -d`, lalu buka **http://127.0.0.1:5283**. Tunggu status layanan terhubung.
3. Login sebagai peran yang akan digunakan. Buka panel **Wallet transaksi**. Alamat yang ditampilkan adalah akun aplikasi yang harus dipilih di MetaMask, bukan kunci validator.
4. Di luar screen sharing, temukan akun sintetis dengan alamat yang cocok pada `.runtime/demo/secrets/accounts.json`, lalu impor **hanya akun aplikasi yang diperlukan** ke MetaMask melalui fasilitas import MetaMask. Jangan menyalin isinya ke repository, chat, screenshot atau formulir website. Jangan mengimpor kunci validator maupun kunci JWT.
5. Klik **Siapkan jaringan MetaMask** dan tinjau permintaan penambahan/perpindahan jaringan. Chain ID demonstrasi adalah **20261201**. Label LAB hanya metadata native currency laboratorium; bukan uang pemerintah atau token pembayaran nyata. Jaringan memakai transaksi legacy dengan gas price nol. Anggaran pembayaran simulasi adalah pembukuan kontrak yang terpisah.
6. Jika chain yang sama sudah tersimpan dengan RPC lama, buka pengaturan jaringan MetaMask. Gunakan **Salin RPC untuk MetaMask**, kemudian perbarui RPC jaringan tersebut. URL ini mengandung credential transport lokal: jangan dibagikan, dicatat di slide, atau ditampilkan saat screen sharing. Aplikasi tidak dapat menjamin bahwa extension mengganti RPC lama hanya karena chain sudah dikenal.
7. Pilih akun MetaMask yang alamatnya sama dengan akun aplikasi, lalu klik **Hubungkan dan periksa wallet**. Cocoknya alamat/chain belum menggantikan pengujian transaksi manual pada extension.
8. Saat berpindah BGN, Pemda, Inspektorat, atau sekolah, logout/login sesuai peran dan pilih akun MetaMask yang cocok. Masing-masing institusi tetap memakai private key dan signature yang berbeda. Pada satu laptop ini adalah simulasi pemisahan institusi, bukan custody produksi independen.

## Cara transaksi bekerja

Frontend mempersiapkan transaksi melalui backend. Backend menjalankan validasi izin dan simulasi kontrak, lalu mencatat intent yang terikat user, keluarga sesi, sender, chain ID, target, calldata, value, nonce dan batas gas. Intent berlaku lima menit sebelum diterima gateway.

MetaMask meminta persetujuan pengguna melalui `eth_sendTransaction`. Extension menandatangani transaksi dan mengirim signed bytes ke gateway ber-capability di loopback. Gateway tidak memiliki kunci penandatangan institusi. Ia menolak raw transaction yang tidak cocok dengan intent aktif, lalu memakai layanan submit lama yang menyimpan signed bytes sebelum broadcast. Status sukses ditentukan receipt, bukan sekadar hash dari wallet.

Gateway memakai allowlist metode dan parameter. Metode admin/debug/personal, RPC arbitrer, pembacaan akun tak terdaftar dan transaksi tidak terkait ditolak. JWT Besu tetap berada di backend. Credential transport tidak cukup untuk memutasi bisnis: tetap diperlukan intent dari sesi aplikasi aktif dan signature akun yang berwenang. Logout/expiry/cancel menutup penerimaan intent yang belum diklaim; transaksi yang sudah dikirim tetap direkonsiliasi.

Approval institusi dan receipt sekolah tetap menggunakan typed-data signature EIP-712. Login atau persetujuan popup jaringan bukan approval bisnis. Adaptasi QBFT dan model approval tetap membutuhkan penerimaan akademik terpisah.

## Jika ditolak, timeout atau reload

- Jika menolak popup MetaMask, aplikasi mencoba membatalkan intent yang belum ditandatangani.
- Jika hasil pengiriman belum pasti, gunakan **Periksa / kirim ulang transaksi yang sama**. Aplikasi menelusuri intent/receipt, bukan meminta tanda tangan dan nonce baru.
- Metadata pending pada sessionStorage hanya user ID, intent ID dan hash; tidak memuat private key, signed raw transaction, session token, atau capability RPC.
- Reload tab yang sama mempertahankan metadata tersebut. Menutup seluruh context/profil atau menghapus storage dapat menghilangkannya. Rekonsiliasi server dan jurnal tetap harus diperiksa sebelum mengirim transaksi pengganti.
- Tombol pembatalan hanya membatalkan intent yang belum menerima signature. Jangan memaksa pembatalan transaksi yang sudah dikirim. Jika nonce sudah dipakai transaksi lain, periksa riwayat dan state dahulu.
- Jangan mengaktifkan RPC bebas, menonaktifkan JWT, menggunakan `eth_sign` sebagai pengganti, atau menaikkan batas memory untuk mengatasi konfigurasi wallet.

## Bukti dan batas pengujian

Bukti lokal berada di `.runtime/presentation/metamask`: hasil keamanan, state browser, signed-hash journal, receipt delapan transaksi, hasil lima endpoint dan screenshot. Private key/raw transaction tidak dipaketkan dari direktori tersebut; database runtime tetap dapat menyimpan signed bytes untuk rekonsiliasi dan harus diperlakukan sebagai data lokal internal.

Alur MetaMask yang diuji baru secara khusus adalah proposal dan approval, beserta pemulihan dan submit generik. Dua alur individual/Merkle sampai payment sebelumnya lulus pada fixture frontend tersendiri. Keduanya tidak dijalankan ulang hanya untuk memperbanyak transaksi dalam tahap ini. Gladi lengkap dengan extension asli, perangkat presenter dan kamera fisik tetap diperlukan.

Dokumentasi resmi yang mendasari interface: [eth_sendTransaction](https://docs.metamask.com/metamask-connect/evm/reference/json-rpc-api/eth_sendTransaction/) mengembalikan hash transaksi; [wallet_addEthereumChain](https://docs.metamask.com/metamask-connect/evm/reference/json-rpc-api/wallet_addEthereumChain/) meminta persetujuan menambah jaringan. Adapter protokol tidak membuktikan perilaku semua versi extension.


## Hasil gladi MetaMask bersama pemilik

Pemilik mengonfirmasi memakai extension MetaMask di Microsoft Edge. Alur proposal metamask-sppg-20261204-01 selesai: akun SPPG membuat proposal dan permintaan, BGN/Pemda/Inspektorat menandatangani approval masing-masing, lalu SPPG mengeksekusi proposal. Enam transaksi unik diverifikasi melalui 30 perbandingan receipt pada empat validator serta observer; status proposal 2 (Disetujui), required/voted mask 7, request state 1 (Consumed), dan proyeksi PostgreSQL cocok. SPPG mengirim tiga transaksi melalui wallet transport; tiga approval EIP-712 diteruskan backend sebagai relayer. Ini tidak berarti backend memegang kunci institusi.

Eksekusi terakhir: 0x25e6f388155b9cdf59a927c09577cb650e5db5f4c934df36ea6111d63141f5b3, blok 33249. Bukti tersanitasi: .runtime/presentation/metamask-setup/owner-metamask-proposal-flow-summary.json dan laporan/receipt setiap tahap. Tidak ada transaksi bisnis yang disubmit agent pada pendampingan ini. Laporan instalasi/popup berasal dari pemilik; receipt, event, signer approval, binding payload dan state diperiksa langsung melalui RPC.

Catatan pemulihan: akun yang dipilih di MetaMask juga perlu dihubungkan ke website. Memilih nama akun saja tidak menjamin akun itulah yang diberikan provider kepada website. Pemeriksaan awal Pemda dilakukan sebelum pemilik selesai menyetujui; setelah pemilik menyelesaikan, receipt terkonfirmasi dan tidak ada submit ulang. Query log inspeksi semula melewati limit RPC, lalu diperbaiki menjadi chunk maksimal 1000 blok tanpa mengubah konfigurasi jaringan. Bukti koreksi dipertahankan.

Cakupan lulus adalah proposal dan tiga approval. Alur pengadaan, distribusi, receipt sekolah, individual/batch dan pembayaran belum dijalankan ulang melalui extension asli dalam sesi pendampingan ini; hasil otomatis sebelumnya tetap bukti terpisah. Kamera fisik, gladi kelompok, serta penerimaan akademik tetap pending. Benchmark penelitian tidak diulang.
