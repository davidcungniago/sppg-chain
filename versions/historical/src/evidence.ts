import {AbiCoder, Contract, Provider, TypedDataEncoder, getAddress, id, keccak256, sha256, verifyTypedData} from 'ethers';
import specification from '../spec/evidence-v2.json';

export const fields = specification.fields as [string,string][];
export const types = {EvidenceRecordV2: fields.map(([name,type])=>({name,type}))};
export type RecordV2 = Record<string,string|bigint|number>;
export interface Bundle {
  record:RecordV2; signature:string; chainId:string; coreAddress:string;
  method:'individual'|'batch'; leaf:string; batchId:string; leafIndex:number;
  recordCount:number; proof:string[]; expectedRoot:string;
}
export interface Trust {chainId:string; coreAddress:string; runtimeCodeHash:string;}
const coder=AbiCoder.defaultAbiCoder();
const hash=(t:string[],v:unknown[])=>keccak256(coder.encode(t,v));
export function canonicalRecord(record:RecordV2):Record<string,string> {
  if(Object.keys(record).length!==fields.length || Object.keys(record).some(k=>!fields.some(([n])=>n===k)))throw Error('Exact evidence fields required');
  const out:Record<string,string>={};
  for(const [name,type] of fields) {
    const value=record[name];
    if(value===undefined)throw Error('Missing '+name);
    if(type==='bytes32') {if(typeof value!=='string'||!/^0x[0-9a-fA-F]{64}$/.test(value))throw Error('bytes32 '+name);out[name]=value.toLowerCase();}
    else if(type==='address')out[name]=getAddress(String(value));
    else {
      if(typeof value==='number'&&!Number.isSafeInteger(value))throw Error('Unsafe integer');
      if(!/^(0|[1-9][0-9]*)$/.test(String(value)))throw Error('Unsigned decimal integer');
      const n=BigInt(value),bits=Number(type.slice(4));if(n>=(1n<<BigInt(bits)))throw Error('Integer overflow');out[name]=String(n);
    }
  }
  if(out.schemaVersion!=='2'||out.evidenceType!=='1')throw Error('Unsupported schema/type');
  return out;
}
export const domain=(chainId:string|bigint,core:string)=>({name:'SPPG Evidence',version:'1',chainId,verifyingContract:getAddress(core)});
export function canonicalBytes(record:RecordV2):string {const r=canonicalRecord(record);return coder.encode(fields.map(x=>x[1]),fields.map(([n])=>r[n]));}
export function structHash(record:RecordV2):string {return TypedDataEncoder.hashStruct('EvidenceRecordV2',types,canonicalRecord(record));}
export function typedDigest(record:RecordV2,chainId:string|bigint,core:string):string {return TypedDataEncoder.hash(domain(chainId,core),types,canonicalRecord(record));}
export function leaf(record:RecordV2,chainId:string|bigint,core:string):string {return hash(['bytes32','uint256','address','bytes32'],[id(specification.leafDomain),chainId,core,structHash(record)]);}
export const fileDigest=(bytes:Uint8Array)=>sha256(bytes);
export const parent=(left:string,right:string)=>hash(['bytes32','bytes32','bytes32'],[id(specification.nodeDomain),left,right]);
export function tree(leaves:string[]):{root:string;proofs:string[][]} {
  if(!leaves.length||leaves.length>30||new Set(leaves.map(x=>x.toLowerCase())).size!==leaves.length)throw Error('Invalid/duplicate leaves');
  const levels=[leaves.slice()];while(levels.at(-1)!.length>1){const old=levels.at(-1)!,next=[];for(let i=0;i<old.length;i+=2)next.push(parent(old[i],old[i+1]??old[i]));levels.push(next);}
  return {root:levels.at(-1)![0],proofs:leaves.map((_,index)=>{const proof=[];for(let i=0;i<levels.length-1;i++){proof.push(levels[i][index^1]??levels[i][index]);index=Math.floor(index/2);}return proof;})};
}
export function boundRoot(treeRoot:string,batchId:string,count:number,chainId:string|bigint,core:string):string {
  return hash(['bytes32','uint256','address','bytes32','uint256','bytes32'],[id(specification.rootDomain),chainId,core,batchId,count,treeRoot]);
}
export function batchIdentifier(chainId:string|bigint,core:string,submitter:string,nonce:string|bigint):string {
  return hash(['bytes32','uint256','address','address','uint256','uint32'],[id(specification.batchIdDomain),chainId,core,submitter,nonce,2]);
}
export function verifyProof(node:string,proof:string[],index:number,count:number,root:string,batchId:string,chainId:string|bigint,core:string):boolean {
  if(!Number.isInteger(index)||!Number.isInteger(count)||index<0||count<1||count>30||index>=count)return false;
  let level=0,width=count;
  while(width>1){if(level>=proof.length)return false;const sibling=proof[level++];if(index%2===0){if(index+1>=width&&sibling!==node)return false;node=parent(node,sibling);}else node=parent(sibling,node);index=Math.floor(index/2);width=Math.ceil(width/2);}
  return level===proof.length&&boundRoot(node,batchId,count,chainId,core)===root;
}
export function verifyBundle(bundle:Bundle,document?:Uint8Array):{valid:true;documentChecked:boolean;realWorldTruth:false} {
  const r=canonicalRecord(bundle.record),computed=leaf(r,bundle.chainId,bundle.coreAddress);
  if(computed!==bundle.leaf)throw Error('Altered evidence/leaf');
  if(getAddress(verifyTypedData(domain(bundle.chainId,bundle.coreAddress),types,r,bundle.signature))!==getAddress(r.signer))throw Error('Evidence signature');
  if(document&&fileDigest(document)!==r.documentDigest)throw Error('Document digest');
  if(bundle.method==='individual') {
    if(bundle.batchId!=='0x'+'00'.repeat(32)||bundle.leafIndex!==0||bundle.recordCount!==1||bundle.proof.length||bundle.expectedRoot!==computed)throw Error('Individual metadata');
  } else if(bundle.method!=='batch'||!verifyProof(computed,bundle.proof,bundle.leafIndex,bundle.recordCount,bundle.expectedRoot,bundle.batchId,bundle.chainId,bundle.coreAddress))throw Error('Merkle inclusion');
  return {valid:true,documentChecked:!!document,realWorldTruth:false};
}
export async function verifyOnChain(bundle:Bundle,trust:Trust,provider:Provider,document?:Uint8Array) {
  const local=verifyBundle(bundle,document),network=await provider.getNetwork();
  if(network.chainId!==BigInt(trust.chainId)||BigInt(bundle.chainId)!==network.chainId||getAddress(bundle.coreAddress)!==getAddress(trust.coreAddress))throw Error('Wrong network/contract');
  const blockTag=await provider.getBlockNumber(),code=await provider.getCode(trust.coreAddress,blockTag);
  if(code==='0x'||keccak256(code)!==trust.runtimeCodeHash)throw Error('Untrusted runtime code');
  const core=new Contract(trust.coreAddress,[
    'function anchoredRecords(bytes32) view returns(bytes32 leaf,bytes32 batchId,uint32 index,uint8 method)',
    'function batches(bytes32) view returns(bytes32 root,uint32 count,uint32 schemaVersion,address submitter,uint64 anchoredAt)',
    'function isAnchored(address,bytes32,bytes32) view returns(bool)'
  ],provider);
  const a=await core.anchoredRecords(bundle.record.evidenceId,{blockTag});
  if(a.leaf!==bundle.leaf||a.batchId!==bundle.batchId||a.index!==BigInt(bundle.leafIndex)||a.method!==BigInt(bundle.method==='batch'?2:1))throw Error('On-chain record mismatch');
  if(bundle.method==='batch'){const b=await core.batches(bundle.batchId,{blockTag});if(b.root!==bundle.expectedRoot||b.count!==BigInt(bundle.recordCount)||b.schemaVersion!==2n)throw Error('On-chain batch mismatch');}
  if(!await core.isAnchored(trust.coreAddress,bundle.record.evidenceId,bundle.leaf,{blockTag}))throw Error('Not anchored');
  return {...local,authenticOnChainCommitment:true,verifiedBlock:blockTag,chainId:String(network.chainId),coreAddress:trust.coreAddress};
}
