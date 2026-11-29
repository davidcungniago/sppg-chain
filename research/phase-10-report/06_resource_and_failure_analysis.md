# Resource and Failure Analysis

Terdapat 1836 sampel resource untuk 45 run valid; 460 di antaranya memuat memory.current BGN. Setiap run mempunyai coverage, tetapi interval sampling tidak menjamin peak kejadian tertangkap. Statistik n pada resource_run_statistics.csv menunjukkan cakupan setiap metrik secara terpisah. Jendela mencakup measurement-started sampai result.completed, termasuk warm-up dan verifikasi, tetapi mengecualikan setup.

Minimum RAM host tersedia adalah 2.646 GiB dan maksimum Windows committed memory 15.294 GiB pada jendela run valid. Total RAM, commit limit, dan konfigurasi pagefile tersedia pada protokol frozen. Pagefile CurrentUsage memakai MB; PagesPersec adalah aktivitas paging sistem dan tidak boleh dianggap sebagai I/O pagefile saja.

memory.current berbeda dari Docker working set. Maksimum sampel current berbeda dari lifetime memory.peak. Kategori anon dan file membantu diagnosis tetapi tidak memberikan atribusi native/off-heap lengkap. CPU proses yang tercatat kumulatif tidak ditafsirkan sebagai persen CPU per run.

Terdapat 6 attempt kelompok invalid dan 6 file bukti kegagalan/interupsi. Insiden guard terjadi ketika memori cgroup mendekati cap; bukti yang tercatat menunjukkan counter OOM nol pada insiden tersebut. Jangan menyimpulkan status OOM dari sampel akhir atau exit code saja. Interupsi oleh pengguna dan kegagalan resource dibedakan. Seluruh anggota kelompok terdampak diulang dengan namespace baru; hasil lambat yang valid tetap masuk analisis. Bukti OOM Phase 8 tidak dipool dengan main.

storage_observations.csv mencatat perubahan ukuran fisik direktori BGN dan shared PostgreSQL. Jendelanya mencakup warm-up. Compaction, log, metadata, dan aktivitas shared ikut mempengaruhi ukuran; ini bukan pengukuran isolated contract state dan tidak membuktikan storage saving. Revisi protokol v1.1 mengubah budget dan forecast operasional, bukan matriks, keamanan, atau batas metrik.
