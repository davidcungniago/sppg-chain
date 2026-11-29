"""Descriptive Stage9A validation evidence. Does not pool pilot or collect main data."""
from pathlib import Path
import csv,json,statistics,math,hashlib,re,datetime
R=Path(__file__).resolve().parents[3]/'phase-9-report'/'stage-9a'
def read(p): return json.loads(p.read_text(encoding='utf-8-sig'))
def save(p,x): p.write_text(json.dumps(x,indent=2,ensure_ascii=False),encoding='utf-8')
def csvout(p,rows):
 if not rows:return
 with p.open('w',newline='',encoding='utf-8') as f:
  w=csv.DictWriter(f,fieldnames=list(dict.fromkeys(k for r in rows for k in r)));w.writeheader();w.writerows(rows)
def percentile(xs,p):
 a=sorted(xs); x=(len(a)-1)*p;i=int(x);return a[i]+(a[min(i+1,len(a)-1)]-a[i])*(x-i)
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def docker_bytes(value):
 match=re.fullmatch(r'([\d.]+)\s*(B|kB|KiB|MB|MiB|GB|GiB)',value.strip())
 if not match:return None
 return round(float(match[1])*{'B':1,'kB':1000,'KiB':1024,'MB':1000**2,'MiB':1024**2,'GB':1000**3,'GiB':1024**3}[match[2]])
