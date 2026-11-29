# Recovery Report


## Confirmed Container OOM and Controlled Recovery

Pada 2026-11-27T07:00:11Z, koneksi terputus ketika persiapan fixture pilot1-B-r2-a10-batch10. Docker mencatat OOMKilled=true dan exit137; kernel secara eksplisit mencatat CONSTRAINT_MEMCG pada container BGN. Jadi ini OOM terkonfirmasi pada batas container512MiB, bukan dugaan dari timeout. Host masih mempunyai RAM tersedia5.185.105.920byte dan commit15.851.347.968/24.040.976.384byte. Log GC tidak membuktikan Java heap exhaustion; komponen native/offheap penyebab tepat belum diketahui.

Semua log, state, jurnal, dan sampel disimpan di [evidence](evidence/oom-bgn-20261127T0700Z). BGN dimulai kembali, kemudian tiga validator proyek lain direstart bergiliran setelah pemeriksaan konsistensi. Persistent data, JVM, container caps, WSL3GB, genesis dan consensus tidak berubah. Transaksi procurement yang kehilangan respons diperiksa: receipt sukses sudah ada, sehingga tidak dikirim ulang. Sebanyak21run valid terdahulu tetap dipertahankan. Kegagalan terjadi sebelum measured phase run berikutnya; retry1 melanjutkan fixture yang sama dan berhasil. Reset cache/process age merupakan deviation lingkungan yang harus dipertimbangkan dalam interpretasi paired runs.

Dua insiden resource memiliki masing-masing satu controlled retry. Tidak ada kenaikan memori atau reboot otomatis. Long soak pada batas512MiB belum terbukti stabil; sebelum eksperimen besar diperlukan investigasi pertumbuhan resident/native memory dan validasi ulang reliability. Jangan menyimpulkan host secara keseluruhan tidak layak dari satu container OOM.

[Controlled attempts](retry_log.json). Insiden helper PowerShell sebelumnya terpisah; run invalid tetap disimpan dan excluded dari statistik.
