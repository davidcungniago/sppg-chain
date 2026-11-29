# Controlled Recovery ? Incident 1

Run Batch30 attempt1 dihentikan guard sebelum pengukuran utama. Tiga sampel Kemendikdasmen mencatat memory.current 523.784.192, 531.185.664, dan 527.237.120 byte, dengan file-backed sekitar258?291MB dan anon225?260MB. Counter oom dan oom_kill nol. GC menunjukkan heap hidup sekitar34?40MiB dengan kapasitas sekitar61?62MiB; ini tidak mendukung diagnosis JVM heap exhaustion. Atribusi anon ke native/offheap belum lengkap. memory.events max191 menunjukkan tekanan/reclaim pada batas cgroup, bukan bukti OOM.

RAM host tersedia sekitar3,5GiB dan commit headroom sekitar7GiB; WSL3GB bukan penyebab yang terkonfirmasi. Setelah pause/GC normal, guard yang sama kembali lulus. Tidak ada perubahan konfigurasi maupun pelonggaran ambang. Seluruh28hash fixture direkonsiliasi empatRPC tanpa rebroadcast. Batch10 attempt1 sukses disimpan, tetapi seluruh kelompok1:A dikeluarkan dari analisis primer sesuai invalidasi pasangan.

Pemulihan terkontrol pertama mengulang ketiga metode dengan attempt2 dan rolling reset standar. Batas maksimum tiga retry per insiden tetap berlaku. Bukti ketidakstabilan berulang akan dievaluasi sebelum eksperimen lebih lanjut.


Main kemudian dihentikan secara terkontrol sebelum Individual karena reviewbudget wajib, bukan kegagalanOOM. Detail:budget-review/README.md dan evidence/budget-pause-network-verification.json. Snapshotmonitoring akhir dan dataCSV berada pada budget-review.
