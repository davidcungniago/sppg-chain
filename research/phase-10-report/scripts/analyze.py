"""Offline independent analysis. Run: python phase-10-report/scripts/analyze.py"""
from pathlib import Path
import csv,json,hashlib,math,statistics,itertools,datetime,sys,zipfile,re
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
BASE=Path(__file__).resolve().parents[2]; OUT=BASE/'phase-10-report'; SOURCE=BASE/'phase-9-report/stage-9b'; RAW=SOURCE/'main/analysis'
EXPECTED='7b572a309cfc71e3c060e481a1158a33df201717ce4ac99fd55d9baca56468b9'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def rows(p):
    with p.open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
def dump(name,x):(OUT/name).write_text(json.dumps(x,indent=2,ensure_ascii=False,allow_nan=False)+'\n',encoding='utf-8')
def export(name,data):
    keys=list(dict.fromkeys(k for r in data for k in r))
    with (OUT/name).open('w',encoding='utf-8',newline='') as f:
        w=csv.DictWriter(f,fieldnames=keys);w.writeheader();w.writerows({k:json.dumps(v,ensure_ascii=False) if isinstance(v,(list,dict)) else v for k,v in r.items()} for r in data)
def quantile(a,p):
    a=sorted(a);z=(len(a)-1)*p;i=int(z);return a[i]+(a[math.ceil(z)]-a[i])*(z-i)
def stats(a):
    a=[float(x) for x in a if x is not None and x!='']
    return dict(n=len(a),mean=statistics.mean(a),median=statistics.median(a),sample_sd=statistics.stdev(a) if len(a)>1 else None,min=min(a),max=max(a),p50=quantile(a,.5),p95=quantile(a,.95)) if a else dict(n=0,mean=None,median=None,sample_sd=None,min=None,max=None,p50=None,p95=None)
checks=[]
def check(name,condition,detail=None):
    checks.append(dict(check=name,passed=bool(condition),detail=detail));assert condition,name
def grouped(data,key):
    out={}
    for r in data:out.setdefault(r[key],[]).append(r)
    return out
def close(a,b,tol=1e-7):return math.isclose(float(a),float(b),rel_tol=tol,abs_tol=tol)
def signflip(ds):
    observed=abs(statistics.mean(ds));perms=[abs(statistics.mean(d*s for d,s in zip(ds,sign))) for sign in itertools.product([-1,1],repeat=len(ds))]
    return sum(v>=observed-1e-10 for v in perms)/len(perms)
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'axes.spines.top':False,'axes.spines.right':False,'svg.fonttype':'none','savefig.dpi':350})
COLORS=['#174B3B','#3979A8','#B87722']; LABELS=['Individual','Batch 10','Batch 30']; GR=['A','B-steady','B-overload']
figdir=OUT/'figures';figdir.mkdir(exist_ok=True);captions=[]
def figure(name,fig,caption):
    fig.tight_layout();fig.savefig(figdir/(name+'.png'),dpi=350);fig.savefig(figdir/(name+'.svg'));plt.close(fig);captions.append(dict(figure=name,caption=caption))
