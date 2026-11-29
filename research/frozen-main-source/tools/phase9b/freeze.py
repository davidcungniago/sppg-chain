"""Freeze approved execution protocol only after real isolated preflight passes."""
from pathlib import Path
import hashlib,json,datetime,subprocess,re
ROOT=Path(__file__).resolve().parents[2]
R=ROOT.parent/'phase-9-report/stage-9b'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
load=lambda p:json.loads(p.read_text(encoding='utf-8-sig'))
write=lambda p,x:p.write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
proposal=R/'evidence/approved-proposal-v1.2.json'
assert sha(proposal)=='ca804e4285f0ac891186e4277bc4217ce5375caab921516cca76635bdce48d03'
p=load(proposal)
assert load(R/'preflight/status.json')['status']=='PASSED'
assert not (R/'execution-protocol.json').exists(),'Never overwrite a frozen protocol'
# Verify unchanged production business/security sources against the reviewed proposal.
production_prefixes=('backend/src/','backend/migrations/','contracts/','src/','package','compose.yaml','network/')
for f,h in p['sourceChecksums'].items():
    if f.startswith(production_prefixes):assert sha(ROOT/f)==h,f+' changed since reviewed v1.2'
files=set(p['sourceChecksums'])
for folder in ['tools/phase9b','backend/build','dist/src','artifacts/contracts','verifier','spec']:
    files.update(str(f.relative_to(ROOT)).replace('\\','/') for f in (ROOT/folder).rglob('*') if f.is_file() and '__pycache__' not in str(f) and f.suffix not in ['.pyc','.tmp'])
for f in ['hardhat.config.ts','backend/package.json','backend/package-lock.json']:
    if (ROOT/f).exists():files.add(f)
sources={f:sha(ROOT/f) for f in sorted(files)}
reviewed_differences=[{'path':f,'reviewedSHA256':h,'currentSHA256':sha(ROOT/f),'usedByMainRunner':False,'reason':'Legacy proposal/report tools changed beforeStage9B;original reviewed bytes preserved separately;not invoked bymain'} for f,h in p['sourceChecksums'].items() if sha(ROOT/f)!=h]
assert all(x['path'] in ['tools/phase9a/propose-protocol.py','tools/phase9a/reports.py'] for x in reviewed_differences),'Unexpected reviewed source drift'
baseline=load(R/'evidence/readiness-freeze.json')
regressions={}
for name in ['contract-regression','backend-regression','security-unit','hardening-regression','runner-policy-tests-final','analysis-tests','monitor-tests','journal-frame-tests','accounting-tests','main-runner-regression-final']:
    file=R/f'preflight/evidence/{name}.log'
    assert file.exists() and file.stat().st_size
    raw=file.read_bytes();s=raw.decode('utf-16' if raw.startswith(b'\xff\xfe') else 'utf-8-sig').replace('\r\n','\n')
    if name=='contract-regression':assert '127 passing' in s
    else:assert ('"failed": 0' in s or '"failed":0' in s or '# fail 0' in s or '"fail":0' in s or '"fail": 0' in s),name
    counts=re.findall(r'^# tests (\d+)$',s,re.M)
    if name=='contract-regression':count=127
    elif counts:count=int(counts[-1])
    else:count=int(re.findall(r'"passed"\s*:\s*(\d+)',s)[-1])
    regressions[name]={'path':str(file.relative_to(R)).replace('\\','/'),'sha256':sha(file),'passingCases':count,'countsNotPooled':True}
