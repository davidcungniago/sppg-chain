import {TransactionRepository} from './repositories';
import {Contract,Interface,JsonRpcProvider,Transaction,keccak256,verifyTypedData,ZeroHash,Wallet} from 'ethers';
import {Pool} from 'pg';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import path from 'node:path';
export const json=(v:unknown)=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x);
export function fail(code:string,status=409):never{throw Object.assign(Error(code),{statusCode:status,code});}
export interface Actor{id:string;role:string;scope:string;institution:number;account:string;qrTokenId?:string;}
const access:Record<string,string[]>={createProposal:['SPPG'],executeProposal:['SPPG'],cancelProposal:['SPPG'],configurePaymentPolicy:['SPPG'],configureGovernancePolicy:['SPPG'],expire:['SPPG'],createRequest:['SPPG'],approve:['BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN'],reject:['BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN'],activateEntity:['SPPG'],configureAccount:['SPPG'],setEntityActive:['SPPG'],allocateBudget:['SPPG'],createProcurement:['SPPG'],correctProcurement:['SPPG'],createDistribution:['SPPG'],submitReceipt:['SCHOOL'],anchorIndividual:['SPPG'],anchorBatch:['SPPG'],bindPayment:['SPPG'],authorize:['SPPG'],settle:['SPPG'],voidAuthorization:['SPPG'],dispute:['SPPG','SCHOOL','INVESTIGATOR'],reopenDistribution:['SPPG']};
export class ChainService {
 private transactions:TransactionRepository;
 relayerWallet?:Wallet;
 experimentId?:string;
 private clocks=new Map<string,bigint>();
 contracts:Record<string,Contract>={}; interfaces:Record<string,Interface>={}; manifest:any; verified=false;
 constructor(public db:Pool,public provider:JsonRpcProvider,public root:string,manifestPath:string,public relayer:string){
  this.transactions=new TransactionRepository(db);
  this.manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
  for(const d of this.manifest.deployments){const abi=JSON.parse(readFileSync(path.join(root,'artifacts/contracts',d.name+'.sol',d.name+'.json'),'utf8')).abi;this.interfaces[d.name]=new Interface(abi);this.contracts[d.name]=new Contract(d.address,abi,provider);}
 }
 async verify(){this.verified=false;if((await this.provider.getNetwork()).chainId!==BigInt(this.manifest.chainId))fail('CHAIN_MISMATCH',503);for(const d of this.manifest.deployments){if(keccak256(await this.provider.getCode(d.address))!==d.bytecode_keccak256)fail('BYTECODE_MISMATCH',503);}this.verified=true;return true;}
 get core(){return this.contracts.EvidenceAnchoring;}get registry(){return this.contracts.InstitutionRegistry;}get workflow(){return this.contracts.ApprovalWorkflow;}
 async evidenceLogs(filter:any){
  // Besu restricts RPC log ranges. Pin the head and paginate without changing node limits.
  const head=await this.provider.getBlockNumber(),logs:any[]=[];
  for(let from=0;from<=head;from+=1000)logs.push(...await this.core.queryFilter(filter,from,Math.min(head,from+999)));
  return logs;
 }
 async relay(actor:Actor,name:string,method:string,args:any[],key:string){
  if(!this.relayerWallet||!['approve','submitReceipt','anchorIndividual','anchorBatch'].includes(method))fail('RELAY_FORBIDDEN',403);
  const data=this.interfaces[name]?.encodeFunctionData(method,args);if(!data)fail('UNKNOWN_CONTRACT',400);
  const old=await this.transactions.findIdempotent(actor.id,key);if(old.rowCount){if(old.rows[0].payload_hash!==keccak256(data))fail('IDEMPOTENCY_CONFLICT');return this.track(old.rows[0].transaction_hash);}
  const prepared=await this.prepare(actor,name,method,args,this.relayer);return this.submit(actor,await this.relayerWallet.signTransaction(prepared),key);
 }
 async authorize(actor:Actor,name:string,method:string,args:any[],sender:string){
  if(!Object.hasOwn(access,method)||!access[method].includes(actor.role)||!Object.hasOwn(this.interfaces,name))fail('ROLE_FORBIDDEN',403);
  if(!actor.account)fail('WALLET_NOT_BOUND',403);
  if(method==='approve'){
   const [id,inst,nonce,expiry,epoch,sig]=args,r=await this.workflow.requests(id);
   const types={Approval:[['requestId','bytes32'],['institution','uint8'],['payload','bytes32'],['nonce','uint256'],['expiry','uint64'],['accountEpoch','uint64']].map(([name,type])=>({name,type}))};
   const signer=verifyTypedData({name:'SPPG Approval',version:'1',chainId:this.manifest.chainId,verifyingContract:await this.workflow.getAddress()},types,{requestId:id,institution:inst,payload:r.payload,nonce,expiry,accountEpoch:epoch},sig);
   if(Number(inst)!==actor.institution||signer.toLowerCase()!==actor.account.toLowerCase()||sender.toLowerCase()!==this.relayer.toLowerCase())fail('INSTITUTION_SIGNATURE',403);
  }else if(method==='submitReceipt'){
   const r=args[0],d=await this.core.distributions(r.distributionId);if(!actor.qrTokenId||name!=='EvidenceAnchoring')fail('QR_GRANT_REQUIRED',403);if(r.signer.toLowerCase()!==actor.account.toLowerCase()||d.schoolId!==actor.scope||sender.toLowerCase()!==this.relayer.toLowerCase())fail('SCHOOL_SCOPE',403);
  }else if(['anchorIndividual','anchorBatch'].includes(method)){const records=method==='anchorIndividual'?[args[0]]:args[1];if(![actor.account.toLowerCase(),this.relayer.toLowerCase()].includes(sender.toLowerCase())||records.some((r:any)=>r.signer.toLowerCase()!==actor.account.toLowerCase()))fail('EVIDENCE_SIGNER',403);}else if(sender.toLowerCase()!==actor.account.toLowerCase())fail('WALLET_MISMATCH',403);
  if(method==='bindPayment'){
   const payment=await this.contracts.PaymentAuthorization.getAddress();
   if(name!=='EvidenceAnchoring'||String(args[0]).toLowerCase()!==payment.toLowerCase())fail('PAYMENT_BINDING_TARGET',403);
  }
  if(['createProposal','executeProposal','cancelProposal'].includes(method)){if(name!=='ProjectProposal')fail('WRONG_PROPOSAL_CONTRACT',403);const scope=method==='createProposal'?args[1]:(await this.contracts.ProjectProposal.proposals(args[0])).scope;if(scope!==actor.scope)fail('PROPOSAL_SCOPE',403);}
  if(actor.role==='INVESTIGATOR'){const a=await this.registry.account(actor.account);if(!a[3]||(a[2]&128n)===0n)fail('INVESTIGATOR_REVOKED',403);}
  if(method==='createDistribution'&&String(args[4]).toLowerCase()==='0xe3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')fail('DOCUMENT_REQUIRED',400);
  if(actor.role==='SPPG'){
   const a=await this.registry.account(actor.account);if(!a[3]||a[1]!==actor.scope)fail('SCOPE_REVOKED',403);
   if(['createProcurement','allocateBudget'].includes(method)&&args[method==='allocateBudget'?0:1]!==actor.scope)fail('SPPG_SCOPE',403);
   if(['createDistribution','correctProcurement'].includes(method)){const q=await this.core.procurements(args[method==='createDistribution'?1:0]);if(q.sppg!==actor.scope)fail('PROCUREMENT_SCOPE',403);}
   if(['authorize','settle','voidAuthorization','reopenDistribution','dispute'].includes(method)){const d=await this.core.distributions(args[0]),q=await this.core.procurements(d.procurementId);if(q.sppg!==actor.scope)fail('DISTRIBUTION_SCOPE',403);}
   if(method==='anchorIndividual'&&args[0].sppgId!==actor.scope)fail('EVIDENCE_SCOPE',403);
   if(method==='anchorBatch'&&args[1].some((r:any)=>r.sppgId!==actor.scope))fail('EVIDENCE_SCOPE',403);
  }
 }
 async prepare(actor:Actor,name:string,method:string,args:any[],sender:string){if(!Object.hasOwn(access,method)||!access[method].includes(actor.role)||!Object.hasOwn(this.interfaces,name))fail('ROLE_FORBIDDEN',403);await this.verify();const data=this.interfaces[name].encodeFunctionData(method,args),normalized=this.interfaces[name].decodeFunctionData(method,data).toArray();await this.authorize(actor,name,method,normalized,sender);const to=await this.contracts[name].getAddress();await this.provider.call({from:sender,to,data});return{chainId:this.manifest.chainId,to,data,value:'0',nonce:await this.provider.getTransactionCount(sender,'pending'),gasLimit:String((await this.provider.estimateGas({from:sender,to,data}))*12n/10n),gasPrice:'0',type:0};}
 async submit(actor:Actor,raw:string,key:string){
  if(!/^[A-Za-z0-9_-]{8,100}$/.test(key))fail('IDEMPOTENCY_KEY',400);
  const t=Transaction.from(raw);if(!t.from||!t.to||!t.hash||t.gasLimit===0n||t.value!==0n||t.chainId!==BigInt(this.manifest.chainId))fail('INVALID_TRANSACTION',400);
  const name=this.manifest.deployments.find((d:any)=>d.address.toLowerCase()===t.to!.toLowerCase())?.name;if(!name)fail('UNKNOWN_CONTRACT',403);
  const decoded=this.interfaces[name].parseTransaction({data:t.data});if(!decoded)fail('UNKNOWN_METHOD',400);
  const old=await this.db.query('SELECT * FROM transactions WHERE user_id=$1 AND idempotency_key=$2',[actor.id,key]);if(old.rowCount){if(old.rows[0].transaction_hash!==t.hash)fail('IDEMPOTENCY_CONFLICT');return this.track(old.rows[0].transaction_hash);}
  await this.verify();await this.authorize(actor,name,decoded.name,decoded.args.toArray(),t.from);
  const c=await this.db.connect();try{await c.query('BEGIN');await c.query('SELECT pg_advisory_xact_lock(hashtext($1))',[t.from.toLowerCase()]);const existing=await c.query('SELECT transaction_hash FROM transactions WHERE transaction_hash=$1',[t.hash]);if(existing.rowCount)fail('TRANSACTION_ALREADY_SUBMITTED');const pending=await c.query("SELECT raw_transaction FROM transactions WHERE status IN ('prepared','pending')");if(pending.rows.some(r=>{const x=Transaction.from(r.raw_transaction);return x.from?.toLowerCase()===t.from!.toLowerCase()&&x.nonce===t.nonce;}))fail('NONCE_RESERVED');const nonce=await this.provider.getTransactionCount(t.from,'pending');if(t.nonce!==nonce)fail('NONCE_CONFLICT');if(decoded.name==='submitReceipt'){
   const receipt=decoded.args[0];
   const reserved=await c.query("UPDATE qr_tokens SET pending_transaction_hash=$1 WHERE id=$2 AND distribution_id=$3 AND school_id=$4 AND revision=$5 AND expires_at>now() AND revoked_at IS NULL AND consumed_at IS NULL AND pending_transaction_hash IS NULL",[t.hash,actor.qrTokenId,receipt.distributionId,actor.scope,String(receipt.revision)]);
   if(!reserved.rowCount)fail('QR_UNAVAILABLE');
  }await c.query('INSERT INTO transactions(id,user_id,idempotency_key,payload_hash,raw_transaction,transaction_hash,status,contract_name,method) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[randomUUID(),actor.id,key,keccak256(t.data),raw,t.hash,'prepared',name,decoded.name]);await c.query('COMMIT');}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
  // Durable raw signed transaction precedes broadcast. A crash can safely rebroadcast identical bytes.
  this.clocks.set(t.hash,process.hrtime.bigint());try{await this.provider.broadcastTransaction(raw);await this.db.query("UPDATE transactions SET status='pending' WHERE transaction_hash=$1 AND status='prepared'",[t.hash]);}catch(e){if(!await this.provider.getTransaction(t.hash))throw e;}
  return this.track(t.hash);
 }
 async track(hash:string){const rejected=await this.db.query("SELECT status FROM transactions WHERE transaction_hash=$1 AND status='rejected'",[hash]);if(rejected.rowCount)return{hash,status:'rejected'};const receipt=await this.provider.getTransactionReceipt(hash);if(!receipt)return{hash,status:'pending'};const events=[];for(const log of receipt.logs){const d=this.manifest.deployments.find((d:any)=>d.address.toLowerCase()===log.address.toLowerCase());if(d)try{const e=this.interfaces[d.name].parseLog(log);if(e)events.push({name:e.name,args:e.args.toArray()});}catch{}}
  if(receipt.status===1&&events.length===0)fail('EXPECTED_EVENT_MISSING',503);
  const status=receipt.status===1?'confirmed':'reverted';
  if(events.some(e=>e.name==='ReceiptSubmitted')&&status==='confirmed'){
   await this.db.query("UPDATE qr_tokens SET consumed_at=now(),confirmed_transaction_hash=$1,consumed_by=(SELECT user_id FROM transactions WHERE transaction_hash=$1),pending_transaction_hash=NULL WHERE pending_transaction_hash=$1",[hash]);
  }else if(status==='reverted'){
   await this.db.query("UPDATE qr_tokens SET pending_transaction_hash=NULL WHERE pending_transaction_hash=$1",[hash]);
  }
  await this.db.query('UPDATE transactions SET status=$1,receipt=$2 WHERE transaction_hash=$3',[status,json(receipt.toJSON()),hash]);const row=await this.transactions.findHash(hash);if(row.rowCount){const tx=Transaction.from(row.rows[0].raw_transaction),started=this.clocks.get(hash);await this.db.query("INSERT INTO observations(experiment_id,transaction_hash,metrics) VALUES($1,$2,$3) ON CONFLICT(transaction_hash) WHERE transaction_hash IS NOT NULL DO UPDATE SET experiment_id=COALESCE(observations.experiment_id,excluded.experiment_id),metrics=observations.metrics || excluded.metrics || jsonb_build_object('receiptObservedAtUtc',COALESCE(observations.metrics->'receiptObservedAtUtc',excluded.metrics->'receiptObservedAtUtc'),'submissionToObservedNs',COALESCE(observations.metrics->'submissionToObservedNs',excluded.metrics->'submissionToObservedNs'),'clock',COALESCE(observations.metrics->'clock',excluded.metrics->'clock'))",[this.experimentId||null,hash,json({scope:row.rows[0].method?.startsWith('anchor')?'anchoring-only':'business-workflow',strategy:row.rows[0].method==='anchorBatch'?'batch':row.rows[0].method==='anchorIndividual'?'individual':null,gasUsed:String(receipt.gasUsed),acceptedRecords:events.filter(e=>e.name==='EvidenceConsumed').length,rejectedTransactions:receipt.status===0?1:0,calldataBytes:(tx.data.length-2)/2,eventBytes:receipt.logs.reduce((n,l)=>n+(l.data.length-2)/2+l.topics.length*32,0),submittedAtUtc:row.rows[0].created_at,receiptObservedAtUtc:new Date().toISOString(),submissionToObservedNs:started?String(process.hrtime.bigint()-started):null,clock:started?'same-process-monotonic':'restart-no-monotonic-duration',status})]);this.clocks.delete(hash);for(const event of events.filter(e=>e.name==='EvidenceConsumed')){const evidenceId=String(event.args[0]),admission=(await this.db.query("SELECT metrics FROM observations WHERE metrics->>'kind'='evidence-admission' AND metrics->>'evidenceId'=$1 ORDER BY id LIMIT 1",[evidenceId])).rows[0]?.metrics;if(admission){const duration=admission.processId===process.pid?String(process.hrtime.bigint()-BigInt(admission.admissionNs)):null;await this.db.query("INSERT INTO observations(transaction_hash,metrics) VALUES(NULL,$1) ON CONFLICT DO NOTHING",[json({kind:'record-anchor-latency',scope:'evidence-admission-to-anchor',evidenceId,anchorTransactionHash:hash,admissionUtc:admission.admissionUtc,receiptObservedAtUtc:new Date().toISOString(),endToEndNs:duration,clock:duration?'same-process-monotonic':'restart-no-monotonic-duration'})]);}}}await this.sync();return{hash,status,receipt:receipt.toJSON(),events:JSON.parse(json(events))};
 }
 async reconcile(){const rows=await this.transactions.pending();for(const r of rows.rows){const mined=await this.provider.getTransactionReceipt(r.transaction_hash);if(!mined&&!await this.provider.getTransaction(r.transaction_hash))await this.provider.broadcastTransaction(r.raw_transaction);await this.track(r.transaction_hash);}await this.sync();return{processed:rows.rowCount};}
 async sync(){const c=await this.db.connect();try{await c.query('BEGIN');await c.query("SELECT pg_advisory_xact_lock(hashtext('sppg-event-sync'))");const last=await c.query("SELECT * FROM sync_checkpoints WHERE name='events'");let from=last.rowCount?Number(last.rows[0].block_number)+1:Math.min(...(await Promise.all(this.manifest.deployments.map(async(d:any)=>(await this.provider.getTransactionReceipt(d.transaction_hash))!.blockNumber))));const head=await this.provider.getBlockNumber();if(last.rowCount&&(await this.provider.getBlock(Number(last.rows[0].block_number)))?.hash!==last.rows[0].block_hash)fail('CHECKPOINT_BLOCK_MISMATCH',503);
  for(;from<=head;from+=200){const to=Math.min(head,from+199);const logs=await this.provider.getLogs({address:this.manifest.deployments.map((d:any)=>d.address),fromBlock:from,toBlock:to});for(const log of logs){const d=this.manifest.deployments.find((d:any)=>d.address.toLowerCase()===log.address.toLowerCase());let e;try{e=this.interfaces[d.name].parseLog(log);}catch{continue;}if(!e)continue;if(e.name==='EvidenceConsumed'){await c.query("UPDATE evidence SET status='anchored' WHERE id=$1",[e.args[0]]);await c.query("UPDATE batch_queue SET status='anchored',transaction_hash=$1 WHERE evidence_id=$2",[log.transactionHash,e.args[0]]);}await c.query('INSERT INTO blockchain_events VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING',[this.manifest.chainId,log.transactionHash,log.index,log.blockNumber,log.blockHash,log.address,e.name,json(e.args.toArray())]);if(e.args.length&&typeof e.args[0]==='string')await c.query('INSERT INTO business_projections VALUES($1,$2,$3,$4) ON CONFLICT(kind,id) DO UPDATE SET payload=excluded.payload,block_number=excluded.block_number',[e.name,e.args[0],json(e.args.toArray()),log.blockNumber]);}const b=await this.provider.getBlock(to);await c.query("INSERT INTO sync_checkpoints VALUES('events',$1,$2) ON CONFLICT(name) DO UPDATE SET block_number=excluded.block_number,block_hash=excluded.block_hash",[to,b!.hash]);}await c.query('COMMIT');}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}
}