def main():
    protocol=read(SOURCE/'execution-protocol.json');check('execution_protocol_checksum',sha(SOURCE/'execution-protocol.json')==EXPECTED)
    paths=set(RAW.glob('*.csv'))|{SOURCE/'execution-protocol.json',SOURCE/'main/campaign.json',SOURCE/'main/matrix-status.json'}
    campaign=read(SOURCE/'main/campaign.json');check('15_valid_paired_groups',len(campaign['groups'])==15 and all(g['status']=='VALID' for g in campaign['groups']))
    tx=rows(RAW/'raw_transactions.csv');rec=rows(RAW/'raw_records.csv');proof=rows(RAW/'proof_measurements.csv');prior={r['run_id']:r for r in rows(RAW/'experiment_runs.csv')}
    txg=grouped(tx,'run_id');rg=grouped(rec,'run_id');pg=grouped(proof,'run_id');check('45_unique_runs',len(txg)==len(rg)==len(pg)==45)
    check('unique_all_valid_transaction_hashes',len({r['transaction_hash'] for r in tx})==len(tx));check('unique_all_valid_evidence_ids',len({r['evidence_id'] for r in rec})==len(rec))
    check('no_pilot_or_preflight',all(r['cohort']=='main' and r['phase'] in ['measured','warmup'] and r['paired_group_valid']=='true' for r in tx+rec))
    runout=[];proofout=[];generation=[];storage=[];source_dirs=[]
    for config in protocol['matrix']:
        group=next(g for g in campaign['groups'] if config['runId'] in g['members']);directory=SOURCE/'main/runs'/Path(group['results'][config['runId']]).name;source_dirs.append(directory)
        paths.update(p for p in directory.iterdir() if p.is_file() and p.name in ['result.json','dataset.json','run-config.json','proof-packages.json','python-verification.json','four-rpc-verification.json','measurement-started.json'])
        result=read(directory/'result.json');rid=result['id'];t=txg[rid];r=rg[rid];ps=pg[rid];tm=[x for x in t if x['phase']=='measured'];rm=[x for x in r if x['phase']=='measured'];pm=[x for x in ps if x['phase']=='measured']
        check(rid+'_protocol',result['config']['approvedRunId']==config['runId'] and result['config']['attempt']==group['validAttempt'] and len(rm)==config['measuredRecords'] and len(r)-len(rm)==config['warmupRecords'])
        check(rid+'_counts_and_phase',all(int(x['paired_block'])==config['pairedBlock'] and int(x['target_batch_size'])==config['targetBatchSize'] and float(x['arrival_rate_rps'])==config['arrivalRateRps'] for x in t+r))
        byhash={x['transaction_hash']:x for x in t};byproof={x['evidence_id']:x for x in ps};check(rid+'_proof_unique',len(byproof)==len(ps)==len(r))
        for h,rr in grouped(r,'transaction_hash').items():
            check(rid+'_'+h+'_binding',h in byhash and len(rr)==int(byhash[h]['accepted_records'])==int(byhash[h]['actual_batch_size']) and all(x['phase']==byhash[h]['phase'] and x['evidence_id'] in byproof and byproof[x['evidence_id']]['phase']==x['phase'] for x in rr))
        check(rid+'_receipts_success',all(int(x['status'])==1 for x in t))
        if config['group']=='A':check(rid+'_full_batches',all(int(x['actual_batch_size'])==config['targetBatchSize'] for x in t))
        check(rid+'_batch_bound',all(1<=int(x['actual_batch_size'])<=config['targetBatchSize'] for x in t))
        packages=read(directory/'proof-packages.json');py=read(directory/'python-verification.json');dataset=read(directory/'dataset.json');check(rid+'_python_recorded_valid',py['allValid'] and py['count']==len(r) and all(x['valid'] and x['authenticOnChainCommitment'] for x in py['results']))
        check(rid+'_schema_and_seed',dataset['canonicalSchema']==2 and dataset['seed']==protocol['datasetSeed'])
        dataset_by_id={x['evidenceId']:x for x in dataset['rows']}
        four=read(directory/'four-rpc-verification.json');check(rid+'_four_rpc_recorded_verification',four['status']=='passed' and len(four['receipts'])==len(t) and all(x['allFourAgree'] for x in four['receipts']))
        bype={x['bundle']['record']['evidenceId']:x for x in packages}
        check(rid+'_package_ids',set(bype)==set(byproof))
        for x in rm:
            package=bype[x['evidence_id']];check(rid+'_'+x['evidence_id']+'_document_digest',hashlib.sha256(package['content'].encode()).hexdigest()==package['bundle']['record']['documentDigest'].removeprefix('0x'))
            source=dataset_by_id[x['evidence_id']];check(rid+'_'+x['evidence_id']+'_payload_binding',package['bundle']['record']==source['record'] and package['bundle']['signature']==source['signature'] and package['bundle']['leaf']==source['leaf'] and source['phase']==x['phase'])
        pyd={x['index']:x for x in py['results']};index_by_id={x['evidence_id']:int(x['index']) for x in r}
        for x in pm:
            package=bype[x['evidence_id']];pr=pyd[index_by_id[x['evidence_id']]];check(rid+'_'+x['evidence_id']+'_proof_size',int(x['proof_bytes'])==len(package['bundle']['proof'])*32 and int(x['python_online_verification_ns'])==pr['verification_ns'])
        gas=sum(int(x['gas_used']) for x in tm);elapsed=max(float(x['completion_offset_ms']) for x in rm);check(rid+'_elapsed',close(elapsed,result['measurement']['elapsedMs']))
        out=dict(run_id=rid,approved_run_id=config['runId'],group=config['group'],paired_block=config['pairedBlock'],target_batch_size=config['targetBatchSize'],measured_records=len(rm),warmup_excluded=len(r)-len(rm),anchoring_transactions=len(tm),total_gas=gas,gas_per_record=gas/len(rm),elapsed_seconds=elapsed/1000,observed_serial_records_per_second=len(rm)/(elapsed/1000),observed_serial_transactions_per_second=len(tm)/(elapsed/1000),e2e_p50_seconds=quantile([float(x['end_to_end_ms'])/1000 for x in rm],.5),e2e_p95_seconds=quantile([float(x['end_to_end_ms'])/1000 for x in rm],.95),actual_batch_mean=statistics.mean(int(x['actual_batch_size']) for x in tm),max_backlog=max([float(x['queue_depth_at_arrival']) for x in rm if x['queue_depth_at_arrival']] or [0]),flush_reasons={reason:sum(x['flush_reason']==reason for x in tm) for reason in set(x['flush_reason'] for x in tm)})
        for field,old in [('gas_per_record','gas_per_accepted_record'),('e2e_p50_seconds','e2e_p50_ms'),('e2e_p95_seconds','e2e_p95_ms'),('observed_serial_records_per_second','observed_serial_records_per_s')]:check(rid+'_recalculated_'+field,close(out[field]*(1000 if field.startswith('e2e') else 1),prior[rid][old]))
        for col in ['batch_waiting_ms','staging_delay_ms','admission_delay_ms','selection_timeout_overshoot_ms','dispatch_timeout_overshoot_ms','confirmation_latency_ms']:
            vals=[float(x[col])/1000 for x in rm if x[col]!=''];out[col.replace('_ms','_p95_seconds')]=quantile(vals,.95) if vals else None
        runout.append(out)
        proofout.append(dict(run_id=rid,group=config['group'],target_batch_size=config['targetBatchSize'],paired_block=config['pairedBlock'],proof_payload_mean_bytes=statistics.mean(int(x['proof_bytes']) for x in pm),proof_json_mean_bytes=statistics.mean(int(x['proof_json_bytes']) for x in pm),bundle_compact_json_mean_bytes=statistics.mean(len(json.dumps(bype[x['evidence_id']]['bundle'],separators=(',',':'),ensure_ascii=False).encode()) for x in pm),typescript_verification_mean_ms=statistics.mean(float(x['typescript_verification_ms']) for x in pm),python_online_verification_mean_ms=statistics.mean(int(x['python_online_verification_ns'])/1e6 for x in pm),tree_and_all_proofs_mean_ms_per_transaction=statistics.mean(float(x['tree_construction_ms']) for x in tm)))
        storage.append(dict(run_id=rid,group=config['group'],target_batch_size=config['targetBatchSize'],bgn_directory_delta_kib=result['after']['validatorBgnDataKiB']-result['initial']['validatorBgnDataKiB'],shared_postgres_delta_bytes=result['after']['postgresDatabaseBytes']-result['initial']['postgresDatabaseBytes'],scope='physical whole-directory/shared-database;warmup included;not isolated contract storage'))
    check('measured_record_total',sum(x['measured_records'] for x in runout)==15750);check('warmup_excluded',sum(x['warmup_excluded'] for x in runout)==750);check('measured_tx_total',sum(x['anchoring_transactions'] for x in runout)==6310);check('proof_count',len(proof)==16500)
    for g in campaign['groups']:
        logical=[]
        for run in g['members']:
            ds=read(SOURCE/'main/runs'/Path(g['results'][run]).name/'dataset.json')
            logical.append([{k:x[k] for k in ['index','quantity','content','logicalId','phase']} for x in ds['rows']])
        check(g['key']+'_equivalent_paired_logical_workload',logical[0]==logical[1]==logical[2])
    desc=[];paired=[];tests=[];effect_summary=[]
    metrics=['gas_per_record','e2e_p50_seconds','e2e_p95_seconds','observed_serial_records_per_second','actual_batch_mean','batch_waiting_p95_seconds','staging_delay_p95_seconds','admission_delay_p95_seconds','selection_timeout_overshoot_p95_seconds','dispatch_timeout_overshoot_p95_seconds']
    for g in GR:
        for size in [1,10,30]:
            rr=[x for x in runout if x['group']==g and x['target_batch_size']==size];check(f'{g}_{size}_five_blocks',sorted(x['paired_block'] for x in rr)==[1,2,3,4,5])
            for metric in metrics:desc.append(dict(group=g,target_batch_size=size,metric=metric,unit='seconds' if 'seconds' in metric else 'gas' if metric=='gas_per_record' else 'records/s' if 'second' in metric else 'records',**stats(x[metric] for x in rr)))
        metric='gas_per_record' if g=='A' else 'e2e_p95_seconds'
        for a,b in [(1,10),(1,30),(10,30)]:
            pair=[]
            for block in range(1,6):
                x=next(r for r in runout if r['group']==g and r['paired_block']==block and r['target_batch_size']==a)[metric];y=next(r for r in runout if r['group']==g and r['paired_block']==block and r['target_batch_size']==b)[metric];item=dict(group=g,paired_block=block,metric=metric,baseline_size=a,comparison_size=b,baseline=x,comparison=y,absolute_difference=y-x,percentage_effect=100*(y/x-1),log_ratio=math.log(y/x));paired.append(item);pair.append(item)
            ds=[x['absolute_difference'] for x in pair];p=signflip(ds)
            tests.append(dict(group=g,metric=metric,baseline_size=a,comparison_size=b,n_paired_blocks=5,test='exact two-sided paired sign-flip of mean differences; sensitivity only',p_value=p,permutations=32,assumptions='Independent blocks;under null within-block method labels exchangeable/sign-symmetric differences;exploratory multiple comparisons;not demonstrated by experiment',minimum_attainable_p=.0625))
            effect_summary.append(dict(group=g,metric=metric,baseline_size=a,comparison_size=b,negative_pairs=sum(d<0 for d in ds),positive_pairs=sum(d>0 for d in ds),absolute_difference=stats(ds),percentage_effect=stats(x['percentage_effect'] for x in pair),log_ratio=stats(x['log_ratio'] for x in pair)))
    refs={('A',1,'gas_per_record'):306300.5067,('A',10,'gas_per_record'):264003.8,('A',30,'gas_per_record'):254514.1636,('B-steady',1,'gas_per_record'):306292.8,('B-steady',10,'gas_per_record'):405555.16,('B-steady',30,'gas_per_record'):405553.16,('B-overload',1,'gas_per_record'):306295.52,('B-overload',10,'gas_per_record'):300538.2667,('B-overload',30,'gas_per_record'):300503.9667,('B-steady',1,'e2e_p95_seconds'):3.113376,('B-steady',10,'e2e_p95_seconds'):5.410502,('B-steady',30,'e2e_p95_seconds'):5.067267,('B-overload',1,'e2e_p95_seconds'):57.93913,('B-overload',10,'e2e_p95_seconds'):5.847222,('B-overload',30,'e2e_p95_seconds'):5.853842}
    cross=[]
    for (g,b,m),ref in refs.items():
        value=next(x['mean'] for x in desc if x['group']==g and x['target_batch_size']==b and x['metric']==m);check(f'reference_{g}_{b}_{m}',abs(value-ref)<.0001);cross.append(dict(group=g,batch_size=b,metric=m,recalculated=value,reference=ref,difference=value-ref))
    for b,ref in [(10,-13.8089),(30,-16.9070)]:check('reference_paired_effect_'+str(b),abs(next(x['percentage_effect']['mean'] for x in effect_summary if x['group']=='A' and x['baseline_size']==1 and x['comparison_size']==b)-ref)<.0001)
    for b,ref in [(1,.3333),(10,3.3343),(30,10.0373)]:check('reference_serial_throughput_'+str(b),abs(next(x['mean'] for x in desc if x['group']=='A' and x['target_batch_size']==b and x['metric']=='observed_serial_records_per_second')-ref)<.0001)
    resources=rows(RAW/'resource_measurements.csv');resourceout=[]
    for rid,rs in grouped(resources,'run_id').items():
        resourceout.append(dict(run_id=rid,sample_count=len(rs),host_available_bytes=stats(x['host_available_bytes'] for x in rs),committed_bytes=stats(x['windows_committed_bytes'] for x in rs),cpu_percent=stats(x['host_cpu_percent'] for x in rs),pages_per_second=stats(x['pages_per_s'] for x in rs),pagefile_usage_mb=stats(p['CurrentUsage'] for x in rs if x['pagefile'] and x['pagefile']!='null' for p in json.loads(x['pagefile'])),cgroup={n:dict(current_bytes=stats(x[n+'_cgroup_current_bytes'] for x in rs),oom_max=max([float(x[n+'_oom_count']) for x in rs if x[n+'_oom_count']] or [0]),oom_kill_max=max([float(x[n+'_oom_kill_count']) for x in rs if x[n+'_oom_kill_count']] or [0])) for n in ['bgn','pemda','inspektorat','kemendikdasmen']}))
    check('all_runs_resource_coverage',set(x['run_id'] for x in resourceout)==set(rg));excluded=[dict(paired_group=g['key'],**a) for g in campaign['groups'] for a in g['attempts']];all_dirs=[d for d in (SOURCE/'main/runs').iterdir() if d.is_dir()];failures=[]
    for d in all_dirs:
        for name in ['failure.json','user-interruption.json']:
            if (d/name).exists():paths.add(d/name);failures.append(dict(run_id=d.name,evidence=name,details=read(d/name)))
    valid_names={d.name for d in source_dirs};excluded_names={d.name for d in all_dirs}-valid_names
    check('excluded_namespaces_absent_from_primary_csv',not excluded_names.intersection(txg))
    dump('namespace_disposition.json',[dict(namespace=d.name,disposition='VALID_PRIMARY' if d.name in valid_names else 'RETAINED_EXCLUDED',result_present=(d/'result.json').exists(),failure_present=(d/'failure.json').exists(),user_interruption_present=(d/'user-interruption.json').exists()) for d in all_dirs])
    # Academic plots: actual run points,paired lines;all linear axes start at zero except signed effects.
    for name,g,metric,ylabel in [('01_group_a_gas','A','gas_per_record','Gas per accepted record'),('03_serial_throughput','A','observed_serial_records_per_second','Observed serial records / second')]:
        fig,ax=plt.subplots(figsize=(6.5,4))
        for i,b in enumerate([1,10,30]):
            v=[r[metric] for r in runout if r['group']==g and r['target_batch_size']==b];ax.bar(i,statistics.mean(v),color=COLORS[i],alpha=.55);ax.scatter([i]*5,v,color=COLORS[i],edgecolor='black',s=25,zorder=3)
        ax.set_xticks(range(3),LABELS);ax.set_ylabel(ylabel);ax.set_ylim(bottom=0);figure(name,fig,'Group A; n=5 run independen per strategi. Titik menunjukkan run,bar mean. Gas/record memakai total gas dibagi record diterima. Throughput adalah workload serial; bukan kapasitas jaringan maksimum.')
    fig,ax=plt.subplots(figsize=(6.5,4))
    for block in range(1,6):
        rr=[next(x for x in paired if x['group']=='A' and x['baseline_size']==1 and x['comparison_size']==b and x['paired_block']==block) for b in [10,30]];ax.plot([0,1],[x['percentage_effect'] for x in rr],'o-',label=f'Block {block}')
    ax.axhline(0,color='grey',lw=.8);ax.set_xticks([0,1],['Batch 10 vs Individual','Batch 30 vs Individual']);ax.set_ylabel('Paired gas effect (%)');ax.legend(fontsize=8);figure('02_paired_gas_effects',fig,'Lima pairedblock independen; persentase100*(batch/individual−1). Nilai negatif berarti gas lebih rendah; tidak menyatakan penghematan finansial.')
    for name,metric,label in [('04_group_b_gas','gas_per_record','Gas per accepted record'),('05_group_b_p95','e2e_p95_seconds','Run-level P95 latency (seconds)'),('06_actual_batch','actual_batch_mean','Actual mean records per transaction')]:
        fig,axes=plt.subplots(1,2,figsize=(10,4))
        for ax,g in zip(axes,GR[1:]):
            for block in range(1,6):ax.plot(range(3),[next(r[metric] for r in runout if r['group']==g and r['paired_block']==block and r['target_batch_size']==b) for b in [1,10,30]],'o-',alpha=.7,lw=1)
            ax.set_title('0.2 records/s' if g=='B-steady' else '1 record/s');ax.set_xticks(range(3),LABELS);ax.set_ylim(bottom=0);ax.set_ylabel(label)
        figure(name,fig,'Group B; lima garis mewakili lima pairedblock,30recordterukur/run. HTTPloopback evidencepipeline setelah prasyarat bisnis. Setiap panel memakai data aktual; actualbatch tidak diasumsikan sama dengan target. Skala Y otomatis per panel, dimulai0.')
    fig,axes=plt.subplots(1,3,figsize=(12,4))
    for ax,metric,label in zip(axes,['proof_payload_mean_bytes','tree_and_all_proofs_mean_ms_per_transaction','python_online_verification_mean_ms'],['Proof payload (bytes)','Tree + all proofs (ms/transaction)','Python online verify (ms/record)']):
        for i,b in enumerate([1,10,30]):ax.scatter([i]*5,[r[metric] for r in proofout if r['group']=='A' and r['target_batch_size']==b],color=COLORS[i])
        ax.set_xticks(range(3),LABELS,rotation=20);ax.set_ylabel(label);ax.set_ylim(bottom=0)
    figure('07_proof_overhead',fig,'Group A;n=5 runmean. Proofpayload=32byte*siblingcount;tidak mencakup bundle lengkap. Konstruksi mencakup tree dan semua proof per transaksi; tidak dihitung ulang perrecord. Python mencakup kriptografi+RPC; startup proses dikecualikan.')
    fig,axes=plt.subplots(2,1,figsize=(10,6))
    for i,r in enumerate(resourceout):
        axes[0].plot(i,r['committed_bytes']['max']/2**30,'o',color=COLORS[0]);axes[0].plot(i,r['host_available_bytes']['min']/2**30,'x',color=COLORS[1])
        for j,n in enumerate(['bgn','pemda','inspektorat','kemendikdasmen']):
            v=r['cgroup'][n]['current_bytes']['max'];axes[1].plot(i,v/2**20 if v is not None else float('nan'),'.',color=['#174B3B','#3979A8','#B87722','#A44C65'][j])
    from matplotlib.lines import Line2D
    axes[1].legend(handles=[Line2D([0],[0],marker='o',linestyle='',color=c,label=n) for n,c in zip(['BGN','Pemda','Inspektorat','Kemendikdasmen'],['#174B3B','#3979A8','#B87722','#A44C65'])],fontsize=8,ncol=4,loc='lower right')
    axes[0].set_ylabel('GiB');axes[0].set_title('Per-run maximum committed (green) / minimum available RAM (blue)');axes[1].axhline(512,color='black',ls='--',lw=.8);axes[1].set_ylabel('Cgroup current peak sampled (MiB)');axes[1].set_xlabel('Run index (approved execution order)');axes[0].set_ylim(bottom=0);axes[1].set_ylim(bottom=0);figure('08_resources',fig,'45runvalid;samplewindow mencakup warm-up hingga akhirverifikasi,setupdikecualikan. Native sampling lebih jarang; peak adalah maksimum sampel memory.current,bukan lifetime memory.peak. Garis512MiB adalah cap; seluruh rawsample dan missingness dilaporkan.')
    fig,ax=plt.subplots(figsize=(9,4));ax.axis('off');labels=[f'{len(all_dirs)} retained run namespaces',f'{len(all_dirs)-45} excluded namespaces in {len(excluded)} invalid group attempts\n(all evidence retained)',f'45 valid runs / 15 paired groups\n15,750 measured records',f'750 warm-up excluded\n16,500 proof packages recorded valid']
    for i,label in enumerate(labels):ax.text(.5,.9-i*.25,label,ha='center',va='center',transform=ax.transAxes,bbox=dict(boxstyle='square,pad=.7',facecolor='#F1F4F1',edgecolor='#174B3B')); 
    for y in [.79,.54,.29]:ax.annotate('',xy=(.5,y-.07),xytext=(.5,y),xycoords='axes fraction',arrowprops=dict(arrowstyle='->'))
    figure('09_validity_flow',fig,'Alur bookkeeping:jumlah namespace tidak sama dengan jumlah validrun; kegagalan satu anggota membatalkan matchedgroup. Invalidgroupattempt dan runnamespace adalah unitberbeda; datafailed tidakdihapus.')
    export('run_level_results.csv',runout);export('descriptive_statistics.csv',desc);export('paired_effects.csv',paired);export('statistical_tests.csv',tests);export('publication_tables.csv',desc);export('proof_run_statistics.csv',proofout);export('storage_observations.csv',storage);export('resource_run_statistics.csv',resourceout);export('reference_crosschecks.csv',cross);export('excluded_attempts.csv',excluded)
    dump('final_research_results.json',dict(valid_runs=45,measured_records=15750,warmup_excluded=750,measured_transactions=6310,recorded_independently_verified_packages=16500,run_results=runout,descriptive_statistics=desc,paired_effects=paired,effect_summaries=effect_summary,sensitivity_tests=tests,proof_statistics=proofout,resources=resourceout,excluded_attempts=excluded,failures=failures,storage=storage,online_reverification_performed=False))
    manifest={str(p.relative_to(BASE)).replace('\\','/'):sha(p) for p in sorted(paths)};dump('raw_data_checksums.json',manifest);dump('analysis_validation.json',dict(status='PASSED',checks=checks,reference_comparisons=cross,check_count=len(checks),inputs_verified=len(manifest),source_protocol_sha256=EXPECTED))
    dump('figure_captions.json',captions)
    proofdesc=[]
    for g in GR:
        for b in [1,10,30]:
            rr=[r for r in proofout if r['group']==g and r['target_batch_size']==b]
            for metric in ['proof_payload_mean_bytes','proof_json_mean_bytes','bundle_compact_json_mean_bytes','typescript_verification_mean_ms','python_online_verification_mean_ms','tree_and_all_proofs_mean_ms_per_transaction']:
                proofdesc.append(dict(group=g,target_batch_size=b,metric=metric,unit='bytes' if 'bytes' in metric else 'ms',independent_unit='run mean;five paired blocks',**stats(r[metric] for r in rr)))
    export('proof_descriptive_statistics.csv',proofdesc)
    from report import reports
    reports(OUT,runout,desc,effect_summary,tests,proofout,resourceout,excluded,failures,captions)
    dump('runtime_versions.json',dict(python=sys.version,matplotlib=matplotlib.__version__,platform=sys.platform,script_sha256=sha(Path(__file__))))
    dump('analysis_source_checksums.json',{str(p.relative_to(OUT)):sha(p) for p in (OUT/'scripts').glob('*.py')})
    check('inputs_unchanged_after_analysis',all(sha(BASE/p)==h for p,h in manifest.items()))
    dump('analysis_validation.json',dict(status='PASSED',checks=checks,reference_comparisons=cross,check_count=len(checks),inputs_verified=len(manifest),source_protocol_sha256=EXPECTED))
    status=dict(phase=10,status='COMPLETE',updatedUtc=datetime.datetime.now(datetime.timezone.utc).isoformat(),validRuns=45,pairedBlocksPerWorkload=5,measuredRecords=15750,warmupExcluded=750,measuredTransactions=6310,recordedVerifiedPackages=16500,validationChecks=len(checks),figures=len(captions),newBlockchainExperiments=0,phase11Started=False)
    dump('phase10_status.json',status);dump('execution_checkpoint.json',dict(**status,nextAction='Independent review of Phase10 artifacts;do not begin Phase11'))
    archive=BASE/'phase10_review_bundle.zip'
    with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
        for p in sorted(OUT.rglob('*')):
            if p.is_file() and '__pycache__' not in str(p):z.write(p,str(p.relative_to(BASE)))
        for p in sorted(paths):z.write(p,'source-data/'+str(p.relative_to(SOURCE)))
    with zipfile.ZipFile(archive) as z:assert z.testzip() is None
    archive.with_suffix('.zip.sha256').write_text(sha(archive)+'  '+archive.name+'\n');print(json.dumps(status))
if __name__=='__main__':main()
