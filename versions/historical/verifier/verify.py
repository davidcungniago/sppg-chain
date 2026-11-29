"""Independent stdlib-only reference verifier. Public-data verification, not a signing library.

Keccak-f[1600], static ABI and secp256k1 recovery do not call Node, ethers or a backend.
Online mode pins a separately trusted chain/address/runtime hash and reads the RPC directly.
"""
import argparse
import hashlib
import json
import os
import re
import urllib.request
from pathlib import Path

SPEC = json.loads((Path(__file__).resolve().parents[1] / 'spec/evidence-v2.json').read_text())
FIELDS = SPEC['fields']
MASK = (1 << 64) - 1
ROT = [[0,36,3,41,18],[1,44,10,45,2],[62,6,43,15,61],[28,55,25,21,56],[27,20,39,8,14]]
RC = [0x1,0x8082,0x800000000000808A,0x8000000080008000,0x808B,0x80000001,
      0x8000000080008081,0x8000000000008009,0x8A,0x88,0x80008009,0x8000000A,
      0x8000808B,0x800000000000008B,0x8000000000008089,0x8000000000008003,
      0x8000000000008002,0x8000000000000080,0x800A,0x800000008000000A,
      0x8000000080008081,0x8000000000008080,0x80000001,0x8000000080008008]

