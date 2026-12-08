const fs=require('fs'),E=require('ethers'),assert=require('assert/strict'),crypto=require('crypto');
const {Pool}=require('pg'),{renewableRpcRequest}=require('../backend/build/rpc-auth'),v=require('../dist/src/evidence');
const out='../../.runtime/acceptance',manifest=JSON.parse(fs.readFileSync('../../.runtime/demo/deployment-manifest.json')),keys=JSON.parse(fs.readFileSync('../../.runtime/demo/secrets/accounts.json')),users=JSON.parse(fs.readFileSync(fs.existsSync('../../.runtime/demo/secrets/demo-presentation-users.json')?'../../.runtime/demo/secrets/demo-presentation-users.json':'../../.runtime/demo/secrets/users.json'));
const provider=new E.JsonRpcProvider(renewableRpcRequest('http://127.0.0.1:21545',{signingKey:fs.readFileSync('../../.runtime/demo/secrets/rpc-private.pem','utf8')}));provider.pollingInterval=400;
const wallets=keys.map(k=>new E.Wallet(k.privateKey,provider)),indices={sppg:0,bgn:1,pemda:2,inspektorat:3,kemendikdasmen:4,vendor:5,school:6,auditor:9,investigator:10,research:11,public:12},tokens={};
const contracts=Object.fromEntries(manifest.deployments.map(d=>[d.name,new E.Contract(d.address,JSON.parse(fs.readFileSync(`artifacts/contracts/${d.name}.sol/${d.name}.json`)).abi,provider)]));
const statePath=out+'/test-results/integration-progress.json',state=fs.existsSync(statePath)?JSON.parse(fs.readFileSync(statePath)):{transactions:{},checks:[]};
const save=()=>fs.writeFileSync(statePath,JSON.stringify(state,null,2));
async function api(role,url,body,expected=200){if(role&&!tokens[role]){const r=await fetch('http://127.0.0.1:3215/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'lab.'+role,password:users['lab.'+role].password})});const b=await r.json();assert.equal(r.status,200,'login '+role);tokens[role]=b.accessToken;}
const r=await fetch('http://127.0.0.1:3215'+url,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',...(role?{authorization:'Bearer '+tokens[role]}:{}),'idempotency-key':crypto.randomUUID()},body:body===undefined?undefined:JSON.stringify(body)});const b=await r.json();assert.equal(r.status,expected,url+' '+JSON.stringify(b));return b;}
async function send(role,name,method,args,label){if(state.transactions[label]){const r=await provider.getTransactionReceipt(state.transactions[label]);assert.equal(r.status,1);return r;}
const w=wallets[['approve','submitReceipt'].includes(method)?0:indices[role]],prepared=await api(role,'/transactions/prepare',{contract:name,method,args,sender:w.address}),raw=await w.signTransaction(prepared),hash=E.keccak256(raw);
fs.appendFileSync(out+'/test-results/integration-journal.jsonl',JSON.stringify({label,hash,stage:'signed-before-submit'})+'\n');
await api(role,'/transactions/submit',{rawTransaction:raw});const receipt=await provider.waitForTransaction(hash,1,90000);assert.equal(receipt.status,1);state.transactions[label]=hash;save();fs.appendFileSync(out+'/test-results/integration-receipts.jsonl',JSON.stringify({label,...receipt.toJSON()})+'\n');return receipt;}
const H=E.id,hash=(t,a)=>E.keccak256(E.AbiCoder.defaultAbiCoder().encode(t,a)),core=contracts.EvidenceAnchoring,wf=contracts.ApprovalWorkflow,registry=contracts.InstitutionRegistry;
async function request(name,action,subject,payload,label){const end=Number((await provider.getBlock('latest')).timestamp)+86400,r=await send('sppg','ApprovalWorkflow','createRequest',[await contracts[name].getAddress(),H(action),subject,payload,String(await wf.requestNonces(wallets[0].address)),end],label+' request');return r.logs.map(l=>{try{return wf.interface.parseLog(l);}catch{return null;}}).find(l=>l?.name==='Requested').args[0];}
async function approve(r,label){for(const role of ['bgn','pemda','inspektorat']){if(state.transactions[label+' '+role])continue;const t=await api(role,'/signing/approval',{requestId:r}),sig=await wallets[indices[role]].signTypedData(t.domain,t.types,t.value);await send(role,'ApprovalWorkflow','approve',[r,t.value.institution,t.value.nonce,t.value.expiry,t.value.accountEpoch,sig],label+' '+role);}}
async function approvals(name,action,subject,payload,label){const r=await request(name,action,subject,payload,label);await approve(r,label);return r;}
async function check(name,fn){await fn();if(!state.checks.some(c=>c.name===name))state.checks.push({name,status:'PASS',timestamp:new Date().toISOString()});save();}
async function run(){const {sppg:S,vendor:V,school:D}=manifest.entities,proc=H('demo12a1-procurement');
 await check('backend health and correct isolated chain',async()=>{assert((await api(null,'/health/ready')).ready);assert.equal((await api('auditor','/contracts')).chainId,20261201);});
 await check('auditor API rejects state changes and proposal creation',async()=>{for(const [name,method,args]of [['ProjectProposal','createProposal',[H('forbidden'),S,H('p'),S,1,0,2000000000]],['EvidenceAnchoring','dispute',[H('unknown'),H('x')]],['PaymentAuthorization','settle',[H('unknown')]]])await api('auditor','/transactions/prepare',{contract:name,method,args,sender:wallets[9].address},403);});
 await send('sppg','EvidenceAnchoring','createProcurement',[proc,S,V,100,10,H('proc-doc'),await approvals('EvidenceAnchoring','PROCUREMENT',proc,hash(['bytes32','bytes32','bytes32','uint256','uint256','bytes32','uint64'],[proc,S,V,100,10,H('proc-doc'),1]),'procurement')],'procurement execute');
 for(const [i,method]of ['individual','batch'].entries()){
  const dist=H('demo12a1-distribution-'+method),doc='Synthetic final demonstration evidence '+method,digest=E.sha256(E.toUtf8Bytes(doc));
  await send('sppg','EvidenceAnchoring','createDistribution',[dist,proc,D,5,digest],method+' distribution');
  if((await core.receiptHashes(dist)).match(/^0x0{64}$/)){
   const qr=await api('sppg','/qr',{distributionId:dist});
   await api('auditor','/qr/consume',qr,403);
   assert.equal((await api('school','/qr/consume',qr)).status,'available');
   assert.equal((await api('school','/qr/consume',qr)).status,'available');
   const t=await api('school','/signing/receipt',{distributionId:dist}),sig=await wallets[6].signTypedData(t.domain,t.types,t.value);
   const tx=await api('school','/qr/confirm',{token:qr,receipt:t.value,signature:sig});
   const receipt=await provider.waitForTransaction(tx.hash,1,90000);
   assert.equal(receipt.status,1);
   assert.equal((await api('school','/qr/confirm',{token:qr})).hash,tx.hash);
   assert.equal((await api('school','/qr/consume',qr,409)).error.code,'QR_ALREADY_USED');
   state.transactions[method+' receipt']=tx.hash;save();
  }
  const eid=H('demo12a1-evidence-'+method);
  if((await core.anchoredRecords(eid)).method===0n){await api('sppg','/documents',{distributionId:dist,content:doc});const p=await core.procurements(proc),d=await core.distributions(dist),b=await provider.getBlock('latest');
   const r={schemaVersion:2,evidenceId:eid,procurementId:proc,distributionId:dist,sppgId:S,schoolId:D,confirmedQuantity:5,documentDigest:digest,dossierDigest:H('dossier'),schoolReceiptHash:await core.receiptHashes(dist),sppgApprovalId:await registry.registrationRequests(S),vendorApprovalId:await registry.registrationRequests(V),schoolApprovalId:await registry.registrationRequests(D),procurementApprovalId:await core.procurementApprovalRequests(proc),distributionRevision:String(d.revision),procurementVersion:String(p.version),policyVersion:String(await wf.policyVersion()),observedAt:String(await core.receiptConfirmedAt(dist)),signedAt:b.timestamp,signer:wallets[0].address,accountEpoch:'1',nonce:String(await core.evidenceNonces(wallets[0].address)),expiry:b.timestamp+3600,evidenceType:1},sig=await wallets[0].signTypedData(v.domain('20261201',await core.getAddress()),v.types,r);
   await api('sppg','/evidence',{record:v.canonicalRecord(r),signature:sig});await api('auditor','/evidence',{record:v.canonicalRecord(r),signature:sig},403);
   await send('sppg','EvidenceAnchoring',method==='individual'?'anchorIndividual':'anchorBatch',method==='individual'?[r,sig]:[await core.nextBatchId(wallets[0].address),[r],[sig]],method+' anchor');
  }
  const bundle=await api('auditor','/evidence/'+eid+'/proof');fs.writeFileSync(out+'/test-results/proof-'+method+'.json',JSON.stringify(bundle,null,2));
  await check(method+' authentic on-chain proof and tampered document rejection',async()=>{await v.verifyOnChain(bundle,{chainId:'20261201',coreAddress:await core.getAddress(),runtimeCodeHash:manifest.deployments.find(x=>x.name==='EvidenceAnchoring').bytecode_keccak256},provider,Buffer.from(doc));assert.throws(()=>v.verifyBundle(bundle,Buffer.from('tampered')));});
  const leaf=(await core.anchoredRecords(eid)).leaf;
  if(!await contracts.PaymentAuthorization.authorized(dist)){const r=await approvals('PaymentAuthorization','PAYMENT',dist,hash(['bytes32','bytes32','bytes32'],[dist,eid,leaf]),method+' payment');await send('sppg','PaymentAuthorization','authorize',[dist,eid,r],method+' authorize');}
  await send('sppg','PaymentAuthorization','settle',[dist],method+' settle');
  await check(method+' duplicate settlement and cross-method duplicate rejection',async()=>{await api('sppg','/transactions/prepare',{contract:'PaymentAuthorization',method:'settle',args:[dist],sender:wallets[0].address},409);assert.equal((await core.distributions(dist)).state,5n);const args=method==='individual'?[await core.nextBatchId(wallets[0].address),[bundle.record],[bundle.signature]]:[bundle.record,bundle.signature];await api('sppg','/transactions/prepare',{contract:'EvidenceAnchoring',method:method==='individual'?'anchorBatch':'anchorIndividual',args,sender:wallets[0].address},409);});
 }
 await api('research','/audit/reconcile',{});
 await check('public aggregate exact allowlist, no institutional or document details',async()=>{const b=await api(null,'/public/summary');assert.deepEqual(Object.keys(b).sort(),['project','synthetic','version','asOfBlock','allocation','reserved','expenditure','remaining','distributionQuantity','transactionStatus','unit'].sort());assert.equal(b.expenditure,'100');const held=await core.distributions(H('demo12a1-investigation'));assert.equal(b.distributionQuantity,String(10n+held.quantity));});
 await check('observer non-voting synchronization and gateway denylist',async()=>{const b=await api('auditor','/network/observer');assert(b.available&&b.consistent);assert.equal(b.validatorCount,4);assert.equal(b.observerIsValidator,false);for(const method of ['eth_sendRawTransaction','eth_sendTransaction','admin_addPeer','qbft_proposeValidatorVote']){const r=await fetch('http://127.0.0.1:21549',{method:'POST',body:JSON.stringify({jsonrpc:'2.0',id:1,method,params:[]})});assert.equal(r.status,403);}});
 console.log(JSON.stringify({checks:state.checks.length,transactions:Object.keys(state.transactions).length,status:'PASS'}));
}
module.exports={api,send,request,approve,approvals,provider,wallets,indices,contracts,manifest,state,check,run};
if(require.main===module)run().catch(e=>{fs.appendFileSync(out+'/test-results/integration-failures.jsonl',JSON.stringify({timestamp:new Date().toISOString(),error:e.message})+'\n');console.error(e.message);process.exitCode=1;}).finally(()=>provider.destroy());