protocol={
 'version':'main-execution-v1.0','state':'APPROVED_FROZEN_EXECUTION','frozenUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),
 'approvedProposalSha256':sha(proposal),'approvedProposalPath':'evidence/approved-proposal-v1.2.json',
 'researchReviewDecision':load(R/'evidence/research-review-decision.json'),
 'userAuthorization':{'proceedAfterTechnicalPreflight':True,'source':'User Stage9B authorization;990-record amendment;no further approval required for design-equivalent implementation'},
 'matrix':p['matrix'],'datasetSeed':p['datasetSeed'],'randomSeed':p['randomSeed'],'canonicalEvidenceSchema':2,
 'counts':{'runs':45,'measuredRecords':15750,'excludedWarmupRecords':750,'allRecords':16500},
 'environment':p['environment'],'actualGenesis':load(ROOT/'network/genesis.json'),'actualRuntimeVersions':load(R/'evidence/runtime-versions.json'),'actualHostConfiguration':load(R/'evidence/host-configuration.json'),'frozenHost':{'commitLimitBytes':baseline['resources']['host']['memory']['CommitLimit'],'pagefileAllocatedMB':[x['AllocatedBaseSize'] for x in baseline['resources']['host']['pagefile']]},
 'environmentEvidenceSha256':sha(R/'evidence/readiness-freeze.json'),'preflightEvidenceSha256':sha(R/'preflight/status.json'),'regressionEvidence':regressions,
 'transport':p['transport'],'primaryOutcomes':p['primaryOutcomes'],'secondaryOutcomes':p['secondaryOutcomes'],
 'timingDefinitions':p['timingDefinitions'],'locality':p['locality'],'isolation':p['isolation'],'stoppingRule':p['stoppingRule'],'analysisPlan':p['analysisPlan'],'budget':p['budget'],
 'implementationBoundaries':{'A':'Prevalidated physical synthetic dossiers;direct signed EVM transactions;one in flight;fresh contract/schema/process;HTTP session and documents prepared outside timer','B':'Real loopback HTTP evidence pipeline;FIFO arrival-to-receipt observed by same-process monotonic clock;prerequisites and signatures prepared before timer;not complete business workflow/browser','wait':'Two-second FIFO selection threshold;staging/admission and dispatch overshoot measured separately;not guaranteed completion SLA','durability':'Fsync hash-chained incremental prepared hashes,receipts,record/proof frames;end snapshots once;process/schema perconfiguration;resume uses read-only reconciliation;no blind replay','storage':'Physical BGN data directory and shared PG database allocation sampled;includes logs,compaction,other application activity;not isolated Solidity storage or inferred savings','verification':'Every package independently verified by Python against authentic RPC;each anchor receipt and runtime hash compared onfourRPC'},
 'safePauseConditions':{'resourceSampleMaxAgeSeconds':60,'nativeSampleMaxAgeSeconds':90,'minimumWindowsCommitHeadroomMiB':512,'minimumPhysicalAvailableMiB':512,'minimumWSLAvailableMiB':256,'minimumDiskFreeGiB':10,'cgroupCurrentPressure':'At least97percent of512MiB in3successive native samples pauses;historical memory.peak alone doesnot','oom':'Any OOM/oom_kill counter pauses;preserve and diagnose;do not assumeWSLcause','retry':'At mostthree controlled retries perincident;controller pauses for documented diagnosis;whole matched3method group invalidated onverified resource/config/measurement defect','nativeAttribution':'Incomplete;status,cgroup,GC,compaction observed;smaps and NMT unavailable;no complete offheap attribution claim'},
 'analysisRules':{'quantile':'Linear interpolation at(n-1)*p','sd':'SampleSD n-1;null when n<2','primaryGas':'Sum receipt gas forsuccessful measured anchors / accepted measured recordcount;warmup excluded','primaryB':'WithinrunP95 evidencepipeline E2E;separate steady candidate/overload','paired':'Fiveblocks;allthreepairwise differences,relative effects,log ratios;descriptive mean/median/sampleSD/range;no optional significance stopping','resourceExport':'Only samples in each measurement-started.timestamp through result.completedUtc inclusive;contains warmup and verification;setup excluded;allraw stream retained','preflightIsolation':'Separate namespace/directories/cohort;never main observations','invalidations':'Allfailed/interrupted attempts retained outside primary dataset;slowvalid retained;no outcome-directed exclusion'},
 'reviewedLegacySourceDifferences':reviewed_differences,'originalReviewedSourcePreservation':load(R/'evidence/reviewed-source-preservation.json'),'sourceChecksums':sources}
write(R/'main-runner-source-manifest.json',{'files':sources,'count':len(sources)})
write(R/'execution-protocol.json',protocol)
(R/'execution-protocol.sha256').write_text(sha(R/'execution-protocol.json')+'  execution-protocol.json\n')
print(json.dumps({'status':'FROZEN','sha256':sha(R/'execution-protocol.json'),'sources':len(sources),'matrixRuns':45}))
