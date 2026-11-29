import copy
import json
import sys
from pathlib import Path
import verify as v

data=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig'))
assert v.keccak(b'').hex()=='c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470'
assert v.keccak(b'abc').hex()=='4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45'
chain,core=data['chainId'],data['coreAddress'];document=bytes.fromhex(data['documentHex'][2:])
count=0
for x in data['records']:
    r=x['record'];assert '0x'+v.canonical_bytes(r).hex()==x['canonicalBytes']
    assert '0x'+v.struct_hash(r).hex()==x['structHash'];assert '0x'+v.typed_digest(r,chain,core).hex()==x['typedDigest']
    assert v.leaf(r,chain,core)==x['leaf'];assert v.recover(v.typed_digest(r,chain,core),x['signature'])==r['signer'].lower();count+=1
rejections=0
for case in data['cases']:
    assert v.batch_identifier(chain,core,data['records'][0]['record']['signer'],case['size'])==case['batchId']
    xs=data['records'][:case['size']];tree,proofs=v.tree([x['leaf'] for x in xs]);assert tree==case['treeRoot'];assert proofs==case['proofs']
    assert v.bound_root(tree,case['batchId'],case['size'],chain,core)==case['root']
    for i,x in enumerate(xs):
        bundle={'record':x['record'],'signature':x['signature'],'chainId':chain,'coreAddress':core,'method':'batch','leaf':x['leaf'],'batchId':case['batchId'],'leafIndex':i,'recordCount':case['size'],'proof':proofs[i],'expectedRoot':case['root']}
        assert v.verify_bundle(bundle,document)['valid'];count+=1
    # Every negative bundle must actually fail independent verification.
    for key,value in [('expectedRoot','0x'+'11'*32),('batchId','0x'+'22'*32),('chainId','999'),('coreAddress','0x'+'33'*20),('proof',proofs[0]+['0x'+'44'*32]),('leafIndex',case['size'])]:
        b=copy.deepcopy(bundle);b[key]=value
        try:v.verify_bundle(b,document)
        except (ValueError,KeyError):rejections+=1
        else:raise AssertionError('Accepted tamper '+key)
    try:v.verify_bundle(bundle,b'altered')
    except ValueError:rejections+=1
    else:raise AssertionError('Accepted altered document')
print(json.dumps({'status':'passed','positive_assertion_groups':count,'rejected_tampered_cases':rejections,'keccak_known_answers':2,'implementation':'Python stdlib only'}))
