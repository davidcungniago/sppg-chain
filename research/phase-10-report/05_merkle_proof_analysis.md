# Merkle Proof Analysis

proof_run_statistics.csv menyajikan mean per run untuk ukuran sibling payload, ukuran JSON proof, ukuran bundle JSON compact, waktu verifikasi TypeScript, waktu verifikasi Python online, serta waktu konstruksi tree dan seluruh proof per transaksi.

Payload proof dihitung sebagai 32 byte dikali jumlah sibling. Angka ini tidak mencakup metadata, signature, record, atau dokumen. Ukuran bundle JSON dihitung menggunakan serialisasi compact yang ditentukan script; bukan ukuran wire HTTP yang diukur. Dokumen asli juga tidak termasuk dalam bundle tersebut.

tree_construction_ms mencakup pembangunan tree dan semua path proof. Analisis menggunakan satu nilai per transaksi, bukan menjumlahkan salinan nilai tersebut pada semua record. Waktu pembuatan proof murni yang terpisah dari tree construction tidak tersedia. Verifikasi TypeScript merupakan operasi lokal, sedangkan pengukuran Python mencakup kriptografi dan RPC autentik serta mengecualikan startup proses. Keduanya tidak dapat dibaca sebagai perbandingan performa bahasa yang setara.

Keberhasilan proof membuktikan integritas dan hubungan dengan komitmen yang diverifikasi pada Phase 9; tidak membuktikan kebenaran pengiriman fisik makanan.
