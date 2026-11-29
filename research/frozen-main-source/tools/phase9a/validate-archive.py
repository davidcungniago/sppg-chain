"""Read-only preservation/secret checks. Never prints credential values."""
from pathlib import Path
import json,hashlib,datetime,re
ROOT=Path(__file__).resolve().parents[2];R=ROOT.parent/'phase-9-report'/'stage-9a';P=ROOT.parent/'phase-8-report'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
manifest=json.loads((R/'evidence/phase8-preservation-manifest.json').read_text())
changed=[]
for x in manifest['files']:
 p=P/x['path']
 if not p.exists() or p.stat().st_size!=x['bytes'] or sha(p)!=x['sha256']:changed.append(x['path'])
result={'timestamp':datetime.datetime.now(datetime.timezone.utc).isoformat(),'phase8FilesChecked':len(manifest['files']),'phase8ChangedFiles':changed,'phase8Unchanged':not changed}
secrets=set()
def collect(x):
 if isinstance(x,dict):
  for k,v in x.items():
   if isinstance(v,str) and re.search('private.?key|password|access.?token|session.?secret',k,re.I) and len(v)>=8:secrets.add(v)
   else:collect(v)
 elif isinstance(x,list):
  for v in x:collect(v)
for p in (ROOT/'.secrets').glob('*.json'):
 try:collect(json.loads(p.read_text(encoding='utf-8-sig')))
 except (ValueError,UnicodeError):pass
for p in (ROOT/'.secrets').glob('*.pem'):
 secrets.add(p.read_text().strip())
findings=[];count=0
for top in [R,ROOT/'tools/phase9a']:
 for p in top.rglob('*'):
  if not p.is_file() or p.suffix in ['.png','.pyc','.pdf']:continue
  if p.stat().st_size>100*1024**2:continue
  try:s=p.read_text(encoding='utf-8-sig')
  except UnicodeError:continue
  count+=1
  if any(v in s for v in secrets) or re.search(r'-----BEGIN (?:RSA )?PRIVATE KEY-----\r?\n[A-Za-z0-9+/=]{40,}',s) or re.search(r'eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}',s):findings.append(str(p.relative_to(ROOT.parent)))
result.update(secretScanFiles=count,credentialValueMatches=findings,secretsValuesNotReported=True,passed=not changed and not findings)
target=R/'evidence/archive-preservation-and-secret-scan.json'
if target.exists():target.rename(target.with_name('archive-scan-prior-'+str(datetime.datetime.now().timestamp()).replace('.','-')+'.json'))
target.write_text(json.dumps(result,indent=2))
print(json.dumps(result));raise SystemExit(0 if result['passed'] else 1)
