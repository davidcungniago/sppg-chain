"""Derive a dedicated main engine;never modifies validated Stage9A sources."""
from pathlib import Path
import json
root=Path(__file__).resolve().parents[2];s=(root/'tools/phase9a/engine.cjs').read_text();s=s[:s.index('function validateConfig(')]
approved=json.loads((root.parent/'phase-9-report/stage-9b/evidence/approved-proposal-v1.2.json').read_text())
s=s.replace("SEED='SPPG-S9A-20261128-v1',SESSION='stage9a'","SEED="+repr(approved['datasetSeed'])+",SESSION='main-execution-v1'")
s=s.replace("const {DurableLog}=require('./durable-log.cjs');", "const Policy=require('./policy.cjs'),{saveCheckpoint}=require('./checkpoint.cjs');const {DurableLog}=require('./durable-log.cjs');")
a=s.index('function guard()');b=s.index('function persist(',a)
s=s[:a]+"""function guard(){if(abort)throw Object.assign(Error('Interrupted'),{code:'INTERRUPTED'});Policy.resourceGuard(read(path.join(REPORT,'latest-resource.json')),read(path.join(REPORT,'latest-native.json')));}
function checkpoint(extra={}){const p=path.join(REPORT,'execution_checkpoint.json'),prior=fs.existsSync(p)?read(p):{};saveCheckpoint(p,{...prior,stage:'9B',status:'IN_PROGRESS',updatedAt:new Date().toISOString(),activeRun:current?.id||null,mainExperimentsStarted:prior.mainExperimentsStarted||current?.purpose==='main',...extra});}
"""+s[b:]
s=s.replace("i<config.warmup+config.records?'validation':'unused-prepared'","i<config.warmup+config.records?(config.purpose==='main'?'measured':'preflight'):'unused-prepared'")
s=s.replace('SPPG-Chain synthetic Stage9A validation','SPPG-Chain synthetic approved main workload')
s=s.replace("const schema='s9a_'","const schema='s9b_'").replace("username='stage9a-'","username='stage9b-'")
s=s.replace("stage:'9A'","stage:'9B'").replace('mainExperiment:false','mainExperiment:current.purpose===\'main\'')
s=s.replace("r.measurement_boundary='evidence-application-pipeline-over-real-loopback-HTTP'", "r.measurement_boundary=apiMode?'evidence-application-pipeline-over-real-loopback-HTTP':'anchoring-only-prevalidated-direct-EVM'")
s=s.replace("if(current.purpose==='reliability'&&phase==='validation'", "if(current.purpose==='main'&&phase==='measured'").replace("filter(x=>x.phase==='validation')","filter(x=>x.phase==='measured')")
s=s.replace("const dir=path.join(REPORT,'runs',config.id)","const dir=path.join(REPORT,config.purpose==='main'?'main':'preflight','runs',config.id)")
s=s.replace("current.strategy==='batch'?Math.max(0,ms(context.selected.at-context.selected.deadline)):null","context.selected?Math.max(0,ms(context.selected.at-context.selected.deadline)):null")
s=s.replace("current.strategy==='batch'?Math.max(0,ms(begin-context.selected.deadline)):null","context.selected?Math.max(0,ms(begin-context.selected.deadline)):null")
s=s.replace("const txRow={","const txRow={cohort:current.purpose==='main'?'main':'preflight',paired_block:current.rep,approved_run_id:current.approvedRunId||null,attempt:current.attempt||0,")
s=s.replace("latency_boundary:'client begin submit API to observed receipt;backend broadcast clock separately recorded'", "latency_boundary:apiMode?'client begin submit API to observed receipt;backend broadcast clock separately recorded':'direct EVM submit helper to observed receipt'")
s=s.replace("latency_boundary:'client begin submit API to observed receipt'", "latency_boundary:apiMode?'client begin submit API to observed receipt':'direct EVM submit helper to observed receipt'")
s=s.replace("push({run_id:current.id","push({cohort:current.purpose==='main'?'main':'preflight',paired_block:current.rep,approved_run_id:current.approvedRunId||null,attempt:current.attempt||0,run_id:current.id")
s=s.replace(" current.measureLog.append('anchor_completed'"," if(!apiMode)for(const r of current.recordMeasurements.slice(starts.records))for(const k of ['staging_delay_ms','admission_delay_ms','post_admission_wait_ms','admission_started_offset_ms','admission_completed_offset_ms','queue_depth_at_arrival','backlog_before_selection','backlog_after_selection','selection_timeout_overshoot_ms','dispatch_timeout_overshoot_ms'])r[k]=null;current.measureLog.append('anchor_completed'")
s+='\n'+(root/'tools/phase9b/run-engine.inc').read_text();(root/'tools/phase9b/engine.cjs').write_text(s)
print('Dedicated Stage9B engine generated;no experiment executed')
