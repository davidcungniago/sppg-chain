"""Bahasa Indonesia reports derived from independently recalculated observations."""
import statistics,json
def reports(out,runs,desc,effects,tests,proof,resources,excluded,failures,captions):
    def table(headers,rows):return '| '+' | '.join(headers)+' |\n|'+ '|'.join(['---']*len(headers))+'|\n'+''.join('| '+' | '.join(str(v) for v in row)+' |\n' for row in rows)
    def value(g,b,m):return next(x for x in desc if x['group']==g and x['target_batch_size']==b and x['metric']==m)
    main=table(['Workload','Strategi','Mean gas/record','SD gas','Mean run P95 (s)','Mean actual batch'],[[g,str(b),f"{value(g,b,'gas_per_record')['mean']:.4f}",f"{value(g,b,'gas_per_record')['sample_sd']:.4f}",f"{value(g,b,'e2e_p95_seconds')['mean']:.6f}",f"{value(g,b,'actual_batch_mean')['mean']:.3f}"] for g in ['A','B-steady','B-overload'] for b in [1,10,30]])
    eff=table(['Workload','Perbandingan','Mean efek (%)','Median (%)','Rentang (%)','Pasangan negatif/positif'],[[e['group'],f"{e['comparison_size']} vs {e['baseline_size']}",f"{e['percentage_effect']['mean']:.4f}",f"{e['percentage_effect']['median']:.4f}",f"{e['percentage_effect']['min']:.4f}–{e['percentage_effect']['max']:.4f}",f"{e['negative_pairs']}/{e['positive_pairs']}"] for e in effects])
    testtable=table(['Workload','Comparison','Exact sensitivity p'],[[t['group'],f"{t['comparison_size']} vs {t['baseline_size']}",t['p_value']] for t in tests])
    coverage=sum(x['sample_count'] for x in resources);native=sum(x['cgroup']['bgn']['current_bytes']['n'] for x in resources)
    memmin=min(x['host_available_bytes']['min'] for x in resources)/2**30;commitmax=max(x['committed_bytes']['max'] for x in resources)/2**30
    texts={
    '01_data_validation.md':'''# Independent Data Validation

Semua outcome dihitung ulang dengan Python dari CSV mentah.45 run valid dalam15 kelompok;15.750 record terukur,750 warm-up,6.310 transaksi terukur dan16.500 record/proof tercatat. Primaryinput adalah raw_transactions.csv,raw_records.csv,proof_measurements.csv. result.json dipakai untuk fixture/deployment metadata dan pemeriksaan batas timer; outcome tidak disalin dari summaryPhase9.

Validasi mencakup checksumprotokol v1.1,matriks v1.2,keunikanhash/ID,relasitx→record→proof,receiptstatus,batchbound/full batchA,jumlahgas,elapsed,kuantil,noncefixture terisolasi melalui metadataattempt,dan validitasmatched group. Nilai referensi planner hanya digunakan sebagai crosscheck setelah perhitungan. Detail setiap assert dan referensi ada pada analysis_validation.json.

Dokumen sintetis diperiksa SHA256 terhadap canonicalrecord. Pythonverification.json diperiksa sebagai bukti eksekusiverifier sebelumnya; Phase10 tidak melakukan RPC atau mengklaim re-verifikasi onlinebaru. Hashsemua input dicatat dan diperiksa kembali sesudah analisis. Tidak ada raw data yang diubah. Desain1000recordv1.3 tidak dipakai.
''',
    '02_statistical_methodology.md':'''# Statistical Methodology

Unit independen lima paired block per workload. Record adalah observasi tersarang. Gas/record=jumlahgasreceiptanchoringterukur/jumlahrecordditerima; warm-up dikecualikan. Wakturun=completionoffset terakhir−originfase,berdasarkan jammonotonik proses. Throughputrecord=N/(elapsedms/1000); throughputtx=jumlahtx/elapsedseconds. P50/P95 adalah interpolasilinear pada(n−1)p; dihitung dalam run dahulu,lalu mean/median/sampleSD(n−1),min/max dan kuantil lima run.

Efek berpasangan=Y−X;persen=100(Y/X−1);logratio=ln(Y/X). Seluruh lima efek,arah dan ringkasannya disimpan. Tidak ada selectiontest berdasarkan p. Uji sign-flip dua sisi mean difference mengenumerasi32konfigurasi tanda; proporsi |meanperm|≥|meanobserved|. Ini sensitivity analysis eksploratori dan memerlukan independensi block serta exchangeability/sign symmetry di bawah null; asumsi itu tidak otomatis terbukti. Minimum p dua sisi0,0625; tidak ada klaim signifikan5%. Sembilan perbandingan primer eksploratori dilaporkan tanpa memilih hasil menguntungkan; tidak ada klaim family-wise significance.

Group A E2E memakai semua dossier siap pada awal; kuantilnya mengandung waktu menunggu urutan serial. Jangan dibaca sebagai latency satu transaksi. Group B adalah evidence pipeline HTTP loopback setelah prasyarat disiapkan,tanpa browser/jaringaneksternal/registrasi→payment.
\n'''+testtable,
    '03_microbenchmark_analysis.md':'# Microbenchmark Analysis\n\n'+main+'\n'+eff+'''
Batchpenuh berbagi overheadtransaksi dan pencatatanroot/event di antara banyakrecord. Seluruhrecord tetap divalidasi onchain dengan signature,nonce,receipt,scope dan duplicatechecks; totalvalidasi O(n). Atribusi gas spesifik opcode tidak diukur, sehingga mekanisme overheadsharing merupakan interpretasi sesuai implementasi, bukan profilopcode terpisah. Gas adalah unitkomputasi jaringan privat,bukan biaya uang.

Throughputserial sekitar0,3333;3,3343;10,0373record/s adalah hasil driver satu transaksiinflight; tidak menyatakan kapasitasmaksimumjaringan. Tidak ada pengukuran storagekontrak terisolasi atau klaim penghematanledger.
''',
    '04_workload_and_latency_analysis.md':'# Workload and Latency Analysis\n\n'+main+'''
Pada0,2record/s intervaldatang5detik melampaui timeout2detik sehingga batchaktualsingleton. JalurMerkle tetap membayar overheadbatch/root di samping validasirecord; gas/record lebih tinggi. Target10dan30 tidak memaksa antrean menunggu penuh. Keduanya berjalan pada ukuranaktual serupa,menjelaskan kemiripan gas danlatency; variasiblock timing/admission tetap ada.

Pada1record/s,laikudatang melebihi laiservis individualserial~0,333record/s. Antreanbertambah selama jendelarunpendek dan P95 naik. Batching menggabungkanrecord yang tiba selama waktu tunggu/konfirmasi sehingga mengurangi backlogdriver. Ini overload finitewindow,bukan bukti kapasitasmaksimum. actual batch dan flushreason dihitung per transaksi,tidak disamakan target.

Timeout adalah ambangpemilihan FIFO2detik,bukan SLAkonfirmasi. Staging,admission,pemilihan,dispatch danreceipt menambah durasi; overshoot/backlog disimpan. Groupsteady tetap disebut kandidat,belum eksperimensteady-statepanjang. P95 dari30record sensitif terhadapbeberapaobservasiakhir.
''',
    '05_merkle_proof_analysis.md':'''# Merkle Proof Analysis

proof_run_statistics.csv menyajikan mean per run: bytespayloadsibling=32*jumlahsibling,bytesJSONproofyangtercatat,bytesbundleJSONcompactyangdihitungulang,latencyTS danPythononline. Bundlebytes adalah serialisasi compactyangdidefinisikan scripts,bukan bytewireHTTP aktual atau dokumenasli. Hashcanonical/file/signature/leaf tetap mengikuti schema2.

Treeconstruction_ms per transaksi mencakup pohon dansemuapathproof. Nilai identik pada setiap record dalambatch tidak dijumlahkan; analisis menggunakan satu nilai transaksi. Tidak tersedia waktu pureproofgeneration terpisah dari treebuild. TSverification adalah kriptografilokal; Pythononlineverification mencakup cryptography+RPCautentik,startupprosesdikecualikan. Durasikeduanya bukan perbandingan bahasapemrograman yang setara. Inclusionproof tidak membuktikan kebenaranpengirimanfisik.
''',
    '06_resource_and_failure_analysis.md':f'''# Resource and Failure Analysis

Terdapat {coverage} sampelresource terkait45 run valid; {native} diantaranya memuatnilai currentBGN. Native sampling lebihjarang; setiaprun memiliki coverage, tetapi tidak berarti peakkejadian tertangkap. RAMhosttersedia minimum {memmin:.3f}GiB; committedWindows maksimum {commitmax:.3f}GiB padajendelarun valid. Cakupanwaktu:measurement-started hingga resultcompleted,termasukwarm-up danverifikasi,setupdikecualikan. resource_run_statistics.csv melaporkan missingness melalui n terpisah.

PagefileCurrentUsage(MB),PagesPersec,PageReads/WritePersec dipertahankan; PagesPersec bukan ukuranpagefileI/O spesifik. TotalRAMfisik dancommitlimit/configpagefile tersedia pada frozenprotocol. memory.current berbeda dari Dockerworkingset; lifetimepeak tidakdisamakan peaksampel. anon/file bukan atribusilengkapnative/off-heap. StatistikprocessCPU cumulative tidakdipakai sebagai persenCPUper run.

{len(excluded)} matched groupattempt invalid dipertahankan; {len(failures)} filebuktifailure/interruption teridentifikasi. Alasan/counterpada timestamp insiden harus dibaca darievidence,tidak disimpulkan dari sampelvalidakhir. Beberapaguardpressure dipicu tanpaOOM; OOMPhase8 tidak digabung denganmain. Interrupteduser danfailedguard tidak dihapus; seluruhanggota matched groupdiulang namespacebaru. Nativeattribution belum lengkap. Protokolbudgetv1.1 mengubah batasoperasional/forecast,bukanmetrik/security/matriks.

storage_observations.csv menghitung ukuranfisikdirektoriBGN dan sharedPostgreSQL sebelum/sesudah seluruhfase(warm-uptermasuk). Compaction,log,cache danaktivitasshared ikut berkontribusi; tidakmewakili isolatedsmartcontractstorage atau buktistorage-saving.
''',
    '07_hypothesis_evaluation.md':'''# Hypothesis Evaluation

1. Fullbatch menurunkan gas/record: didukung secara deskriptif dalamGroup A,sesuai efekberpasangan lima blok. Tidak ada klaimsignifikansi5%.
2. Batching selalu lebihhemat: tidakdidukung; singletonpada0,2record/s meningkatkan gas/record.
3. Batching mengurangidampakoverload serial: didukung bersyarat pada1record/s,30record/run dandriverini. Generalisasikejaringanparalel belum diukur.
4. Target30 selalu lebihbaik dari10: tidakdidukung untuk seluruhworkload; timeoutmenghasilkan ukuranaktualserupa padaGroup B.
5. Storage/biaya uang/ketepatan pengiriman meningkat: tidak diukur dengan desainini dan tidak diklaim.
''',
    '08_threats_to_validity.md':'''# Threats to Validity

Internal:append-onlyledger bertumbuh;urutancounterbalanced tetapmembawa cache/compaction/blockalignment. Rollingrestart memulihkanJVM tetapi tidakmembuktikan OScachedingin. Resourceguard/invalidation dapat menyeleksi kondisi stabil; attemptgagal dipertahankan dan selectionrisk diungkap. Monitoring danRPCverifikasi mempengaruhihost; tidak ada hostkontrol terpisah.

Construct:gasjaringan privat bukan fee;serialthroughput bukan capacity. Group B hanyaevidence pipelineHTTP loopback;prasyaratbusiness danbrowserdikecualikan. Group Areadinessorigin berbeda dariGroup Barrivalorigin. Proofonline termasukRPC;storagefisikshared bukanisolatedstate. Group B P95 dari30record tidakmengestimasi tailsustainedload secara kuat.

External:empatcontainer pada satulaptop bukan empat institusifisik; workload satuSPPG/vendor/sekolah/procurement/signer; data synthetic; satu konfigurasiBesu/QBFT/blockperiod. Tidak menggeneralisasikan gas ke institusiheterogen atau platformlain. Lima paired block membatasi presisi dan inference. Crashstop dan digitalvalidation tidakmembuktikan ketahanan terhadap arbitraryByzantine atauphysicalfraud.

Academic:adaptasiPBFT→QBFT danketersediaandokumenAF3 tetap mengikuti statuspendingPhase9. Ini bukanfullAF3complianceclaim. PilotPhase8,preflight danreliability tidak digabung ke hasilmain.
''',
    '09_publication_ready_tables.md':'# Publication-Ready Tables\n\n'+main+'\n'+eff+'\nSumber: perhitunganulang raw CSV; n=5 paired block independen per workload. Unitgas adalah gas/recordditerima; P95 adalah mean dari lima P95run dalamdetik. SD danrentang lengkap berada pada descriptive_statistics.csv.\n',
    '10_research_findings.md':'# Research Findings\n\n'+eff+'''
Temuanutama bersyarat:amortisasioverhead membantu full batch; jedatimeout bisa menghasilkan singletonyanglebihmahal; overloadserial meningkatkan antreanindividual. Angkaoutcomeprimer disilang cek dengan referensiplanner setelah perhitungan dari CSV; tidak ada hasilreferensi dijadikanoutputkonstan.

Interpretasi dibatasi pada desain45run yangditerima. Tidak diklaim signifikansi5%,financialsaving,productionreadiness,storage-saving,ketahanan arbitraryByzantine atau pencegahan seluruh fraud. Manuskripakhir tidak ditulis/dikirim padafaseini.
''',
    '11_reproducibility_guide.md':'''# Reproducibility Guide

Jalankan offline dari workspace: `python phase-10-report/scripts/analyze.py`. Python3 dan Matplotlib diperlukan; versiruntime aktual ada pada runtime_versions.json. Tidak ada Docker/RPC/Node/blockchainexperiment yang dijalankan scripts.

Input relatif `phase-9-report/stage-9b/main/analysis/*.csv` dan fixturevalid dari campaign.json. Resolver memakai namaakhir runagar pathWindowshistoris tidakmenghalangi relocation. Arsip menyertakan source-data; untukreproduksi pindahkan isi source-data ke phase-9-report/stage-9b di rootworkspace. Salin scripts ke phase-10-report/scripts. JSONangka menggunakan floatIEEE754,double; totalgas dihitunginteger. Kuantilinterpolasilinear dan equalitygas bukan estimasi. Inputchecksumsebelum/sesudah ada pada raw_data_checksums.json dan analysis_validation.json.

Script menolak ketidaksesuaian checksumprotokol,counts,relation,referensi danphase. OutputCSV/JSON deterministik kecualitimestamp/metadataarsip. Outcome dihitung ulang independen tanpa mengimpor analyzerPhase9. sensitivitytest enumerasi32tanda tanpa RNG. SemuafiguresPNG350dpi danSVG; captionpada figure_captions.json. Rawdatatidak diubah. CheckpointPhase10tersendiri mempertahankan arsipPhase9; Phase11 tidakdimulai.
'''}
    texts.update({
    '01_data_validation.md':'''# Independent Data Validation

Seluruh outcome primer dihitung ulang dari raw_transactions.csv dan raw_records.csv. Analisis tidak mengimpor analyzer Phase 9. Hasilnya mengonfirmasi 45 run valid dalam 15 kelompok pembanding, 15.750 record terukur, 750 warm-up yang dikecualikan, dan 6.310 transaksi anchoring terukur.

Pemeriksaan meliputi checksum protokol main-execution-v1.1, matriks main-proposal-v1.2, keunikan hash dan evidence ID, hubungan transaksi–record–proof, status receipt, jumlah gas, ukuran batch aktual, elapsed time, P50/P95, throughput, dan kesamaan workload logis antar metode berpasangan. Identitas, payload, signature, leaf, serta digest dokumen diperiksa terhadap fixture. Seluruh nilai referensi planner digunakan sesudah perhitungan sebagai cross-check, bukan sebagai output konstan. Tidak ditemukan selisih di luar pembulatan referensi.

Sebanyak 16.500 package memiliki catatan verifikasi Python/RPC yang valid dari Phase 9. Phase 10 memeriksa catatan dan relasinya secara offline; tidak melakukan verifikasi online baru. Seluruh assertion ada pada analysis_validation.json. Manifest input dan pemeriksaan ulang setelah analisis menunjukkan raw data tidak berubah. Desain 1.000 record v1.3 tidak digunakan.
''',
    '02_statistical_methodology.md':'''# Statistical Methodology

Unit eksperimen independen adalah lima paired block untuk setiap workload. Record merupakan observasi tersarang dan tidak digunakan sebagai repetisi independen. Gas per record adalah jumlah gas receipt anchoring terukur dibagi jumlah record yang diterima. Warm-up dikecualikan dari seluruh outcome primer.

P50/P95 dihitung dalam setiap run menggunakan interpolasi linear pada posisi (n−1)p. Lima nilai run kemudian diringkas dengan mean, median, sample SD (penyebut n−1), minimum, maksimum, P50, dan P95. Throughput adalah jumlah record atau transaksi dibagi elapsed time fase pengukuran. Elapsed time dihitung ulang dari completion offset terakhir dan dibandingkan dengan batas timer dalam result.json.

Efek berpasangan dihitung sebagai Y−X, 100(Y/X−1), dan ln(Y/X). Seluruh efek per block dan konsistensi arahnya dilaporkan. Group A memakai gas per record sebagai outcome primer; Group B memakai P95 latency per run. Kandidat steady-state dan overload dianalisis terpisah.

Uji sign-flip dua sisi merupakan analisis sensitivitas eksploratori: seluruh 32 konfigurasi tanda dienumerasi dan dibandingkan terhadap nilai absolut mean selisih teramati. Asumsinya adalah block independen serta exchangeability atau simetri tanda selisih di bawah hipotesis nol. Asumsi ini tidak otomatis terbukti. Minimum p dua sisi adalah 0,0625; tidak ada hasil yang mendukung klaim signifikansi pada 5%. Sembilan perbandingan dilaporkan tanpa memilih uji atau hasil yang menguntungkan. Tidak ada klaim signifikansi family-wise.

Group A menganggap seluruh dossier sudah siap pada awal fase sehingga latency record mengandung waktu menunggu urutan serial. Group B memakai waktu kedatangan record pada pipeline evidence melalui HTTP loopback. Batas keduanya berbeda dan tidak boleh disamakan dengan latency transaksi tunggal atau workflow registrasi sampai pembayaran.
\n'''+testtable,
    '03_microbenchmark_analysis.md':'# Microbenchmark Analysis\n\n'+main+'\n'+eff+'''
Pada batch penuh, overhead transaksi dan pencatatan komitmen dibagi ke beberapa record. Mean gas per record dan efek berpasangan di atas dihitung dari raw receipt gas. Batch 10 dan Batch 30 menunjukkan gas lebih rendah pada kelima pasangan Group A. Ini merupakan temuan deskriptif dengan lima block, bukan klaim signifikansi 5%.

Validasi setiap record tetap dilakukan: signature, nonce, scope, school receipt, dan duplicate checks tidak dihapus. Total validasi batch tetap O(n). Penjelasan amortisasi overhead sesuai dengan implementasi, tetapi atribusi gas per opcode tidak diukur secara terpisah.

Observed serial throughput sekitar 0,3333, 3,3343, dan 10,0373 record/detik berasal dari driver dengan satu transaksi in flight. Angka ini tidak mengukur kapasitas maksimum jaringan. Gas pada jaringan privat merupakan satuan komputasi, bukan biaya uang. Tidak ada kesimpulan penghematan storage dari hasil gas.
''',
    '04_workload_and_latency_analysis.md':'# Workload and Latency Analysis\n\n'+main+'''
Pada 0,2 record/detik, interval kedatangan lima detik lebih panjang daripada timeout dua detik. Batch aktual menjadi singleton. Jalur Merkle tetap menanggung overhead batch/root selain validasi record sehingga gas per record meningkat. Target 10 dan 30 tidak memaksa antrean menunggu penuh; kemiripan ukuran aktual menjelaskan kemiripan gas pada kedua target.

Pada satu record/detik, laju kedatangan melampaui laju layanan individual serial sekitar 0,333 record/detik. Antrean meningkat selama run pendek dan P95 individual bertambah. Batching menggabungkan record yang datang selama penantian atau konfirmasi dan mengurangi backlog pada driver ini. Temuan tersebut berlaku untuk overload finite-window dan tidak mengukur kapasitas maksimum blockchain.

Timeout dua detik adalah ambang pemilihan FIFO, bukan jaminan waktu konfirmasi. Staging, admission, dispatch, dan konfirmasi menambah durasi. Kuantil waktu tunggu, overshoot, dan backlog tetap dilaporkan pada run_level_results.csv serta descriptive_statistics.csv. Actual batch size dan flush reason berasal dari transaksi aktual.

Group B mengukur pipeline evidence HTTP loopback setelah prasyarat bisnis selesai. Browser, jaringan eksternal, dan rangkaian registrasi hingga pembayaran tidak tercakup. Kondisi 0,2 record/detik tetap disebut kandidat steady-state karena 30 record per run belum membuktikan kestabilan jangka panjang. P95 dari 30 record sensitif terhadap observasi akhir.
''',
    '05_merkle_proof_analysis.md':'''# Merkle Proof Analysis

proof_run_statistics.csv menyajikan mean per run untuk ukuran sibling payload, ukuran JSON proof, ukuran bundle JSON compact, waktu verifikasi TypeScript, waktu verifikasi Python online, serta waktu konstruksi tree dan seluruh proof per transaksi.

Payload proof dihitung sebagai 32 byte dikali jumlah sibling. Angka ini tidak mencakup metadata, signature, record, atau dokumen. Ukuran bundle JSON dihitung menggunakan serialisasi compact yang ditentukan script; bukan ukuran wire HTTP yang diukur. Dokumen asli juga tidak termasuk dalam bundle tersebut.

tree_construction_ms mencakup pembangunan tree dan semua path proof. Analisis menggunakan satu nilai per transaksi, bukan menjumlahkan salinan nilai tersebut pada semua record. Waktu pembuatan proof murni yang terpisah dari tree construction tidak tersedia. Verifikasi TypeScript merupakan operasi lokal, sedangkan pengukuran Python mencakup kriptografi dan RPC autentik serta mengecualikan startup proses. Keduanya tidak dapat dibaca sebagai perbandingan performa bahasa yang setara.

Keberhasilan proof membuktikan integritas dan hubungan dengan komitmen yang diverifikasi pada Phase 9; tidak membuktikan kebenaran pengiriman fisik makanan.
''',
    '07_hypothesis_evaluation.md':'''# Hypothesis Evaluation

| Hipotesis operasional | Evaluasi berdasarkan data |
|---|---|
| Batch penuh mengurangi gas per record | Didukung secara deskriptif pada lima pasangan Group A. |
| Batching selalu lebih hemat gas | Tidak didukung; singleton pada 0,2 record/detik memakai gas lebih tinggi. |
| Batching mengurangi latency pada overload serial | Didukung bersyarat pada satu record/detik dan jendela 30 record per run. |
| Target 30 selalu lebih baik daripada 10 | Tidak didukung untuk seluruh workload; ukuran aktual Group B serupa. |
| Gas lebih rendah berarti storage atau biaya uang lebih rendah | Tidak diukur dan tidak diklaim. |
| Integritas kriptografis membuktikan ketepatan pengiriman fisik | Tidak didukung oleh desain eksperimen digital ini. |

Label di atas adalah evaluasi operasional hasil eksperimen, bukan pernyataan bahwa rumusan hipotesis akademik telah disetujui dosen. Uji sensitivitas tidak menghasilkan signifikansi pada 5%.
''',
    '08_threats_to_validity.md':'''# Threats to Validity

Validitas internal: ledger append-only bertumbuh sepanjang eksperimen. Urutan yang diseimbangkan tidak menghapus efek cache, compaction, atau posisi terhadap produksi block. Rolling restart memulai ulang JVM tetapi tidak membuktikan OS cache dingin. Resource guard dan invalidasi memilih kondisi run yang valid; potensi selection effect harus diungkap meskipun semua attempt gagal dipertahankan. Monitoring dan verifikasi RPC juga memakai host yang sama.

Validitas konstruk: gas bukan biaya uang dan throughput serial bukan kapasitas jaringan. Group B hanya mengukur pipeline evidence melalui loopback, tanpa browser atau prasyarat bisnis. Origin waktu Group A berbeda dari Group B. Verifikasi Python mencakup RPC, sementara storage fisik shared tidak sama dengan isolated contract state. P95 dari 30 record tidak mewakili tail latency beban berkelanjutan secara kuat.

Validitas eksternal: empat validator berupa container pada satu laptop, bukan empat institusi fisik independen. Fixture memakai satu SPPG, vendor, sekolah, procurement, dan signer aplikasi. Data seluruhnya sintetis; hanya satu konfigurasi Besu/QBFT diuji. Hasil gas tidak digeneralisasikan ke workload institusi heterogen atau platform lain. Lima paired block membatasi presisi dan inferensi. Pengujian crash-stop tidak membuktikan ketahanan arbitrary Byzantine.

Dependensi akademik: persetujuan adaptasi PBFT ke QBFT dan keterbatasan dokumen AF3 mengikuti status laporan sebelumnya. Analisis ini tidak mengklaim full AF3 compliance atau production readiness. Data pilot, calibration, reliability, dan preflight tidak digabung ke hasil utama.
''',
    '09_publication_ready_tables.md':'# Publication-Ready Tables\n\n'+main+'\n'+eff+'\nTabel berasal dari perhitungan ulang raw CSV. n=5 paired block independen per workload. P95 yang ditampilkan adalah mean dari lima P95 run dalam detik. SD, rentang, kuantil, setiap hasil run, dan setiap efek pasangan tersedia pada CSV. Group A P95 mengandung waktu menunggu urutan dossier; batasnya berbeda dari Group B.\n',
    '10_research_findings.md':'# Research Findings\n\n'+eff+'''
Temuan numerik terkonfirmasi adalah penurunan gas per record pada batch penuh, kenaikan gas pada singleton batch di kondisi kedatangan rendah, dan P95 individual yang lebih tinggi pada overload serial. Semua nilai cocok dengan cross-check planner dalam toleransi pembulatan.

Interpretasi yang didukung bersyarat adalah amortisasi overhead ketika batch penuh dan pengurangan backlog pada driver serial ketika laju kedatangan melampaui laju layanan individual. Target batch saja tidak menjamin ukuran aktual; kebijakan timeout menentukan pembentukan batch pada Group B.

Tidak diukur: kapasitas maksimum jaringan, biaya uang, isolated contract storage, kebenaran pengiriman fisik, dan ketahanan terhadap arbitrary Byzantine. Tidak ada klaim signifikansi 5%, production readiness, atau pencegahan seluruh fraud. Manuskrip akhir belum ditulis atau dikirim. Phase 11 tidak dimulai.
''',
    '11_reproducibility_guide.md':'''# Reproducibility Guide

Jalankan dari root workspace: `python phase-10-report/scripts/analyze.py`. Python 3 dan Matplotlib diperlukan; versi aktual dicatat pada runtime_versions.json. Script tidak menjalankan Docker, Node.js, RPC, atau transaksi blockchain.

Input berada pada `phase-9-report/stage-9b`. Arsip review menyertakan folder source-data: pindahkan isinya ke lokasi tersebut untuk reproduksi pada workspace baru. Salin folder phase-10-report ke root workspace yang sama. Resolver memakai nama akhir direktori run agar path Windows historis tidak menghambat pemindahan data.

Total gas dihitung dengan integer; rasio dan durasi menggunakan float IEEE754. Kuantil memakai interpolasi linear dan uji sensitivitas mengenumerasi semua 32 konfigurasi tanda tanpa RNG. Script menolak ketidaksesuaian checksum protokol, counts, relasi data, fase, dan nilai referensi. Input checksum diperiksa kembali pada akhir analisis. Output numerik deterministik; timestamp dan metadata arsip dapat berubah.

Semua grafik tersedia sebagai PNG 350 dpi dan SVG. Caption memuat satuan, ukuran sampel, dan batas pengukuran. Checkpoint Phase 10 disimpan terpisah untuk mempertahankan bukti Phase 9. Tidak ada eksperimen yang perlu diulang dan tidak ada Phase 11 otomatis.
'''
    })
    texts['06_resource_and_failure_analysis.md']=f'''# Resource and Failure Analysis

Terdapat {coverage} sampel resource untuk 45 run valid; {native} di antaranya memuat memory.current BGN. Setiap run mempunyai coverage, tetapi interval sampling tidak menjamin peak kejadian tertangkap. Statistik n pada resource_run_statistics.csv menunjukkan cakupan setiap metrik secara terpisah. Jendela mencakup measurement-started sampai result.completed, termasuk warm-up dan verifikasi, tetapi mengecualikan setup.

Minimum RAM host tersedia adalah {memmin:.3f} GiB dan maksimum Windows committed memory {commitmax:.3f} GiB pada jendela run valid. Total RAM, commit limit, dan konfigurasi pagefile tersedia pada protokol frozen. Pagefile CurrentUsage memakai MB; PagesPersec adalah aktivitas paging sistem dan tidak boleh dianggap sebagai I/O pagefile saja.

memory.current berbeda dari Docker working set. Maksimum sampel current berbeda dari lifetime memory.peak. Kategori anon dan file membantu diagnosis tetapi tidak memberikan atribusi native/off-heap lengkap. CPU proses yang tercatat kumulatif tidak ditafsirkan sebagai persen CPU per run.

Terdapat {len(excluded)} attempt kelompok invalid dan {len(failures)} file bukti kegagalan/interupsi. Insiden guard terjadi ketika memori cgroup mendekati cap; bukti yang tercatat menunjukkan counter OOM nol pada insiden tersebut. Jangan menyimpulkan status OOM dari sampel akhir atau exit code saja. Interupsi oleh pengguna dan kegagalan resource dibedakan. Seluruh anggota kelompok terdampak diulang dengan namespace baru; hasil lambat yang valid tetap masuk analisis. Bukti OOM Phase 8 tidak dipool dengan main.

storage_observations.csv mencatat perubahan ukuran fisik direktori BGN dan shared PostgreSQL. Jendelanya mencakup warm-up. Compaction, log, metadata, dan aktivitas shared ikut mempengaruhi ukuran; ini bukan pengukuran isolated contract state dan tidak membuktikan storage saving. Revisi protokol v1.1 mengubah budget dan forecast operasional, bukan matriks, keamanan, atau batas metrik.
'''
    for name,text in texts.items():(out/name).write_text(text,encoding='utf-8')
    (out/'figure_captions.md').write_text('# Figure Captions\n\n'+'\n\n'.join(f"**{x['figure']}** — {x['caption']}" for x in captions),encoding='utf-8')
