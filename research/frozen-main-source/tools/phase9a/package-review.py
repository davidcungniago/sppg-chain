"""Allowlisted source snapshot and sanitized Stage9A review archive. No credentials."""
from pathlib import Path
import json,hashlib,shutil,subprocess,zipfile,datetime
ROOT=Path(__file__).resolve().parents[2];R=ROOT.parent/'phase-9-report'/'stage-9a'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
status=json.loads((R/'stage9a_status.json').read_text());assert status['status']=='COMPLETE' and not status['mainExperimentsStarted']
protocol=R/'proposed-main-protocol.json';expected=(R/'proposed-main-protocol.sha256').read_text().split()[0];assert sha(protocol)==expected
sources=set()
for pattern in ['tools/phase9a/*','contracts/**/*.sol','src/**/*.ts','backend/src/*.ts','backend/migrations/*.sql']:
 sources.update(p for p in ROOT.glob(pattern) if p.is_file())
for name in ['backend/tools/local.cjs','backend/README.md','backend/tsconfig.json','package.json','package-lock.json','hardhat.config.ts','hardhat.config.cjs','tsconfig.json','compose.yaml','network/genesis.json','network/deployment-manifest.json','tools/phase8-pilot.cjs','tools/phase8-verify.py']:
 p=ROOT/name
 if p.exists():sources.add(p)
manifest=[]
for p in sorted(sources):
 relative=p.relative_to(ROOT);assert '.secrets' not in relative.parts and 'node_modules' not in relative.parts
 target=R/'source-current'/relative;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,target);assert sha(target)==sha(p);manifest.append({'path':str(relative).replace('\\','/'),'sha256':sha(target),'bytes':target.stat().st_size})
(R/'source-current/source-manifest.json').write_text(json.dumps({'createdUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'Allowlisted source only;apply to existing laboratory checkout;not a standalone chain-history backup','credentialsIncluded':False,'files':manifest},indent=2))
check=subprocess.run(['python','tools/phase9a/validate-archive.py'],cwd=ROOT,capture_output=True,text=True);(R/'evidence/final-packaging-secret-scan.log').write_text(check.stdout+check.stderr);assert check.returncode==0,'Sanitized archive scan failed'
excluded={'evidence/environment-baseline-attempt1-expanded.json':'Original failed PowerShell provider-metadata expansion retained locally;unrelated framework metadata excluded from review archive'}
(R/'archive-exclusions.json').write_text(json.dumps([{'path':name,'reason':reason,'sha256':sha(R/name),'bytes':(R/name).stat().st_size} for name,reason in excluded.items() if (R/name).exists()],indent=2))
archive=R.parent/'stage9a_review_bundle.zip';assert not archive.exists(),'Existing archive must be preserved;create a versioned archive instead'
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in sorted(R.rglob('*')):
  if not p.is_file() or '__pycache__' in p.parts or p.suffix=='.pyc' or str(p.relative_to(R)).replace('\\','/') in excluded:continue
  z.write(p,Path('stage-9a')/p.relative_to(R))
with zipfile.ZipFile(archive) as z:assert z.testzip() is None
digest=sha(archive);archive.with_suffix('.zip.sha256').write_text(digest+'  '+archive.name+'\n');print(json.dumps({'archive':str(archive),'bytes':archive.stat().st_size,'sha256':digest,'sourceFiles':len(manifest),'mainExperimentsStarted':False}))
