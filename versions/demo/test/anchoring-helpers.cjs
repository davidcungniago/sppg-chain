const h=require('./helpers.cjs');
const v=require('../dist/src/evidence.js');
const {ethers,H,Z,S,V,D}=h;
async function fixture(){
 const a=await ethers.getSigners();
 const initial=[{who:a[0].address,institution:0,scope:S,roles:70},...a.slice(1,5).map((x,i)=>({who:x.address,institution:i+1,scope:Z,roles:1})),{who:a[5].address,institution:0,scope:V,roles:8},{who:a[6].address,institution:0,scope:D,roles:16},{who:a[7].address,institution:0,scope:h.S2,roles:4},{who:a[8].address,institution:0,scope:h.D2,roles:16},{who:a[10].address,institution:0,scope:Z,roles:128}];
 const registry=await(await ethers.getContractFactory('InstitutionRegistry')).deploy(initial);
 const workflow=await(await ethers.getContractFactory('ApprovalWorkflow')).deploy(registry);await registry.bindWorkflow(workflow);
 const core=await(await ethers.getContractFactory('EvidenceAnchoring')).deploy(registry,workflow);
 const payment=await(await ethers.getContractFactory('PaymentAuthorization')).deploy(core,core);
 const e={a,registry,workflow,core,anchor:core,payment,harness:false};await h.prepare(e);await h.procurement(e,{quantity:1000n});return e;
}
async function records(e,n,{start=0,confirm=true}={}){
 const out=[],nonce=await e.core.evidenceNonces(e.a[0].address);
 for(let i=0;i<n;i++){
  const document=Buffer.from('SPPG synthetic delivery document '+(start+i),'utf8'),digest=v.fileDigest(document);
  const d=await h.distribution(e,{id:H('phase4-distribution-'+(start+i)),quantity:1n,digest});
  if(confirm)await h.confirm(e,d);
  const state=await e.core.distributions(d.id),q=await e.core.procurements(d.procurementId),block=await ethers.provider.getBlock('latest');
  const record={schemaVersion:2,evidenceId:H('phase4-evidence-'+(start+i)),procurementId:d.procurementId,distributionId:d.id,sppgId:S,schoolId:D,confirmedQuantity:d.quantity,documentDigest:digest,dossierDigest:v.fileDigest(Buffer.from('synthetic dossier')),schoolReceiptHash:await e.core.receiptHashes(d.id),sppgApprovalId:await e.registry.registrationRequests(S),vendorApprovalId:await e.registry.registrationRequests(V),schoolApprovalId:await e.registry.registrationRequests(D),procurementApprovalId:await e.core.procurementApprovalRequests(d.procurementId),distributionRevision:state.revision,procurementVersion:q.version,policyVersion:await e.workflow.policyVersion(),observedAt:confirm?await e.core.receiptConfirmedAt(d.id):block.timestamp,signedAt:block.timestamp,signer:e.a[0].address,accountEpoch:(await e.registry.account(e.a[0].address))[4],nonce:nonce+BigInt(i),expiry:block.timestamp+3600,evidenceType:1};
  const signature=await sign(e,record);out.push({value:record,signature,document,d,leaf:v.leaf(record,'31337',await e.core.getAddress())});
 }
 return out;
}
async function sign(e,value,domainOverride={}){return e.a[0].signTypedData({...v.domain('31337',await e.core.getAddress()),...domainOverride},v.types,value);}
async function batch(e,xs){const id=await e.core.nextBatchId(e.a[0].address);await e.core.anchorBatch(id,xs.map(x=>x.value),xs.map(x=>x.signature));return id;}
function bundle(x,core,{id=Z,index=0,xs=[x]}={}){const leaves=xs.map(a=>a.leaf),t=v.tree(leaves);return{record:v.canonicalRecord(x.value),signature:x.signature,chainId:'31337',coreAddress:core,method:id===Z?'individual':'batch',leaf:x.leaf,batchId:id,leafIndex:index,recordCount:xs.length,proof:id===Z?[]:t.proofs[index],expectedRoot:id===Z?x.leaf:v.boundRoot(t.root,id,xs.length,'31337',core)};}
module.exports={...h,v,fixture,records,sign,batch,bundle};
