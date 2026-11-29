# Benchmark Implementation

[Driver](../sppg-chain/tools/phase8-pilot.cjs) menggunakan pinned ethers,ABIs/compiler artifacts produksi dan empat validator Besu yang sama. [Verifier Python](../sppg-chain/tools/phase8-verify.py) mengimpor implementasi independen verifier/verify.py;setiap paket dicek dengan dokumen asli,signature,proof dan commitment authentic melalui RPC. [Kolektor](../sppg-chain/tools/phase8-monitor.ps1) berjalan berurutan dengan interval target8detik ditambah durasi pengumpulan;timestamp aktual disimpan. [Analyzer](../sppg-chain/tools/phase8-analyze.py) hanya mengolah run yang benar-benar selesai,menyimpan warm-up secara terpisah dan tidak menetapkan COMPLETE otomatis.

Raw receipts,gas,calldata dan events berasal Besu,tidak mock. Backend Group B memakai createApp dan ChainService produksi,authentication/session nyata,role/scope checks,document storage dan PostgreSQL pada schema terisolasi. Caller melakukan signing sebagai akun aplikasi sintetis dengan independent institutional signatures pada commissioning. Tidak ada perubahan business contracts,parameter genesis atau validation path demi skor.

Jurnal menyimpan signed transaction hash sebelum broadcast,nonce dan receipt saat diamati. Hash bootstrap/prasyarat yang sudah confirmed dilewati pada resume. Interupsi fase terukur dianggap invalid dan memerlukan fixture baru/ulang pasangan;monotonic interval tidak disambung setelah restart. Snapshot baseline resource diambil dari kolektor terbaru sebelum setiap fixture. Existing demonstrations dan history tidak dihapus.

Regresi kontrak aktual pada sesi ini:127 passing,yaitu122 tests historis+5 tambahan Phase7;[log](evidence/contract-regression.log). Security gate tidak dikurangi. Source production backend/kontrak akan dibanding hash Phase7;perubahan driver setelah fixture failure dicatat dan freeze diperbarui sebelum pengukuran sah.

Keterbatasan implementasi:submission window1,Fastify inject menghilangkan HTTP transport overhead,shared physical host,physical ledger allocation bersifat noisy,dan proof generation memakai fungsi tree yang menghasilkan tree serta semua proof bersama. Parameter dan batas tersebut harus dipertahankan pada perbandingan atau didokumentasikan ketika protokol main experiment berubah.

## Security Assertion Preservation

Regresi kontrak aktual menghasilkan127passing (122original+5security Phase7),bukan127tes bisnis baru. SHA25636berkas test/backend-test juga cocok final source manifest Phase7 pada resume. Pemeriksaan ini membuktikan source assertion tidak dihapus/diubah;tidak diklaim sebagai36test execution baru. Gate akhir mengulang pemeriksaan hash,tanpa mengulang workflow blockchain yang sudah terkonfirmasi. Evidence:regression-security-gate.json,contract-regression.log,security-assertion-source-check.json.
