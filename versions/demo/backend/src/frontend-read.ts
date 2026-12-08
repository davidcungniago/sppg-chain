import {nextEvidenceNonce} from './evidence-nonce';
import {FastifyInstance} from 'fastify';
import {Pool} from 'pg';
import {ChainService,fail,json} from './chain';
import {isError} from 'ethers';
import os from 'node:os';
import {loadResearchArchive} from './research-archive';
export function frontendRead(app:FastifyInstance,db:Pool,chain:ChainService,auth:any){
 app.get('/ui/research-archive',{preHandler:auth},async(req:any)=>{if(req.user.role!=='RESEARCH')fail('ROLE_FORBIDDEN',403);try{return await loadResearchArchive();}catch{fail('RESEARCH_ARCHIVE_UNAVAILABLE',503);}});
 app.get('/ui/research-context',{preHandler:auth},async(req:any)=>{if(req.user.role!=='RESEARCH')fail('ROLE_FORBIDDEN',403);const size=Number(process.env.SPPG_BATCH_SIZE||30),wait=Number(process.env.SPPG_BATCH_WAIT_MS||5000);if(!Number.isInteger(size)||size<1||size>30||!Number.isInteger(wait)||wait<0||wait>3600000)fail('INVALID_BATCH_CONFIG',503);const memory=process.memoryUsage(),cpu=process.cpuUsage();return{asOf:new Date().toISOString(),batchSize:size,maximumWaitMs:wait,autoFlush:process.env.SPPG_AUTO_FLUSH==='true',backend:{rssBytes:memory.rss,heapUsedBytes:memory.heapUsed,cpuUserMicroseconds:cpu.user,cpuSystemMicroseconds:cpu.system},host:{totalBytes:os.totalmem(),availableBytes:os.freemem()},measurement:'point-in-time diagnostic;not benchmark;CPU cumulative not utilization'};});
 app.get('/ui/workspace',{preHandler:auth},async(req:any)=>{
  const u=req.user;if(u.role==='PUBLIC')fail('ROLE_FORBIDDEN',403);
  const privileged=['AUDITOR','RESEARCH','INVESTIGATOR'].includes(u.role),approver=['BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN'].includes(u.role);
  const events=(await db.query("SELECT * FROM blockchain_events WHERE event_name IN ('EntityChanged','ProcurementRecorded','DistributionRecorded','Requested') ORDER BY block_number DESC,log_index DESC LIMIT 3000")).rows;
  const entities=[],procurements=[],distributions=[],requests=[];
  // A previous deployment may lack the new getter while keeping the same request ABI.
  const minimumApprovals=await chain.workflow.minimumApprovals().then(Number).catch((error:unknown)=>{
   if(isError(error,'CALL_EXCEPTION')||isError(error,'BAD_DATA'))return undefined;
   throw error;
  });
  for(const id of [...new Set(events.filter(e=>e.event_name==='EntityChanged').map(e=>e.payload[0]))] as string[]){
   const entity=await chain.registry.entities(id);
   if(!entity.active)continue;
   const kind=Number(entity.kind);
   let canEditName=u.role==='SPPG'&&!!u.account;
   if(canEditName&&kind===1&&id.toLowerCase()!==u.scope?.toLowerCase()){
    const requestId=await chain.registry.registrationRequests(id);
    const registration=await chain.workflow.requests(requestId);
    canEditName=registration.proposer.toLowerCase()===u.account.toLowerCase();
   }
   entities.push({id,kind,active:entity.active,canEditName});
  }
  const pids=[...new Set(events.filter(e=>e.event_name==='ProcurementRecorded').map(e=>e.payload[0]))] as string[];
  const pm=new Map<string,any>();for(const id of pids){const p=await chain.core.procurements(id);pm.set(id,p);if(privileged||approver||u.role==='SPPG'&&p.sppg===u.scope||u.role==='VENDOR'&&p.vendor===u.scope)procurements.push({id,...Object.fromEntries(['sppg','vendor','quantity','unitPrice','allocated','version','documentDigest'].map(k=>[k,String(p[k])]))});}
  for(const id of [...new Set(events.filter(e=>e.event_name==='DistributionRecorded').map(e=>e.payload[0]))] as string[]){const d=await chain.core.distributions(id),p=pm.get(d.procurementId);if(privileged||approver||u.role==='SCHOOL'&&d.schoolId===u.scope||u.role==='SPPG'&&p?.sppg===u.scope||u.role==='VENDOR'&&p?.vendor===u.scope){const eid=await chain.core.distributionEvidence(id),a=eid!=='0x'+'00'.repeat(32)?await chain.core.anchoredRecords(eid):null;distributions.push({id,procurementId:d.procurementId,schoolId:d.schoolId,quantity:String(d.quantity),digest:d.evidenceDigest,revision:String(d.revision),state:Number(d.state),evidenceId:eid,anchoringMethod:a?Number(a.method):0,authorized:await chain.contracts.PaymentAuthorization.authorized(id),settled:await chain.contracts.PaymentAuthorization.settled(id)});}}
  for(const id of [...new Set(events.filter(e=>e.event_name==='Requested').map(e=>e.payload[0]))] as string[]){const r=await chain.workflow.requests(id);if(privileged||approver||r.proposer.toLowerCase()===u.account?.toLowerCase())requests.push({id,target:r.target,proposer:r.proposer,action:r.action,subject:r.subject,payload:r.payload,version:String(r.version),expiry:Number(r.expiry),required:Number(r.required),voted:Number(r.voted),state:Number(r.state),approved:await chain.workflow.isApproved(id),...(minimumApprovals===undefined?{}:{minimumApprovals,rejected:Number(await chain.workflow.rejectedVotes(id))})});}
  const evidence=(await db.query("SELECT e.id,e.distribution_id,e.record,e.status,q.status AS queue_status FROM evidence e JOIN documents d ON d.id=e.document_id LEFT JOIN batch_queue q ON q.evidence_id=e.id WHERE $1::boolean OR e.owner_id=$2 ORDER BY e.id LIMIT 500",[privileged,u.id])).rows;
  const budget=u.role==='SPPG'?JSON.parse(json(await chain.core.budgets(u.scope))):null;
  const paymentBinding=u.role==='SPPG'?{
   current:String(await chain.core.payment()),
   target:await chain.contracts.PaymentAuthorization.getAddress(),
  }:undefined;
  return{entities,procurements,distributions,requests,evidence,budget,paymentBinding,scope:u.scope,asOf:new Date().toISOString(),truncated:events.length===3000,authority:'live contract state with indexed ID discovery',institutions:(await db.query('SELECT id,name FROM institutions ORDER BY id')).rows};
 });
 app.get('/ui/evidence-draft/:id',{preHandler:auth},async(req:any)=>{
  const u=req.user;if(u.role!=='SPPG')fail('ROLE_FORBIDDEN',403);const d=await chain.core.distributions(req.params.id),q=await chain.core.procurements(d.procurementId);if(q.sppg!==u.scope||d.state!==2n)fail('EVIDENCE_NOT_ELIGIBLE',409);const account=await chain.registry.account(u.account),at=await chain.core.receiptConfirmedAt(req.params.id),block=await chain.provider.getBlock('latest');if(!block)fail('RPC_UNAVAILABLE',503);
  return{schemaVersion:'2',procurementId:d.procurementId,distributionId:req.params.id,sppgId:q.sppg,schoolId:d.schoolId,confirmedQuantity:String(d.quantity),documentDigest:d.evidenceDigest,schoolReceiptHash:await chain.core.receiptHashes(req.params.id),sppgApprovalId:await chain.registry.registrationRequests(q.sppg),vendorApprovalId:await chain.registry.registrationRequests(q.vendor),schoolApprovalId:await chain.registry.registrationRequests(d.schoolId),procurementApprovalId:await chain.core.procurementApprovalRequests(d.procurementId),distributionRevision:String(d.revision),procurementVersion:String(q.version),policyVersion:String(await chain.workflow.policyVersion()),observedAt:String(at),signedAt:String(block.timestamp),signer:u.account,accountEpoch:String(account[4]),nonce:String(await nextEvidenceNonce(db,u.id,u.account,await chain.core.evidenceNonces(u.account),Number(block.timestamp),String(account[4]))),expiry:String(block.timestamp+1800),evidenceType:'1'};
 });
}
