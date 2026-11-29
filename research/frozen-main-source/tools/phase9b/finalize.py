"""Generate reports/charts/sanitized archive from complete main observations only."""
from pathlib import Path
import json,hashlib,datetime,zipfile,subprocess,csv,re
ROOT=Path(__file__).resolve().parents[2];R=ROOT.parent/'phase-9-report/stage-9b'
load=lambda p:json.loads(p.read_text(encoding='utf-8-sig'))
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,x):p.write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
def main():
    subprocess.run(['node','-e',"require('./tools/phase9b/policy.cjs').sourceGate()"],cwd=ROOT,check=True)
    s=load(R/'main/analysis/final-experiment-summary.json');assert s['validRuns']==45 and s['measuredRecords']==15750 and s['warmupExcluded']==750 and s['independentlyVerifiedPackages']==16500
    protocol=load(R/'execution-protocol.json');runs=s['runLevelResults'];effects=s['pairedEffectSummaries'];now=datetime.datetime.now(datetime.timezone.utc).isoformat()
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    charts=R/'charts';charts.mkdir(exist_ok=True)
    for group,metric,label in [('A','gas_per_accepted_record','Gas / accepted measured record'),('B-steady','e2e_p95_ms','Run P95 evidence-pipeline latency (ms)'),('B-overload','e2e_p95_ms','Run P95 evidence-pipeline latency (ms)')]:
        fig,ax=plt.subplots(figsize=(8,4.5))
        for b in range(1,6):
            rs=[next(x for x in runs if x['group']==group and x['paired_block']==b and x['target_batch_size']==n) for n in [1,10,30]]
            ax.plot([0,1,2],[x[metric] for x in rs],marker='o',label=f'Paired block {b}',linewidth=1)
        ax.set_xticks([0,1,2],['Individual','Batch 10','Batch 30']);ax.set_ylabel(label);ax.set_title(f'Main Group {group}: five paired run-level observations');ax.grid(axis='y',alpha=.2);ax.legend(fontsize=8);fig.tight_layout();fig.savefig(charts/f'{group}-paired-primary.png',dpi=180);plt.close(fig)
    table='| Run | Group | Batch target | Gas/record | P95 E2E ms (boundary per group) | Actual batch mean |\n|---|---|---:|---:|---:|---:|\n'+''.join(f"| {r['run_id']} | {r['group']} | {r['target_batch_size']} | {r['gas_per_accepted_record']:.2f} | {r['e2e_p95_ms']:.2f} | {r['actual_batch_size_mean']:.2f} |\n" for r in runs)
    tableA='\n'.join(line for line in table.split('\n') if not line.startswith('| main-') or ' | A | ' in line)
    tableB='\n'.join(line for line in table.split('\n') if not line.startswith('| main-') or ' | B-' in line)
    effect_table='| Group | Base | Comparison | n paired blocks | Mean relative effect (%) | Median relative effect (%) |\n|---|---:|---:|---:|---:|---:|\n'+''.join(f"| {e['group']} | {e['base_batch_size']} | {e['comparison_batch_size']} | {e['independent_paired_blocks']} | {100*e['relative_effects']['mean']:.3f} | {100*e['relative_effects']['median']:.3f} |\n" for e in effects)
    common='\n\nSumber: `main/analysis/final-experiment-summary.json`, CSV mentah dan direktori `main/runs`. Warm-up dikecualikan dari outcome primer. Pilot, calibration, reliability dan preflight tidak digabung.\n'
    docs={
      '01_environment_readiness.md': '# Environment Readiness\n\nKonfigurasi aktual per run berada pada `main/control/<run>/readiness.json` dan `post-run-readiness.json`. WSL 3GB, empat validator QBFT, cap512MiB dan heap256MiB dipertahankan. Pagefile dan commit limit terikat protokol; perubahan menahan eksekusi. Sampel lengkap termasuk kegagalan baca berada pada `evidence/resource-stream.jsonl`. Docker working set tidak disamakan dengan total cgroup.\n',
      '02_approved_execution_protocol.md':'# Approved Execution Protocol\n\nProposal v1.2 dipertahankan byte demi byte dengan SHA-256 `ca804e4285f0ac891186e4277bc4217ce5375caab921516cca76635bdce48d03`. Protokol pelaksanaan terpisah adalah `execution-protocol.json` dengan checksum pada `execution-protocol.sha256`. Matriks tepat45run,15.750recordterukur dan750warm-up; urutan asli dipertahankan. Tidak ada eskalasi5.000/10.000record.\n',
      '03_dataset_specification.md':'# Dataset Specification\n\nSeed, manifest per run, isi dokumen sintetis, quantity dan logical ID tersimpan pada fixture masing-masing. Workload pasangan berbagi karakteristik logis, tetapi alamat deployment, ID, domain signature dan nonce fresh. Satu SPPG/vendor/sekolah/procurement/signer per fixture adalah batas generalisasi. Tidak ada data siswa atau dana nyata.\n',
      '04_benchmark_implementation.md':'# Benchmark Implementation\n\nRunner khusus `tools/phase9b` memakai komponen hardened Stage9A tanpa mengubah sumber terdahulu. Hash dipersist sebelum broadcast; recorder hash-chained incremental di-fsync; snapshot array hanya sekali pada akhir run. Main menggunakan proses baru dan schema PostgreSQL terisolasi per konfigurasi. Rolling restart menjaga tiga validator dan prefix canonical, tanpa menghapus blockchain. GroupA menutup sesi HTTP yang tidak terpakai sebelum timer; transaksi anchoring tetap EVM langsung.\n',
      '05_microbenchmark_results.md':'# Anchoring Microbenchmark Results\n\nOutcome primer GroupA adalah total gas transaksi anchoring terukur dibagi accepted record. Semua batchA penuh;990record habis dibagi10 dan30. Gas adalah satuan eksekusi, bukan biaya transaksi finansial.\n\n'+tableA,
      '06_evidence_pipeline_results.md':'# Evidence Pipeline Results\n\nGroupB menggunakan HTTP loopback aktual setelah prasyarat bisnis disiapkan. Outcome primer adalah P95 E2E per run, terpisah untuk kandidat steady-state0,2record/s dan overload1record/s. Tidak mencakup registrasi hingga pembayaran atau browser. Targetbatch tidak selalu sama dengan actualbatch. Ambang FIFO2detik bukan SLA selesai; staging, admission, timeout overshoot, backlog dan flushreason tersedia pada CSV.\n\n'+tableB,
      '07_independent_verification.md':f"# Independent Verification\n\n{s['independentlyVerifiedPackages']} package main termasuk warm-up lolos verifier Python terhadap komitmen RPC autentik. Semua receipt anchoring dan runtimecode dibandingkan pada empat RPC. Hasil perrecord ada di `python-verification.json`; timer Python mencakup kriptografi dan RPC, bukan startup proses. Inclusionproof tidak membuktikan kebenaran fisik pengiriman.\n",
      '08_resource_utilization.md':'# Resource Utilization\n\nResource mentah dan perrun baseline/postrun dipertahankan. `memory.current`, lifetimepeak, OOMcounter, anon/file, GC dan compaction dicatat; atribusi native/offheap belum lengkap. Ukuran fisik direktori BGN/shared PostgreSQL mencakup metadata, log, compaction dan aktivitas lain; tidak dianggap pengukuran storage kontrak terisolasi. Tidak disimpulkan penghematan storage dari gas.\n',
      '09_statistical_analysis.md':'# Descriptive Paired Analysis\n\nUnit independen adalah lima pairedblock. `paired_effects.csv` melaporkan setiap selisih, efek relatif dan logratio; ringkasan mean/median/sampleSD/rentang ada pada JSON. Kuantil interpolasi linear(n-1)p; SD sampel(n-1). P50/P95 dihitung dalam run dahulu, baru diringkas antar lima run. Tidak ada klaim signifikansi atau kapasitas blockchain maksimum. Grafik hanya menampilkan45hasilrun aktual.\n\n'+effect_table,
      '10_failures_and_exclusions.md':'# Failures and Exclusions\n\nSemua attempt gagal/interupsi dipertahankan. Preflight awal mengalami sampel CIM tidak lengkap; perbaikan tidak memperbarui timestamp sampel valid lama dan tetap menerapkan batas freshness. Interupsi implementasi GroupA disimpan terpisah. Kegagalan main dan invalidasi matchedgroup ada pada `main/paired-group-validity.json` serta `main/analysis/invalid_attempts.csv`. Run lambat yang valid tidak dikeluarkan.\n',
      '11_reproducibility.md':'# Reproducibility\n\nLihat `tools/phase9b/README.md`. Source frozen dan checksum ada pada `main-runner-source-manifest.json`; lockfile mempertahankan dependency. Rahasia lokal tidak dikemas. Persistensi append-only tidak dihapus untuk reset. OS cache tidak dinyatakan dingin. CSV memisahkan phasewarmup dan measured serta identitas run/pairedblock.\n',
      '13_remaining_blockers.md':'# Remaining Blockers\n\nMatriks teknis lengkap telah tervalidasi. Review statistik independen terhadap arsip tetap menjadi langkah berikutnya. Persetujuan akademik QBFT serta keterbatasan sumber AF3 tetap mengikuti laporan terdahulu. Tidak ada izin otomatis memulai Phase10.\n',
      '12_acceptance_and_limitations.md':'# Acceptance and Limitations\n\nKoleksi matriks dan validasi angka selesai; hasil bersifat laboratorium satu host. Persetujuan akademik adaptasi PBFT ke QBFT dan dokumen AF3 yang belum tersedia tetap pending sesuai laporan terdahulu. Tidak mengklaim productionreadiness, pencegahan seluruh fraud fisik, financialsavings, ataupun generalisasi ke workload institusi heterogen. Phase10 tidak dijalankan.\n'
    }
    for name,text in docs.items():(R/name).write_text(text+common,encoding='utf-8')
    status={'stage':'9B','phase':9,'status':'COMPLETE','completedUtc':now,'validRuns':45,'measuredRecords':15750,'excludedWarmupRecords':750,'verifiedPackages':16500,'measuredTransactions':s['uniqueMeasuredTransactions'],'proposalSHA256':s['proposalSHA256'],'protocolSHA256':s['protocolSHA256'],'academicApprovals':'Pending as documented;laboratory technical gate only','phase10Started':False}
    write(R/'phase9_status.json',status)
    cp=load(R/'execution_checkpoint.json');cp.update(status='COMPLETE',activeRun=None,updatedAt=now,nextAction='Independent statistical review ofsanitized Stage9B archive;do not begin Phase10');write(R/'execution_checkpoint.json',cp)
    archive=ROOT.parent/('phase-9-report/stage9b_review_bundle-'+datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'.zip');files=[]
    for f in R.rglob('*'):
        if f.is_file() and not f.name.endswith(('.tmp','.invalid.json')) and f.name not in ['latest-resource.json','latest-native.json','controller.lock'] and '__pycache__' not in str(f):files.append((f,'stage-9b/'+str(f.relative_to(R)).replace('\\','/')))
    for f in protocol['sourceChecksums']:files.append((ROOT/f,'source/'+f))
    pattern=re.compile(rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----')
    for f,_ in files:
        if f.suffix in ['.json','.jsonl','.log','.pem','.key','.env','.cjs','.ts','.py']:
            with f.open('rb') as stream:
                for chunk in iter(lambda:stream.read(1024*1024),b''):assert not pattern.search(chunk),'Privatekey material detected;refuse archive'
    with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for f,name in files:z.write(f,name)
    archive.with_suffix('.zip.sha256').write_text(sha(archive)+'  '+archive.name+'\n')
    print(json.dumps({'status':'COMPLETE','archive':str(archive),'archiveSHA256':sha(archive),'files':len(files)}))
if __name__=='__main__':
    try:main()
    except Exception as error:
        write(R/'finalization-failure.json',{'timestamp':datetime.datetime.now(datetime.timezone.utc).isoformat(),'type':type(error).__name__,'status':'PARTIAL','nextAction':'Preservepartial outputs;diagnosefinalizationfailure;neverrerunconfirmedtransactions'})
        if (R/'phase9_status.json').exists():
            status=load(R/'phase9_status.json');status['status']='PARTIAL';write(R/'phase9_status.json',status)
        raise
