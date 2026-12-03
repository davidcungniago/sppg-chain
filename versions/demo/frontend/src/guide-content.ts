export type GuideText={title:string;text:string;steps?:string[]};
export const pageTips:Record<string,{title:string;text:string}>={
 overview:{title:'Mulai dari ruang kerja Anda',text:'Pilih pekerjaan yang menunggu tindakan Anda. Angka di ringkasan berasal dari data aplikasi yang tersedia.'},
 registration:{title:'Tiga institusi, tiga persetujuan',text:'Registrasi SPPG perlu persetujuan BGN, Pemda, dan Inspektorat. Satu institusi tidak dapat menggantikan yang lain.'},
 proposals:{title:'Periksa rencana sebelum disetujui',text:'Cocokkan SPPG, digest proposal, anggaran, dan masa berlaku sebelum memberikan tanda tangan institusi Anda.'},
 approvals:{title:'Cek dulu, baru tanda tangan',text:'Baca payload dan institusi wajib. Gunakan wallet yang sesuai dengan akun Anda; login saja belum memberi persetujuan blockchain.'},
 procurement:{title:'Siapkan kebutuhan dapur',text:'Pilih vendor aktif, isi jumlah dan harga, lalu periksa anggaran simulasi. Pengadaan harus valid sebelum distribusi dibuat.'},
 distribution:{title:'Nampan berangkat, catatan ikut',text:'Cocokkan pengadaan, sekolah tujuan, jumlah porsi, dan digest bukti. Konfirmasi penerimaan tetap dilakukan oleh sekolah tujuan.'},
 receipt:{title:'Sudah sampai? Cocokkan porsinya',text:'Periksa sekolah tujuan dan jumlah yang diterima. QR tetap memerlukan akun sekolah serta tanda tangan yang berwenang; token tidak boleh dipakai ulang.'},
 evidence:{title:'Buktinya jangan tertukar, ya!',text:'Unggah dokumen sintetis yang cocok dengan digest distribusi. Pilih individual atau antrean batch, lalu tunggu konfirmasi transaksi.'},
 verification:{title:'Periksa bukti secara mandiri',text:'Cocokkan dokumen, record, dan proof dengan commitment blockchain. Integritas kriptografis tidak membuktikan pengiriman fisik benar terjadi.'},
 payment:{title:'Lengkapi prasyarat pembayaran',text:'Konfirmasi sekolah, bukti terjangkar, persetujuan, dan anggaran harus terpenuhi. Seluruh nilai adalah simulasi; distribusi tidak boleh dibayar dua kali.'},
 audit:{title:'Ikuti jejaknya sampai ke transaksi',text:'Gunakan filter dan referensi transaksi untuk menelusuri persetujuan, bukti, serta pembayaran. Auditor hanya membaca; investigator menangani sengketa.'},
 disputes:{title:'Ada selisih? Tahan dan periksa',text:'Gunakan akun investigator yang berwenang untuk menangani sengketa. Catat referensi distribusi dan alasan; auditor tetap hanya membaca.'},
 research:{title:'Arsip riset, bukan metrik langsung',text:'Bandingkan tiga workload secara terpisah. Hasil historis memakai empat validator dan tidak mengukur kapasitas maksimum jaringan.'},
 network:{title:'Empat validator, satu observer',text:'Empat validator ikut konsensus QBFT. Observer auditor membaca ledger tanpa ikut voting. Node tidak tersedia belum tentu berarti konsensus gagal.'},
 public:{title:'Lihat gambaran besarnya',text:'Halaman ini hanya menampilkan agregat simulasi yang diizinkan untuk publik. Dokumen bukti dan informasi otorisasi internal tetap dibatasi.'}
};