def keccak(data):
    rate = 136
    pad = rate - len(data) % rate
    data += b'\x81' if pad == 1 else b'\x01' + b'\x00' * (pad - 2) + b'\x80'
    a = [0] * 25
    for offset in range(0, len(data), rate):
        for i in range(rate // 8):
            a[i] ^= int.from_bytes(data[offset+i*8:offset+(i+1)*8], 'little')
        for rc in RC:
            c = [a[x]^a[x+5]^a[x+10]^a[x+15]^a[x+20] for x in range(5)]
            d = [c[(x-1)%5]^((c[(x+1)%5]<<1 | c[(x+1)%5]>>63)&MASK) for x in range(5)]
            for x in range(5):
                for y in range(5): a[x+5*y] ^= d[x]
            b = [0]*25
            for x in range(5):
                for y in range(5):
                    n, v = ROT[x][y], a[x+5*y]
                    b[y+5*((2*x+3*y)%5)] = ((v<<n)|(v>>(64-n)))&MASK
            for x in range(5):
                for y in range(5): a[x+5*y] = b[x+5*y]^((~b[(x+1)%5+5*y])&b[(x+2)%5+5*y])
            a[0] ^= rc
    return b''.join(x.to_bytes(8,'little') for x in a)[:32]

def raw(value, size=32):
    if not isinstance(value,str) or not re.fullmatch('0x[0-9a-fA-F]{'+str(size*2)+'}',value): raise ValueError('Invalid hex width')
    return bytes.fromhex(value[2:])

def word(t, value):
    if t=='bytes32': return raw(value)
    if t=='address': return b'\x00'*12+raw(value,20)
    if isinstance(value,bool) or not re.fullmatch(r'0|[1-9][0-9]*',str(value)): raise ValueError('Unsigned decimal integer')
    n=int(value)
    if n>=1<<int(t[4:]): raise ValueError('Integer overflow')
    return n.to_bytes(32,'big')

def abi(types,values): return b''.join(word(t,v) for t,v in zip(types,values,strict=True))
def hhex(data): return '0x'+keccak(data).hex()
def tag(name): return hhex(name.encode())
def canonical_bytes(record):
    if set(record)!=set(n for n,_ in FIELDS): raise ValueError('Exact evidence fields required')
    if int(record['schemaVersion'])!=2 or int(record['evidenceType'])!=1: raise ValueError('Unsupported schema/type')
    return abi([t for _,t in FIELDS],[record[n] for n,_ in FIELDS])
def struct_hash(record):
    type_string=SPEC['typeName']+'('+','.join(t+' '+n for n,t in FIELDS)+')'
    return keccak(keccak(type_string.encode())+canonical_bytes(record))
def leaf(record,chain,core):
    return hhex(abi(['bytes32','uint256','address','bytes32'],[tag(SPEC['leafDomain']),chain,core,'0x'+struct_hash(record).hex()]))
def typed_digest(record,chain,core):
    domain_type=tag('EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)')
    domain=keccak(abi(['bytes32','bytes32','bytes32','uint256','address'],[domain_type,tag('SPPG Evidence'),tag('1'),chain,core]))
    return keccak(b'\x19\x01'+domain+struct_hash(record))
def parent(left,right): return hhex(abi(['bytes32']*3,[tag(SPEC['nodeDomain']),left,right]))
def bound_root(tree,batch,count,chain,core):
    return hhex(abi(['bytes32','uint256','address','bytes32','uint256','bytes32'],[tag(SPEC['rootDomain']),chain,core,batch,count,tree]))
def batch_identifier(chain,core,submitter,nonce):
    return hhex(abi(['bytes32','uint256','address','address','uint256','uint32'],[tag(SPEC['batchIdDomain']),chain,core,submitter,nonce,2]))
def tree(leaves):
    if not 1<=len(leaves)<=30 or len(set(leaves))!=len(leaves): raise ValueError('Invalid/duplicate leaves')
    levels=[leaves[:]]
    while len(levels[-1])>1:
        a=levels[-1];levels.append([parent(a[i],a[i+1] if i+1<len(a) else a[i]) for i in range(0,len(a),2)])
    proofs=[]
    for index in range(len(leaves)):
        proof=[]
        for layer in levels[:-1]: proof.append(layer[index^1] if index^1<len(layer) else layer[index]);index//=2
        proofs.append(proof)
    return levels[-1][0],proofs
def verify_proof(node,proof,index,count,root,batch,chain,core):
    if type(index)!=int or type(count)!=int or not 0<=index<count<=30: return False
    level=0;width=count
    while width>1:
        if level>=len(proof): return False
        sibling=proof[level];level+=1
        if index%2==0:
            if index+1>=width and sibling!=node: return False
            node=parent(node,sibling)
        else: node=parent(sibling,node)
        index//=2;width=(width+1)//2
    return level==len(proof) and bound_root(node,batch,count,chain,core)==root

P=0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2F
N=0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141
G=(0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798,0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8)
def add(a,b):
    if a is None:return b
    if b is None:return a
    x,y=a;u,v=b
    if x==u and (y+v)%P==0:return None
    slope=((3*x*x)*pow(2*y,-1,P) if a==b else (v-y)*pow(u-x,-1,P))%P
    z=(slope*slope-x-u)%P
    return z,(slope*(x-z)-y)%P
def mul(k,a):
    result=None
    while k:
        if k&1:result=add(result,a)
        a=add(a,a);k>>=1
    return result
def recover(digest,signature):
    sig=raw(signature,65);r=int.from_bytes(sig[:32],'big');s=int.from_bytes(sig[32:64],'big');v=sig[64]
    if not (0<r<N and 0<s<=N//2 and v in (27,28)): raise ValueError('Noncanonical ECDSA')
    x=r;y=pow((x*x*x+7)%P,(P+1)//4,P)
    if y*y%P!=(x*x*x+7)%P: raise ValueError('ECDSA point')
    if y%2!=v-27:y=P-y
    q=mul(pow(r,-1,N),add(mul(s,(x,y)),mul((-int.from_bytes(digest,'big'))%N,G)))
    if q is None: raise ValueError('ECDSA infinity')
    return '0x'+keccak(q[0].to_bytes(32,'big')+q[1].to_bytes(32,'big'))[-20:].hex()

def verify_bundle(bundle,document=None):
    r=bundle['record'];chain=bundle['chainId'];core=bundle['coreAddress'];computed=leaf(r,chain,core)
    if computed!=bundle['leaf']:raise ValueError('Altered evidence/leaf')
    if recover(typed_digest(r,chain,core),bundle['signature'])!=r['signer'].lower():raise ValueError('Evidence signature')
    if document is not None and '0x'+hashlib.sha256(document).hexdigest()!=r['documentDigest']:raise ValueError('Document digest')
    if bundle['method']=='individual':
        if bundle['batchId']!='0x'+'00'*32 or bundle['leafIndex']!=0 or bundle['recordCount']!=1 or bundle['proof'] or bundle['expectedRoot']!=computed:raise ValueError('Individual metadata')
    elif bundle['method']!='batch' or not verify_proof(computed,bundle['proof'],bundle['leafIndex'],bundle['recordCount'],bundle['expectedRoot'],bundle['batchId'],chain,core):raise ValueError('Merkle inclusion')
    return {'valid':True,'documentChecked':document is not None,'realWorldTruth':False,'authenticOnChainCommitment':False}

def verify_online(bundle,trust,url,document=None):
    if not url.startswith(('http://127.0.0.1:','http://localhost:','https://')):raise ValueError('Use loopback HTTP or authenticated HTTPS')
    token=os.environ.get('SPPG_RPC_TOKEN')
    def rpc(method,params):
        payload=json.dumps({'jsonrpc':'2.0','id':1,'method':method,'params':params}).encode()
        headers={'Content-Type':'application/json'}
        if token:headers['Authorization']='Bearer '+token
        req=urllib.request.Request(url,payload,headers)
        with urllib.request.urlopen(req,timeout=15) as response:result=json.load(response)
        if 'error' in result:raise ValueError('RPC '+method+' rejected')
        return result['result']
    result=verify_bundle(bundle,document)
    if int(rpc('eth_chainId',[]),16)!=int(trust['chainId']) or int(bundle['chainId'])!=int(trust['chainId']) or bundle['coreAddress'].lower()!=trust['coreAddress'].lower():raise ValueError('Wrong network/contract')
    block=rpc('eth_blockNumber',[]);core=trust['coreAddress']
    if hhex(raw_variable(rpc('eth_getCode',[core,block])))!=trust['runtimeCodeHash']:raise ValueError('Untrusted runtime code')
    def call(signature,args):
        data='0x'+keccak(signature.encode())[:4].hex()+abi(['bytes32']*len(args),args).hex()
        data=raw_variable(rpc('eth_call',[{'to':core,'data':data},block]))
        if len(data)%32:raise ValueError('Malformed ABI response')
        return [data[i:i+32] for i in range(0,len(data),32)]
    a=call('anchoredRecords(bytes32)',[bundle['record']['evidenceId']])
    if len(a)!=4 or '0x'+a[0].hex()!=bundle['leaf'] or '0x'+a[1].hex()!=bundle['batchId'] or int.from_bytes(a[2],'big')!=bundle['leafIndex'] or int.from_bytes(a[3],'big')!=(2 if bundle['method']=='batch' else 1):raise ValueError('On-chain record mismatch')
    if bundle['method']=='batch':
        b=call('batches(bytes32)',[bundle['batchId']])
        if len(b)!=5 or '0x'+b[0].hex()!=bundle['expectedRoot'] or int.from_bytes(b[1],'big')!=bundle['recordCount'] or int.from_bytes(b[2],'big')!=2:raise ValueError('On-chain batch mismatch')
    result.update(authenticOnChainCommitment=True,verifiedBlock=block,chainId=trust['chainId'],coreAddress=core)
    return result

def raw_variable(s):
    if not isinstance(s,str) or not re.fullmatch(r'0x(?:[0-9a-fA-F]{2})*',s):raise ValueError('Invalid bytes')
    return bytes.fromhex(s[2:])

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('bundle');parser.add_argument('--document');parser.add_argument('--rpc');parser.add_argument('--trust');args=parser.parse_args()
    try:
        if keccak(b'').hex()!='c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470':raise ValueError('Keccak self-check')
        b=json.loads(Path(args.bundle).read_text(encoding='utf-8-sig'));doc=Path(args.document).read_bytes() if args.document else None
        if bool(args.rpc)!=bool(args.trust):raise ValueError('Online mode requires both RPC and independently trusted manifest')
        result=verify_online(b,json.loads(Path(args.trust).read_text()),args.rpc,doc) if args.rpc else verify_bundle(b,doc)
        if not args.rpc:result['warning']='Offline cryptographic inclusion only; no authentic on-chain commitment checked'
        print(json.dumps(result))
    except Exception as error:
        print(json.dumps({'valid':False,'error':str(error)}));raise SystemExit(1)
