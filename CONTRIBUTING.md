# Contributing

Import awal harus memakai pesan `Import existing SPPG-Chain laboratory and research artifacts`. Jangan membuat sejarah seolah semua kode baru ditulis pada hari import. Buat branch `docs/<topic>` atau `test/<topic>`, perubahan kecil dengan bukti tes, kemudian PR dan reviewer lain. Tidak ada push di fase ini.

Setelah semua gate manusia disetujui: `git init -b main`, `git add .`, periksa `git diff --cached`, lalu `git commit -m "Import existing SPPG-Chain laboratory and research artifacts"`. Tambahkan remote milik owner kemudian push hanya setelah izin eksplisit. Usulan nama `sppg-chain`, deskripsi `Synthetic permissioned blockchain audit platform and reproducible evidence-anchoring research`. Lisensi proyek ditetapkan pemilik bersama contributor; jangan menambahkan lisensi sepihak.
