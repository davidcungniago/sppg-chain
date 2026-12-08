const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),results=[];

(async()=>{
 for(const version of ['historical','demo']){
  const base=path.join(root,'versions',version);
  const {passwordHash,passwordValid}=require(path.join(base,'backend/build/security'));
  const {LocalDocumentStorage}=require(path.join(base,'backend/build/storage'));
  const {createApp}=require(path.join(base,'backend/build/app'));
  const check=async(name,fn)=>{await fn();results.push({version,name,status:'PASS'});};
  await check('password hash is salted and incorrect credentials fail',async()=>{const a=passwordHash('synthetic-test-fixture-12b'),b=passwordHash('synthetic-test-fixture-12b');assert.notEqual(a,b);assert(passwordValid('synthetic-test-fixture-12b',a));assert(!passwordValid('wrong',a));});
  await check('invalid password length fails',async()=>{assert.throws(()=>passwordHash('short'));assert(!passwordValid('x'.repeat(129),passwordHash('synthetic-test-fixture-12b')));});
  const dir=path.join(root,'.runtime','storage-smoke-'+version+'-'+crypto.randomUUID()),store=new LocalDocumentStorage(dir);fs.mkdirSync(dir,{recursive:true});
  await check('file path traversal rejected',()=>assert.rejects(()=>store.get('../outside')));
  await check('oversized evidence rejected',()=>assert.rejects(()=>store.put(Buffer.alloc(1048577))));
  const bytes=Buffer.from('synthetic publication storage fixture'),id=await store.put(bytes);
  await check('digest and duplicate storage deterministic',async()=>{assert.equal(id,crypto.createHash('sha256').update(bytes).digest('hex'));assert.equal(await store.put(bytes),id);});
  await check('altered document detected',async()=>{fs.writeFileSync(path.join(dir,id),'altered');await assert.rejects(()=>store.get(id));});
  const app=createApp({query:async()=>{throw Object.assign(Error('intentional isolated database outage'),{code:'ECONNREFUSED'});}},dir);
  try{
   const url=await app.listen({host:'127.0.0.1',port:0});
   await check('actual loopback HTTP live endpoint responds',async()=>assert.equal((await fetch(url+'/health/live')).status,200));
   await check('readiness fails closed without database',async()=>assert.equal((await fetch(url+'/health/ready')).status,503));
   await check('protected request requires session',async()=>assert.equal((await fetch(url+'/me')).status,401));
  }finally{await app.close();}
  if(version!=='demo')continue;

  const hex=n=>'0x'+n.repeat(64),id1=hex('1'),scope=hex('2'),digest=hex('3'),requestId=hex('4');
  const event={args:[id1,scope,digest,scope,20n,0n,2000000000n],transactionHash:hex('5')};
  const proposal={sppg:scope,digest,scope,budget:20n,revision:0n,expiry:2000000000n,status:1n,requestId};
  const distribution={procurementId:id1,schoolId:scope,state:1n,revision:1n,quantity:3n,evidenceDigest:digest};
  const procurement={sppg:scope,vendor:hex('6')};
  let dbDown=false,rpcDown=false,projectionWrites=0,contractProposal=proposal,chainEvent=event,prepared=null;
  const user={id:'user-1',role:'AUDITOR',scope,institution:1,account:null};
  const db={query:async sql=>{if(dbDown)throw Object.assign(Error('db down'),{code:'ECONNREFUSED'});if(sql.includes('FROM sessions'))return{rowCount:1,rows:[user]};if(sql.includes('FROM evidence e WHERE e.id'))return{rowCount:1,rows:[{id:id1,owner_id:user.id}]};if(sql.includes('INSERT INTO project_proposals')){projectionWrites++;return{rowCount:1,rows:[]};}if(sql.includes('INSERT INTO qr_tokens'))return{rowCount:1,rows:[{expires_at:new Date('2030-01-01T00:00:00.000Z')}]};return{rowCount:0,rows:[]};}};
  const proposalContract={filters:{ProposalCreated:()=>({})},queryFilter:async()=>[chainEvent],proposals:async()=>contractProposal,payload:async()=>hex('7'),nextRevision:async()=>1n};
  const chain={contracts:{ProjectProposal:proposalContract},manifest:{startBlock:1,chainId:1337,deployments:[]},provider:{getBlockNumber:async()=>{if(rpcDown)throw Object.assign(Error('rpc down'),{code:'NETWORK_ERROR'});return 1;},getBlock:async()=>null},core:{distributions:async()=>distribution,procurements:async()=>procurement,anchoredRecords:async()=>({method:1n}),filters:{IndividualAnchored:()=>({})}},registry:{account:async()=>[1n,scope,16n,true,0n]},evidenceLogs:async()=>[],prepare:async(...args)=>{prepared=args;return{prepared:true};}};
  const api=createApp(db,dir,chain);
  const request=(method,url,payload,headers={})=>api.inject({method,url,payload,headers:{authorization:'Bearer smoke-session',...headers}});
  try{
   await check('OpenAPI describes proposal data and structured errors',async()=>{const spec=(await api.inject('/openapi.json')).json();assert.equal(spec.paths['/proposals'].get.responses['200'].content['application/json'].schema.properties.authoritative.enum[0],'blockchain');assert(spec.paths['/proposals'].get.responses['503'].content['application/json'].schema.properties.error);assert.equal(spec.paths['/transactions/submit'].post.parameters.find(p=>p.name==='idempotency-key').required,true);});
   await check('invalid submit key and proposal arguments rejected before RPC',async()=>{let r=await request('POST','/transactions/submit',{rawTransaction:'0x12'});assert.equal(r.statusCode,400);assert.equal(r.json().error.code,'INVALID_IDEMPOTENCY_KEY');r=await request('POST','/proposals/prepare',{method:'createProposal',args:[id1],sender:'0x'+'1'.repeat(40)});assert.equal(r.statusCode,400);r=await request('POST','/proposals/prepare',{method:'createProposal',args:[id1,scope,digest,scope,'20','0','bad'],sender:'0x'+'1'.repeat(40)});assert.equal(r.statusCode,400);assert.equal(r.json().error.code,'INVALID_PROPOSAL_ARGUMENTS');});
   await check('valid proposal arguments allow numeric expiry',async()=>{const r=await request('POST','/proposals/prepare',{method:'createProposal',args:[id1,scope,digest,scope,'20','0',2000000000],sender:'0x'+'1'.repeat(40)});assert.equal(r.statusCode,200);assert.equal(prepared[1],'ProjectProposal');});
   await check('consistent proposal event and state produce one projection',async()=>{const r=await request('GET','/proposals');assert.equal(r.statusCode,200);assert.equal(r.json().proposals[0].budget,'20');assert.equal(projectionWrites,1);});
   await check('proposal mismatch fails without updating projection',async()=>{contractProposal={...proposal,digest:hex('8')};const r=await request('GET','/proposals');assert.equal(r.statusCode,503);assert.equal(r.json().error.code,'PROPOSAL_PROJECTION_INCONSISTENT');assert.equal(projectionWrites,1);contractProposal=proposal;});
   await check('duplicate proposal events fail without updating projection',async()=>{proposalContract.queryFilter=async()=>[chainEvent,chainEvent];const r=await request('GET','/proposals');assert.equal(r.statusCode,503);assert.equal(projectionWrites,1);proposalContract.queryFilter=async()=>[chainEvent];});
   await check('distribution record returns matching chain state',async()=>{const r=await request('GET','/chain/records/distribution/'+id1);assert.equal(r.statusCode,200);assert.equal(r.json().procurementId,id1);assert.equal(r.json().schoolId,scope);});
   await check('distribution QR reflects chain school and revision',async()=>{user.role='SCHOOL';user.account='0x'+'1'.repeat(40);const r=await request('POST','/qr',{distributionId:id1});assert.equal(r.statusCode,200);assert.equal(r.json().schoolId,scope);assert.equal(r.json().revision,'1');assert.equal(r.json().distributionId,id1);user.role='AUDITOR';user.account=null;});
   await check('altered distribution QR metadata rejected',async()=>{user.role='SCHOOL';user.account='0x'+'1'.repeat(40);const r=await request('POST','/qr/consume',{id:crypto.randomUUID(),nonce:'nonce',distributionId:id1,schoolId:hex('9')});assert.equal(r.statusCode,409);assert.equal(r.json().error.code,'QR_METADATA_ALTERED');user.role='AUDITOR';user.account=null;});
   await check('missing anchor event returns explicit dependency error',async()=>{const r=await request('GET','/evidence/'+id1+'/proof');assert.equal(r.statusCode,503);assert.equal(r.json().error.code,'ANCHOR_DATA_INCOMPLETE');});
   await check('RPC outage and missing block return 503',async()=>{rpcDown=true;let r=await request('GET','/proposals');assert.equal(r.statusCode,503);assert.equal(r.json().error.code,'DEPENDENCY_UNAVAILABLE');rpcDown=false;r=await request('GET','/network/status');assert.equal(r.statusCode,503);assert.equal(r.json().error.code,'RPC_UNAVAILABLE');});
   await check('database outage on authenticated read returns 503',async()=>{dbDown=true;const r=await request('GET','/proposals');assert.equal(r.statusCode,503);assert.equal(r.json().error.code,'DEPENDENCY_UNAVAILABLE');dbDown=false;});
  }finally{await api.close();}
 }
 console.log(JSON.stringify({status:'PASS',checks:results.length,results,postgresIntegration:false,reason:'Isolated dependency-failure smoke; fresh Docker integration recorded separately'}));
})().catch(e=>{console.error(e.code||e.stack||e.message);process.exitCode=1;});
