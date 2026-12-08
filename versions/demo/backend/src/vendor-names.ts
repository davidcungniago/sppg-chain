import {FastifyInstance} from 'fastify';
import {Pool} from 'pg';
import {ChainService,fail} from './chain';
export function vendorNames(app:FastifyInstance,db:Pool,chain:ChainService,auth:any){
 app.get('/ui/vendor-names',{preHandler:auth},async(req:any)=>{
  if(!['SPPG','VENDOR','AUDITOR','INVESTIGATOR','BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN'].includes(req.user.role))fail('ROLE_FORBIDDEN',403);
  const result=await db.query('SELECT vendor_id,name,updated_at FROM vendor_names WHERE $1::boolean OR vendor_id=lower($2) ORDER BY vendor_id',[req.user.role!=='VENDOR',req.user.scope||'']);
  return {names:result.rows,authority:'off-chain application metadata'};
 });
 app.put('/ui/vendor-names/:id',{preHandler:auth,schema:{params:{type:'object',required:['id'],properties:{id:{type:'string',pattern:'^0x[0-9a-fA-F]{64}$'}}},body:{type:'object',additionalProperties:false,required:['name'],properties:{name:{type:'string',minLength:1,maxLength:80},expectedName:{type:'string',minLength:1,maxLength:80}}}}},async(req:any)=>{
  if(req.user.role!=='SPPG'||!req.user.account)fail('ROLE_FORBIDDEN',403);
  await chain.registry.requireRole(req.user.account,4n,req.user.scope);const id=req.params.id.toLowerCase(),vendor=await chain.registry.entities(id);
  if(Number(vendor.kind)!==2||!vendor.active)fail('VENDOR_NOT_ACTIVE',409);
  const name=req.body.name.trim().normalize('NFC');if(!name||name.length>80||/[\u0000-\u001f\u007f]/.test(name))fail('INVALID_VENDOR_NAME',400);
  const client=await db.connect();try{await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[id]);const row=(await client.query('SELECT name FROM vendor_names WHERE vendor_id=$1',[id])).rows[0];const current=row?.name??null;
   if(current!==(req.body.expectedName??null))fail('VENDOR_NAME_CONFLICT',409);
   if(current!==name){await client.query('INSERT INTO vendor_names(vendor_id,name,updated_by) VALUES($1,$2,$3) ON CONFLICT(vendor_id) DO UPDATE SET name=excluded.name,updated_by=excluded.updated_by,updated_at=now()',[id,name,req.user.id]);await client.query('INSERT INTO vendor_name_history(vendor_id,previous_name,new_name,changed_by) VALUES($1,$2,$3,$4)',[id,current,name,req.user.id]);}
   await client.query('COMMIT');return {vendorId:id,name,authority:'off-chain application metadata'};
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
 });
}
