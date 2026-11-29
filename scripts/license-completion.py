from pathlib import Path
import json,re,urllib.request,urllib.parse,concurrent.futures,hashlib,csv
root=Path(__file__).resolve().parents[1];out=root/'third-party';inventory=json.loads((out/'npm-license-inventory.json').read_text());previous=json.loads((out/'upstream-notice-review.json').read_text());index={x['name']+'@'+x['version']:x for x in inventory}
def get(url):
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'SPPG-license-evidence'}),timeout=8) as response:return response.read()
def review(old):
 row=index[old['package']];result={**old,'direct':row['direct'],'dependencyType':'direct' if row['direct'] else 'transitive','spdx':row['license'],'codeRedistributed':False,'distribution':'Referenced in lockfile; node_modules excluded. No native binary shipped.','obligations':'Preserve copyright and license with copies or substantial portions; inspect notices before redistributing installed dependencies.','compatibility':'No conflict identified from declared permissive terms; project ownership/license remains human decision.'}
 if old['status']=='UPSTREAM_NOTICE_RETRIEVED':result['finalStatus']='REVIEWED_NOTICE_PRESERVED';return result
 url=old['metadataURL']
 try:
  metadata=json.loads(get(url));repo=metadata.get('repository',{});repo=repo.get('url','') if isinstance(repo,dict) else repo;result['officialRepository']=repo;result['releaseCommit']=metadata.get('gitHead');result['metadataEvidence']=metadata
  match=re.search(r'github.com[:/]([^/]+/[^/#]+)',repo or '');slug=match[1].removesuffix('.git') if match else None
  refs=[metadata.get('gitHead')] if metadata.get('gitHead') else ['v'+row['version'],row['version']]
  if slug:
   for ref in refs:
    for filename in ['LICENSE-MIT','LICENSE','LICENSE.md','LICENSE.txt','license','license.md','license.txt','LICENCE','COPYING','LICENSE-MIT.txt']:
     source=f'https://raw.githubusercontent.com/{slug}/{ref}/{filename}'
     try:
      body=get(source)
      if len(body)<100:continue
      dest=out/'licenses'/re.sub('[^A-Za-z0-9_.-]','_',old['package'])/'REVIEWED_UPSTREAM_LICENSE';dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(body);result.update(sourceURL=source,notice={'path':dest.relative_to(root).as_posix(),'sha256':hashlib.sha256(body).hexdigest()},copyrightLines=[l for l in body.decode(errors='replace').splitlines() if 'copyright' in l.lower()][:10],finalStatus='REVIEWED_NOTICE_PRESERVED');return result
     except Exception:pass
  result.update(finalStatus='REVIEWED_REFERENCE_ONLY_NOTICE_UNAVAILABLE',copyrightLines=[],residualRequirement='Exact release notice could not be retrieved; no code from this package redistributed. Human review required before distributing installed dependencies/binaries.')
 except Exception as e:result.update(finalStatus='REVIEWED_REFERENCE_ONLY_EVIDENCE_LIMITED',evidenceFailure=type(e).__name__,residualRequirement='Human verification of exact release required before dependency redistribution.')
 return result
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:rows=list(pool.map(review,previous))
(out/'license_review.json').write_text(json.dumps({'initial':30,'previouslyResolved':4,'reviewed':len(rows),'reviews':rows,'projectLicenseChosen':False},indent=2),encoding='utf-8')
with (root/'dependency_license_inventory.csv').open('w',newline='',encoding='utf-8') as f:
 w=csv.writer(f);w.writerow(['package','version','dependency_type','spdx','code_redistributed','review_status','evidence','obligations','residual_requirement'])
 reviewed={x['package']:x for x in rows}
 for key,x in index.items():
  r=reviewed.get(key,{});w.writerow([x['name'],x['version'],'direct' if x['direct'] else 'transitive',x['license'],False,r.get('finalStatus','INSTALLED_NOTICE_INVENTORIED'),r.get('sourceURL',r.get('metadataURL','third-party/npm-license-inventory.json')),r.get('obligations','Preserve applicable upstream license and notices with redistribution'),r.get('residualRequirement','')])
text='# Third Party Notices\n\nDependency yang dirujuk lockfile tidak disertakan sebagai node_modules. Notice yang ditemukan disimpan di `third-party/licenses`. Lisensi proyek belum dipilih pemilik. Inventaris bukan pendapat hukum.\n\n'
for x in rows:text+='## '+x['package']+'\n\nDeclared SPDX: '+str(x['spdx'])+'. '+x['finalStatus']+'.\n\nEvidence: '+x.get('sourceURL',x.get('metadataURL',''))+'\n\n'+x['obligations']+' '+x.get('residualRequirement','')+'\n\n'
text+='\nBesu dan Node-RED: Apache-2.0; PostgreSQL: PostgreSQL License. Image dirujuk melalui digest dan tidak dibundel. Votaris merupakan referensi teknis, bukan template domain yang disalin. Dependency development web3-utils berlisensi LGPL-3.0: review distribusi/bundling bila menyertakan kodenya; saat ini hanya manifest.\n'
(root/'THIRD_PARTY_NOTICES.md').write_text(text,encoding='utf-8');print(json.dumps({'reviewed':len(rows),'noticePreserved':sum(x['finalStatus']=='REVIEWED_NOTICE_PRESERVED' for x in rows)}))
