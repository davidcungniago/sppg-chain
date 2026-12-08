import {FastifyInstance} from 'fastify';
import {Pool} from 'pg';
import {id as actionId} from 'ethers';
import {ChainService,fail} from './chain';
export function resourceNames(app:FastifyInstance,db:Pool,chain:ChainService,auth:any){
 app.get('/ui/resource-names',{preHandler:auth},async(req:any)=>{
  const approver=['BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN'].includes(req.user.role);
  if(!approver&&!['SPPG','SCHOOL','VENDOR','AUDITOR','INVESTIGATOR','RESEARCH'].includes(req.user.role))fail('ROLE_FORBIDDEN',403);
  const rows=(await db.query("SELECT kind,resource_id,name,updated_by FROM resource_names WHERE NOT $1::boolean OR kind IN ('sppg','school','budget-request') ORDER BY kind,resource_id",[approver])).rows;
  const names=[];for(const r of rows){if(['AUDITOR','INVESTIGATOR','RESEARCH'].includes(req.user.role)){names.push(r);continue;}
   if(r.kind==='budget-request'){if(approver||r.updated_by===req.user.id)names.push(r);continue;}
   if(r.kind==='sppg'){names.push(r);continue;}
   if(r.kind==='school'){if(approver||req.user.role==='SPPG'||req.user.role==='SCHOOL'&&req.user.scope?.toLowerCase()===r.resource_id)names.push(r);continue;}
   const d=r.kind==='distribution'?await chain.core.distributions(r.resource_id):null;
   const p=await chain.core.procurements(d?d.procurementId:r.resource_id);
   if(req.user.role==='SPPG'&&p.sppg===req.user.scope||req.user.role==='VENDOR'&&p.vendor===req.user.scope||req.user.role==='SCHOOL'&&d?.schoolId===req.user.scope)names.push(r);
  }return {names:names.map(({kind,resource_id,name})=>({kind,resource_id,name})),authority:'off-chain display labels'};
 });
 app.put('/ui/resource-names/:kind/:id',{preHandler:auth,schema:{params:{type:'object',required:['kind','id'],properties:{kind:{type:'string',enum:['procurement','distribution','school','sppg','budget-request']},id:{type:'string',pattern:'^0x[0-9a-fA-F]{64}$'}}},body:{type:'object',additionalProperties:false,required:['name'],properties:{name:{type:'string',minLength:1,maxLength:80},expectedName:{type:'string',minLength:1,maxLength:80}}}}},async(req:any)=>{
  if(req.user.role!=='SPPG'||!req.user.account)fail('ROLE_FORBIDDEN',403);
  await chain.registry.requireRole(req.user.account,4n,req.user.scope);
  const kind=req.params.kind,id=req.params.id.toLowerCase();
  const outsideSppgScope=kind==='sppg'&&id!==req.user.scope?.toLowerCase();
  if(kind==='budget-request'){
   const approval=await chain.workflow.requests(id);
   if(approval.action!==actionId('BUDGET')||approval.subject!==req.user.scope
      ||approval.target.toLowerCase()!==(await chain.core.getAddress()).toLowerCase()
      ||approval.proposer.toLowerCase()!==req.user.account.toLowerCase())fail('RESOURCE_SCOPE',403);
  }
  else if(kind==='school'||kind==='sppg'){
   const entity=await chain.registry.entities(id);
   if(Number(entity.kind)!==(kind==='sppg'?1:3)||!entity.active)fail('RESOURCE_NOT_FOUND',404);
   if(outsideSppgScope){
    // Outside the assigned scope, only the original registration proposer can manage the display name.
    const registrationId=await chain.registry.registrationRequests(id);
    const registration=await chain.workflow.requests(registrationId);
    if(registration.proposer.toLowerCase()!==req.user.account.toLowerCase())fail('RESOURCE_SCOPE',403);
   }
  }
  else{const d=kind==='distribution'?await chain.core.distributions(id):null;const p=await chain.core.procurements(d?d.procurementId:id);if(p.sppg!==req.user.scope||p.quantity===0n||d&&d.quantity===0n)fail('RESOURCE_SCOPE',403);}
  const name=req.body.name.trim().normalize('NFC');if(!name||name.length>80||/[\u0000-\u001f\u007f]/.test(name))fail('INVALID_RESOURCE_NAME',400);
  const c=await db.connect();try{await c.query('BEGIN');await c.query('SELECT pg_advisory_xact_lock(hashtext($1))',[kind+id]);const row=(await c.query('SELECT name FROM resource_names WHERE kind=$1 AND resource_id=$2',[kind,id])).rows[0],old=row?.name??null;if(old!==(req.body.expectedName??null))fail('RESOURCE_NAME_CONFLICT',409);if(old!==name){await c.query('INSERT INTO resource_names(kind,resource_id,name,updated_by) VALUES($1,$2,$3,$4) ON CONFLICT(kind,resource_id) DO UPDATE SET name=excluded.name,updated_by=excluded.updated_by,updated_at=now()',[kind,id,name,req.user.id]);await c.query('INSERT INTO resource_name_history(kind,resource_id,previous_name,new_name,changed_by) VALUES($1,$2,$3,$4,$5)',[kind,id,old,name,req.user.id]);}await c.query('COMMIT');return {kind,id,name};}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
 });
}
