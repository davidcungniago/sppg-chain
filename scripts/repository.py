"""Portable offline repository checks. Does not start blockchain experiments."""
from pathlib import Path
import sys,json,hashlib,shutil,subprocess,re
ROOT=Path(__file__).resolve().parents[1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def excluded(p):
 parts=p.relative_to(ROOT).parts
 return any(x in {'.runtime','node_modules','.git','__pycache__','.venv'} for x in parts) or (parts[0]=='versions' and any(x in {'build','dist','cache','artifacts'} for x in parts))
def scan():
 findings=[];checked=0
 patterns={
  'PRIVATE_KEY_MATERIAL':r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',
  'LITERAL_SIGNING_KEY':r'''(?i)(?:privatekey|private_key|jwt_secret)\s*[:=]\s*['"](?:0x)?[a-f0-9]{64}['"]''',
  'JWT_TOKEN':r'eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}',
  'DATABASE_CREDENTIAL_URL':r'postgres(?:ql)?://[^\s/]+:[^\s/@]+@',
  'PERSONAL_WORKSPACE_PATH':r'[A-Za-z]:[\\/]+Users[\\/]+[^\s"\n]+',
  'TOKEN_PREFIX':r'\b(?:ghp_|github_pat_|AKIA)[A-Za-z0-9_]{16,}'
 }
 for p in ROOT.rglob('*'):
  if not p.is_file() or excluded(p):continue
  rel=p.relative_to(ROOT).as_posix();checked+=1
  if p.name in {'.env','accounts.json','database.json','pg.env','rpc-private.pem'} or '.secrets' in p.parts:findings.append({'path':rel,'rule':'RESTRICTED_FILE'})
  if p.suffix.lower() in {'.png','.jpg','.jpeg','.zip','.pdf'}:continue
  raw=p.read_bytes()
  try:text=raw.decode('utf-8-sig')
  except UnicodeDecodeError:
   try:text=raw.decode('utf-16')
   except UnicodeError:continue
  for rule,pattern in patterns.items():
   for match in re.finditer(pattern,text):findings.append({'path':rel,'rule':rule,'line':text.count('\n',0,match.start())+1})
 result={'filesScanned':checked,'findings':findings,'scanner':'pattern-based; not a guarantee against all possible secrets','generatedPrivateRuntimeExcluded':True}
 print(json.dumps(result,indent=2));return 1 if findings else 0
def scripts():
 findings=[];checked=[]
 for p in ROOT.rglob('package.json'):
  if excluded(p):continue
  obj=json.loads(p.read_text());
  for name,cmd in obj.get('scripts',{}).items():
   checked.append({'package':p.relative_to(ROOT).as_posix(),'script':name,'command':cmd})
   m=re.match(r'node\s+([^\s]+)',cmd)
   if not m or not(p.parent/m[1]).resolve().is_file():findings.append({'package':p.relative_to(ROOT).as_posix(),'script':name,'reason':'entrypoint missing or unsupported'})
 print(json.dumps({'checked':checked,'findings':findings},indent=2));return int(bool(findings))
def verify():
 m=json.loads((ROOT/'provenance/publication-data-manifest.json').read_text());bad=[p for p,h in m.items() if not(ROOT/p).is_file() or sha(ROOT/p)!=h]
 protocol=ROOT/'research/phase-9-report/stage-9b/execution-protocol.json';assert sha(protocol)=='7b572a309cfc71e3c060e481a1158a33df201717ce4ac99fd55d9baca56468b9'
 print(json.dumps({'files':len(m),'mismatches':bad,'protocolChecksumVerified':True}));return int(bool(bad))
def analysis():
 if verify():return 1
 dest=ROOT/'.runtime/analysis-reproduction'
 if dest.exists():raise SystemExit('Analysis output already exists; retain it and choose a new isolated checkout to rerun')
 shutil.copytree(ROOT/'research/phase-9-report',dest/'phase-9-report')
 shutil.copytree(ROOT/'research/phase-10-report',dest/'phase-10-report')
 r=subprocess.run([sys.executable,str(dest/'phase-10-report/scripts/analyze.py')],cwd=dest)
 if r.returncode:return r.returncode
 result=json.loads((dest/'phase-10-report/final_research_results.json').read_text());reference=json.loads((ROOT/'research/phase-10-report/final_research_results.json').read_text())
 for key in ['valid_runs','measured_records','measured_transactions','run_results']:
  if result[key]!=reference[key]:raise SystemExit('Reproduction differs for '+key)
 print('Offline analysis reproduced all run-level results without blockchain experiments.');return 0
if __name__=='__main__':
 action=sys.argv[1]
 raise SystemExit({'security:scan':scan,'check:scripts':scripts,'data:verify':verify,'analysis':analysis}[action]())
