"""Preserve proposed-v1 and freeze a source-display-only review revision;no experiment."""
from pathlib import Path
import json,hashlib,datetime,shutil
ROOT=Path(__file__).resolve().parents[2];R=ROOT.parent/'phase-9-report'/'stage-9a'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
target=R/'proposed-main-protocol.json';p=json.loads(target.read_text());assert p['version']=='main-proposal-v1' and not p['approved'] and not p['mainCollectionAuthorized']
old=sha(target);assert old==(R/'proposed-main-protocol.sha256').read_text().split()[0]
changes=[f for f,h in p['sourceChecksums'].items() if sha(ROOT/f)!=h];assert changes==['tools/phase9a/progress.cjs'],changes
history=R/'protocol-history';history.mkdir(exist_ok=True);archive=history/'proposed-main-protocol-v1.json';assert not archive.exists();shutil.copyfile(target,archive);(history/'proposed-main-protocol-v1.sha256').write_text(old+'  proposed-main-protocol-v1.json\n')
for f in changes:p['sourceChecksums'][f]=sha(ROOT/f)
p['sourceChecksums']['tools/phase9a/freeze-review-revision.py']=sha(Path(__file__))
p['version']='main-proposal-v1.1';p['supersedesSha256']=old;p['revisionUtc']=datetime.datetime.now(datetime.timezone.utc).isoformat();p['revisionReason']='Correct progress display fallback after active run ended;r3result selected instead of failedr2. Main matrix,budget,security,measurement logic,and collected data unchanged. Original frozen proposal preserved.'
target.write_text(json.dumps(p,indent=2,ensure_ascii=False));(R/'proposed-main-protocol.sha256').write_text(sha(target)+'  proposed-main-protocol.json\n');print(json.dumps({'version':p['version'],'sha256':sha(target),'supersedes':old,'mainAuthorized':False,'matrixUnchanged':True}))
