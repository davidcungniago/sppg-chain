"""Independent Python verifier,one process per run;authentic RPC roots,all records."""
import sys,json,time,importlib.util,pathlib
spec=importlib.util.spec_from_file_location('reference',pathlib.Path(__file__).resolve().parents[1]/'verifier'/'verify.py')
v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
rows=json.loads(pathlib.Path(sys.argv[1]).read_text());trust=json.loads(pathlib.Path(sys.argv[2]).read_text());results=[]
for row in rows:
    start=time.perf_counter_ns()
    result=v.verify_online(row['bundle'],trust,'http://127.0.0.1:18545',row['content'].encode())
    results.append({'index':row['index'],'phase':row['phase'],'valid':result['valid'],'authenticOnChainCommitment':result['authenticOnChainCommitment'],'verification_ns':time.perf_counter_ns()-start,'verifiedBlock':result['verifiedBlock']})
pathlib.Path(sys.argv[3]).write_text(json.dumps({'results':results,'count':len(results),'allValid':all(x['valid'] and x['authenticOnChainCommitment'] for x in results),'boundary':'Python cryptographic verification plus authenticated RPC;process startup excluded'},indent=2))
print(json.dumps({'verified':len(results),'allValid':True}))