def main():
 results=[];records=[];txs=[];proofs=[]
 for d in sorted((R/'runs').iterdir()):
  if not (d/'result.json').exists():continue
  result=read(d/'result.json');cfg=result['config'];rows=[r for r in read(d/'records.json') if r['phase']=='validation'];transactions=[t for t in read(d/'transactions.json') if t['phase']=='validation'];criteria=read(R/'calibration-protocol.json')['criteria'];staging=[r['staging_delay_ms'] for r in rows];early=statistics.mean(staging[:4]);late=statistics.mean(staging[-4:]);passing=all([len(rows)==cfg['records'],len({r['evidence_id'] for r in rows})==cfg['records'],all(t['status']==1 for t in transactions),result['measured']['maxBacklog']<=criteria['maxBacklog'],late<=early+criteria['lateVsEarlyMeanStagingToleranceMs'],percentile([r['arrival_lateness_ms'] for r in rows],.95)<1000/cfg['rate']*criteria['p95ArrivalLatenessFractionOfPeriod']])
  info={'run_id':d.name,'purpose':cfg['purpose'],'arrival_rate_rps':cfg['rate'],'target_batch_size':cfg['batchSize'],'records':len(rows),'transactions':len(transactions),'mean_actual_batch_size':statistics.mean(t['actual_batch_size'] for t in transactions),'max_backlog':result['measured']['maxBacklog'],'early_mean_staging_ms':early,'late_mean_staging_ms':late,'p95_arrival_lateness_ms':percentile([r['arrival_lateness_ms'] for r in rows],.95),'p50_end_to_end_ms':percentile([r['end_to_end_ms'] for r in rows],.5),'p95_end_to_end_ms':percentile([r['end_to_end_ms'] for r in rows],.95),'max_selection_timeout_overshoot_ms':max((r['selection_timeout_overshoot_ms'] or 0) for r in rows),'max_dispatch_timeout_overshoot_ms':max((r['dispatch_timeout_overshoot_ms'] or 0) for r in rows),'elapsed_seconds':result['measured']['elapsedMs']/1000,'observed_workload_throughput_rps':len(rows)/(result['measured']['elapsedMs']/1000),'calibration_criteria_pass':passing if cfg['purpose']=='calibration' else None,'actual_session_renewals':len(result['sessionRenewals']),'total_gas':sum(int(t['gas_used']) for t in transactions),'warmup_excluded':cfg['warmup']}
  info['gas_per_accepted_record']=info['total_gas']/len(rows);info['engine_sha256']=result['engineSha256'];info['metrics_schema_version']=result['metricsSchemaVersion'];info['client_confirmation_boundary']='prepare-begin to client receipt' if result['metricsSchemaVersion']=='stage9a-v1' else 'client submit API begin to client receipt'
  backend={x['transaction_hash']:x['metrics'] for x in read(d/'backend-instrumentation.json')} if (d/'backend-instrumentation.json').exists() else {}
  for row in rows:
   row['client_confirmation_boundary']=info['client_confirmation_boundary'];metrics=backend.get(row['transaction_hash'],{});row['backend_broadcast_to_receipt_ms']=float(metrics['submissionToObservedNs'])/1e6 if metrics.get('submissionToObservedNs') else row.get('backend_broadcast_to_receipt_ms');row['backend_clock']=metrics.get('clock');row['enqueue_boundary']='logical driver FIFO at arrival,beforeHTTPadmission';row['anchor_preparation_timeout_overshoot_ms']=row.get('dispatch_timeout_overshoot_ms');tx_arrivals=[v['arrival_offset_ms'] for v in rows if v['transaction_hash']==row['transaction_hash']];row['client_submit_timeout_overshoot_ms']=max(0,row['submitted_offset_ms']-min(tx_arrivals)-2000) if cfg['strategy']=='batch' and result['metricsSchemaVersion']!='stage9a-v1' else None
  for t in transactions:
   t['client_confirmation_boundary']=info['client_confirmation_boundary'];metrics=backend.get(t['transaction_hash'],{});t['backend_broadcast_to_receipt_ms']=float(metrics['submissionToObservedNs'])/1e6 if metrics.get('submissionToObservedNs') else t.get('backend_broadcast_to_receipt_ms');t['submission_timestamp_semantics']='legacy prepare begin' if result['metricsSchemaVersion']=='stage9a-v1' else 'client submit API begin';t['backend_db_prebroadcast_created_utc']=metrics.get('submittedAtUtc');t['backend_receipt_observed_utc']=metrics.get('receiptObservedAtUtc')
  results.append(info);records+=rows;txs+=[{k:v for k,v in t.items() if k!='receipt'} for t in transactions];proofs+=read(d/'proof-measurements.json')
 invalid_records=[];invalid_transactions=[];invalid_runs=[]
 for d in sorted((R/'runs').iterdir()):
  if not (d/'interruption.json').exists():continue
  failure=read(d/'interruption.json');invalid_runs.append({'run_id':d.name,'status':failure['status'],'reason':failure['reason'],'oom_confirmed':failure['oomConfirmed']})
  for f in sorted((d/'measurements').glob('events*.jsonl')):
   for line in f.read_text().splitlines():
    if not line:continue
    x=json.loads(line)['payload']
    if x['kind']=='anchor_completed':
     flags={'run_validity':'INVALID_INTERRUPTED','excluded_from_successful_comparison':True,'interruption_reason':failure['reason']};invalid_records.extend({**row,**flags} for row in x['data']['records']);invalid_transactions.append({**{k:v for k,v in x['data']['transaction'].items() if k!='receipt'},**flags})
 csvout(R/'invalid_runs.csv',invalid_runs);csvout(R/'invalid_records.csv',invalid_records);csvout(R/'invalid_transactions.csv',invalid_transactions)
 csvout(R/'validation_runs.csv',results);csvout(R/'raw_records.csv',records);csvout(R/'raw_transactions.csv',txs);csvout(R/'proof_measurements.csv',proofs)
 calibration=[x for x in results if x['purpose']=='calibration'];candidates=[rate for rate in [.1,.2] if len([x for x in calibration if x['arrival_rate_rps']==rate])==3 and all(x['calibration_criteria_pass'] for x in calibration if x['arrival_rate_rps']==rate)];save(R/'calibration-results.json',{'runResults':calibration,'selectedCommonSteadyStateRate':max(candidates) if candidates else None,'rule':'Pre-registered in calibration-protocol.json;small feasibility sample;not estimated maximum capacity','mainExperimentsStarted':False})
 scope_file=R/'evidence/monitoring-scope.json';resource_cutoff=read(scope_file)['benchmarkResourceExportLastTimestampUtc'] if scope_file.exists() else None
 samples=[];native=[];process_samples=[];previous_cpu={}
 for line in (R/'evidence/resource-stream.jsonl').open(encoding='utf-8'):
  try:q=json.loads(line)
  except json.JSONDecodeError:continue # live final partial line only; raw original remains
  if resource_cutoff and q['timestamp']>resource_cutoff:continue # retain later idle diagnostics inraw stream,not experiment exports
  if not q.get('host'):continue
  h=q['host'];m=h['memory'];row={'timestamp_utc':q['timestamp'],'windows_committed_bytes':int(m['CommittedBytes']),'windows_commit_limit_bytes':int(m['CommitLimit']),'physical_available_bytes':int(m['AvailableBytes']),'host_cpu_percent':int(h['cpu']),'windows_pages_per_second':float(m['PagesPersec']),'windows_page_reads_per_second':float(m['PageReadsPersec']),'windows_page_writes_per_second':float(m['PageWritesPersec']),'pagefile_allocated_mb':sum(x['AllocatedBaseSize'] for x in h['pagefile']),'pagefile_usage_mb':sum(x['CurrentUsage'] for x in h['pagefile']),'disk_free_bytes':int(h['disk']['FreeSpace']),'all_node_working_set_bytes':sum(x['WorkingSet64'] for x in h.get('node',[]))}
  for c in q['containers']:
   key=c['Name'].replace('sppg-chain-','').replace('-1','');memory=c['MemUsage'].split('/');row[key+'_docker_working_set_bytes']=docker_bytes(memory[0]);row[key+'_docker_memory_limit_bytes']=docker_bytes(memory[1]) if len(memory)>1 else None;row[key+'_cpu_percent']=float(c['CPUPerc'].strip('%'))
   io=c.get('BlockIO','').split('/');row[key+'_block_read_bytes_rounded']=docker_bytes(io[0]) if io else None;row[key+'_block_write_bytes_rounded']=docker_bytes(io[1]) if len(io)>1 else None
  for k in ['MemTotal','MemAvailable','MemFree','Cached','SwapTotal','SwapFree']:
   match=re.search(r'^'+k+r':\s+(\d+) kB$',q.get('guest',''),re.M);row['wsl_'+k.lower()+'_bytes']=int(match[1])*1024 if match else None
  samples.append(row)
  for process in h.get('node',[]):
   pid=int(process['Id']);at=datetime.datetime.fromisoformat(q['timestamp'].replace('Z','+00:00')).timestamp();cpu=float(process['CPU']) if process.get('CPU') is not None else None;prior=previous_cpu.get(pid);duration=at-prior[0] if prior else None;delta=cpu-prior[1] if prior and cpu is not None and prior[1] is not None else None
   process_samples.append({'timestamp_utc':q['timestamp'],'process_id':pid,'working_set_bytes':int(process['WorkingSet64']),'private_bytes':int(process['PrivateMemorySize64']),'cumulative_cpu_seconds':cpu,'interval_seconds':duration if duration and duration>0 and duration<60 else None,'interval_cpu_percent_one_core':100*delta/duration if duration and 0<duration<60 and delta is not None and delta>=0 else None,'interpretation':'PID mapping inservices/measurement-started;one-core CPU,not whole-host percentage;missing/reset/gap duration null'})
   previous_cpu[pid]=(at,cpu)
  for n in q.get('native',[]):
   blocks=dict(re.findall(r'FILE:([^\n]+)\n(.*?)(?=\nFILE:|\Z)',n.get('stdout',''),re.S));d={'timestamp_utc':q['timestamp'],'container':n['name']};
   for tag,col in [('/sys/fs/cgroup/memory.current','cgroup_current_bytes'),('/sys/fs/cgroup/memory.peak','cgroup_peak_bytes')]:
    try:d[col]=int(blocks[tag].strip())
    except (ValueError,KeyError):pass
   for tag,keys,prefix in [('/sys/fs/cgroup/memory.events',['max','oom','oom_kill'],'cgroup_'),('/sys/fs/cgroup/memory.stat',['anon','file','kernel','pgscan_direct'],'stat_')]:
    for k in keys:
     a=re.search(r'^'+k+r'\s+(\d+)$',blocks.get(tag,''),re.M)
     if a:d[prefix+k]=int(a[1])
   for k in ['VmRSS','RssAnon','RssFile','Threads']:
    a=re.search(r'^'+k+r':\s+(\d+)',blocks.get(next((x for x in blocks if re.match('/proc/\\d+/status',x)),''),''),re.M)
    if a:d[k+('_kib' if k!='Threads' else '')]=int(a[1])
   a=re.findall(r'\[(\d+\.\d+)s\].*? (\d+[KM])->(\d+[KM])\((\d+[KM])\)',blocks.get('gc-tail',''))
   if a:d.update(last_gc_uptime_s=float(a[-1][0]),last_gc_heap_before=a[-1][1],last_gc_heap_after=a[-1][2],last_gc_heap_committed=a[-1][3])
   native.append(d)
 csvout(R/'resource_measurements.csv',samples);csvout(R/'native_memory_measurements.csv',native);csvout(R/'process_resource_measurements.csv',process_samples)
 resource={'samples':len(samples),'firstTimestamp':samples[0]['timestamp_utc'] if samples else None,'lastTimestamp':samples[-1]['timestamp_utc'] if samples else None,'minimumCommitHeadroomBytes':min((r['windows_commit_limit_bytes']-r['windows_committed_bytes'] for r in samples),default=None),'minimumPhysicalAvailableBytes':min((r['physical_available_bytes'] for r in samples),default=None),'maximumPagefileUsageMB':max((r['pagefile_usage_mb'] for r in samples),default=None),'maximumNodeWorkingSetAllProcessesBytes':max((r['all_node_working_set_bytes'] for r in samples),default=None),'containerMemory':{}}
 for name in sorted({n['container'] for n in native}):
  ns=[x for x in native if x['container']==name];anon=[x['stat_anon'] for x in ns if 'stat_anon' in x];oom=[x['cgroup_oom_kill'] for x in ns if 'cgroup_oom_kill' in x];resource['containerMemory'][name]={'nativeSamples':len(ns),'maxCgroupCurrentBytes':max((x.get('cgroup_current_bytes',0) for x in ns),default=None),'maximumObservedCgroupLifetimePeakBytes':max((x.get('cgroup_peak_bytes',0) for x in ns),default=None),'maximumObservedMaxBoundaryEvents':max((x.get('cgroup_max',0) for x in ns),default=None),'firstAnonBytes':anon[0] if anon else None,'lastAnonBytes':anon[-1] if anon else None,'maxAnonBytes':max(anon,default=None),'maxObservedOOMKillCounter':max(oom,default=None),'interpretation':'cgroup anon/RSS includes Java heap,metaspace,native allocations;not a direct off-heap measurement. Docker working set excludes some reclaimable cache. Restarts reset cgroup counters.'}
 save(R/'resource-summary.json',resource);save(R/'validation-results.json',{'generatedUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'runs':results,'resourceSummary':resource,'mainExperimentsStarted':False})
 attempts=[]
 for d in sorted((R/'runs').glob('s9a-reliability-r*')):
  if not (d/'pre-execution-baseline.json').exists():continue
  baseline=read(d/'pre-execution-baseline.json');config=read(d/'run-config.json')['config'];failure=read(d/'interruption.json') if (d/'interruption.json').exists() else None;finished=read(d/'result.json') if (d/'result.json').exists() else None;end=finished['completedUtc'] if finished else failure['lastDurableFrameUtc'] if failure else samples[-1]['timestamp_utc'];selected=[x for x in samples if baseline['timestamp']<=x['timestamp_utc']<=end];measurement=read(d/'measurement-started.json') if (d/'measurement-started.json').exists() else {};pid=measurement.get('processId');process_selected=[x for x in process_samples if x['process_id']==pid and baseline['timestamp']<=x['timestamp_utc']<=end];native_selected=[x for x in native if baseline['timestamp']<=x['timestamp_utc']<=end]
  peaks={}
  for name in sorted({x['container'] for x in native_selected}):
   n=[x for x in native_selected if x['container']==name];peaks[name]={'sampled_cgroup_current_max_bytes':max((x.get('cgroup_current_bytes',0) for x in n),default=None),'observed_cgroup_lifetime_peak_bytes':max((x.get('cgroup_peak_bytes',0) for x in n),default=None),'maximum_observed_oom_kill_counter':max((x.get('cgroup_oom_kill',0) for x in n),default=None)}
  attempts.append({'attempt_id':d.name,'purpose':'Stage9A reliability validation,not main experiment','baseline_timestamp_utc':baseline['timestamp'],'measurement_started_utc':measurement.get('timestamp'),'available_ram_before_bytes':baseline['host']['memory']['AvailableBytes'],'committed_memory_before_bytes':baseline['host']['memory']['CommittedBytes'],'commit_limit_before_bytes':baseline['host']['memory']['CommitLimit'],'cpu_before_percent':baseline['host']['cpu'],'pagefile_before':baseline['host']['pagefile'],'disk_free_before_bytes':baseline['host']['disk']['FreeSpace'],'docker_configuration':{'validator_count':4,'validator_limit_mib':512,'postgres_limit_mib':256,'wsl_limit':'3GB unchanged'},'jvm_configuration':'Xms64m Xmx256m;SerialGC;ActiveProcessorCount1;MaxDirectMemorySize64m;unchanged','test_parameters':config,'status':'PASSED' if finished else failure['status'] if failure else 'IN_PROGRESS','failure_classification':failure['classification'] if failure else None,'resource_exhaustion_confirmed':False if failure else None,'recovery_actions':failure['recovery'] if failure else 'No recovery actions during successful run' if finished else 'Monitor active run;no automatic transaction replay','configuration_differences':'Host session restarted afterr1;limits unchanged' if d.name.endswith('r2') else 'Bounded Windows snapshot rename retry fix afterr2;limits/consensus/contracts unchanged' if d.name.endswith('r3') else 'Original Stage9A validation configuration','resource_coverage_end_utc':selected[-1]['timestamp_utc'] if selected else None,'sampled_peak_host_cpu_percent':max((x['host_cpu_percent'] for x in selected),default=None),'sampled_peak_windows_committed_bytes':max((x['windows_committed_bytes'] for x in selected),default=None),'sampled_minimum_ram_available_bytes':min((x['physical_available_bytes'] for x in selected),default=None),'sampled_peak_benchmark_working_set_bytes':max((x['working_set_bytes'] for x in process_selected),default=None),'validator_peaks':peaks,'peak_interpretation':'Sampled maxima plus kernel lifetime peak sincecontainer creation;not exact run-isolated peaks;missing tail measurements remain missing'})
 target=R/'retry_log.json'
 if target.exists() and not (R/'evidence/retry-log-before-enrichment.json').exists():save(R/'evidence/retry-log-before-enrichment.json',read(target))
 save(target,{'policy':'At most3controlled run retries;filesystem rename retries are bounded operations,not additional benchmark attempts','attempts':attempts,'main_experiments_started':False})
 print(json.dumps({'completedRuns':len(results),'selectedSteadyRate':max(candidates) if candidates else None,'resourceSamples':len(samples)}))
if __name__=='__main__':main()
