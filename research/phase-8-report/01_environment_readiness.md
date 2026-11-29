# Environment Readiness

Gate lingkungan PASS setelah revalidasi27November2026 sekitar09:49WIB. Status BLOCKED sebelumnya dan baseline-nya dipertahankan pada evidence/environment-readiness-2026-11-27T02-29-51Z.json serta [laporan awal](evidence/environment-blocked-previous-report.md).

## Actual Baseline

[Baseline terkini](evidence/environment-readiness.json): Windows pagefile aktif di C:\pagefile.sys,AutomaticManagedPagefile=true,allocated7168MB,current46MB,peak56MB. Commit limit24.040.976.384byte (~22,39GiB),committed15.168.835.584byte (~14,13GiB),headroom8.872.140.800byte (~8,26GiB),physical available3.176.370.176byte pada sampel terakhir. Paging tiga sampel baseline0;raw stream berikutnya dapat berbeda.

Docker daemon29.4.1 dapat diakses,effective memory3.049.132.032byte. WSL tetap3GB. Lima container proyek sebelumnya Exited255 setelah restart,OOMKilled=false;tidak diklasifikasikan OOM. Kelimanya di-start dengan volume persisten sama tanpa menyentuh container lain. PostgreSQL dan backend readiness tersedia,backendHTTP200. Frontend tidak dijalankan karena tidak diperlukan pilot.

CPU,disk,Node RSS/private memory,pagefile usage,paging activity,Windows commit,WSL meminfo dan Docker consumption direkam [kolektor](../sppg-chain/tools/phase8-monitor.ps1). Baseline per run memakai sampel terbaru(<60detik). Interval aktual mencakup waktu pengumpulan;ini bukan peak absolut.

## Restored Network and Security Gate

[Freeze](evidence/frozen-environment.json):membership4validator,bytecode deployment lama identik4RPC,common block konsisten. [Security gate](evidence/regression-security-gate.json):21source produksi identik manifest final Phase7,127tes kontrak lulus(122+5),migration1–7 tersedia,tidak ada pending transaction demonstrasi. Tidak ada replay workflow demonstrasi.

Pagefile,commit limit,WSL,JVM,Docker,gas limit dan block period direkam untuk reproducibility. Perubahan system-managed pagefile size,jika terjadi,harus dianalisis dari raw stream. Tidak ada kenaikan Node heap atau perubahan genesis. Sistem merupakan4container pada satu host,bukan4institusi fisik independen.
## Latest Resume After Host Restart

Baseline15:26UTC mencatat LastBootUpTime15:19:13.500Z,pagefile C:\pagefile.sys7168MB aktif,commit10.881.126.400/24.040.976.384byte dan RAM tersedia6.443.249.664byte sebelum Docker. Docker Desktop belum berjalan;dimulai lalu5container proyek yang sama dipulihkan tanpa menghapus volume. Exit255/OOMKilled=false saat resume bukan bukti OOM baru.

Sesudah Docker startup15:29UTC,RAM tersedia sekitar1,9GB dan commit headroom8,38GB;aktivitas paging tinggi saat startup lalu turun pada sampel berikutnya. WSL MemTotal2.977.668KiB konsisten dengan limit3GB. Backend HTTP200,PostgreSQL siap,4RPC bytecode/blok/membership cocok,dan source/security gate127tes lulus sebelum pilot dilanjutkan15:31UTC. Frontend/browser tidak dimulai. Sampel mentah,configuration comparison,dan rekonsiliasi berada di evidence/resume-20261127T1527Z/. Parameter Node,compiler,EVM,genesis,membership,images/caps/JVM,Compose dan PostgreSQL cocok freeze sebelumnya. Kondisi cache/process age setelah restart tetap merupakan confounder yang dicatat.
