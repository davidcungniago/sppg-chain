import {FastifyInstance} from 'fastify';
import {Pool} from 'pg';
import {randomUUID} from 'node:crypto';
import {ChainService,fail} from './chain';
import {digest,token} from './security';

export function qrRoutes(app:FastifyInstance,db:Pool,chain:ChainService,auth:any){
 const guarded={preHandler:auth};
 const ttl=Number(process.env.SPPG_QR_TTL_SECONDS??86400);
 if(!Number.isInteger(ttl)||ttl<60||ttl>604800)throw Error('Invalid QR lifetime');
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

 async function validate(user:any,b:any,reconcile=false){
  if(user.role!=='SCHOOL')fail('ROLE_FORBIDDEN',403);
  if(!uuid.test(b?.id??'')||typeof b?.nonce!=='string'||b.nonce.length>200||!/^0x[0-9a-f]{64}$/i.test(b?.distributionId??''))fail('QR_INVALID',400);
  const d=await chain.core.distributions(b.distributionId);
  if((b.schoolId&&b.schoolId!==d.schoolId)||(b.revision&&b.revision!==String(d.revision))||(b.action&&b.action!=='CONFIRM_RECEIPT'))fail('QR_METADATA_ALTERED');
  if(d.schoolId!==user.scope)fail('SCHOOL_SCOPE',403);
  const {rows:[qr]}=await db.query("SELECT *,expires_at<=now() AS expired FROM qr_tokens WHERE id=$1 AND nonce=$2 AND distribution_id=$3 AND school_id=$4 AND revision=$5 AND action='CONFIRM_RECEIPT'",[b.id,digest(b.nonce),b.distributionId,user.scope,String(d.revision)]);
  if(!qr)fail('QR_INVALID');
  if((b.expiresAt&&b.expiresAt!==qr.expires_at.toISOString())||(b.expiresIn!==undefined&&b.expiresIn!==qr.lifetime_seconds))fail('QR_METADATA_ALTERED');
  if(qr.consumed_at){
   if(reconcile&&qr.confirmed_transaction_hash)return qr;
   fail('QR_ALREADY_USED');
  }
  if(qr.revoked_at)fail('QR_CANCELLED');
  if(!qr.pending_transaction_hash){
   if(qr.expired)fail('QR_EXPIRED');
   if(d.state!==1n)fail('DISTRIBUTION_STATE');
  }
  return qr;
 }
 app.post('/qr',guarded,async(req:any)=>{
  const u=req.user,id=req.body.distributionId;
  if(!['SPPG','SCHOOL'].includes(u.role))fail('ROLE_FORBIDDEN',403);
  const d=await chain.core.distributions(id),q=await chain.core.procurements(d.procurementId);
  if(u.role==='SPPG'?q.sppg!==u.scope:d.schoolId!==u.scope)fail('RESOURCE_SCOPE',403);
  if(d.state!==1n)fail('DISTRIBUTION_STATE');
  const nonce=token(),qrId=randomUUID();
  const inserted=await db.query("INSERT INTO qr_tokens(id,user_id,distribution_id,school_id,revision,action,nonce,expires_at,lifetime_seconds) VALUES($1,$2,$3,$4,$5,'CONFIRM_RECEIPT',$6,date_trunc('milliseconds',now())+make_interval(secs=>$7),$7) RETURNING expires_at",[qrId,u.id,id,d.schoolId,String(d.revision),digest(nonce),ttl]);
  return{id:qrId,nonce,distributionId:id,schoolId:d.schoolId,revision:String(d.revision),action:'CONFIRM_RECEIPT',expiresIn:ttl,expiresAt:inserted.rows[0].expires_at.toISOString()};
 });
 // Kept as a validation endpoint for existing token clients. It never consumes the QR.
 app.post('/qr/consume',guarded,async(req:any)=>{
  const qr=await validate(req.user,req.body);
  return {status:qr.pending_transaction_hash?'pending':'available',hash:qr.pending_transaction_hash,expiresAt:qr.expires_at.toISOString()};
 });
 app.post('/qr/confirm',guarded,async(req:any)=>{
  const {token:payload,receipt,signature}=req.body??{};
  const qr=await validate(req.user,payload,true);
  if(qr.confirmed_transaction_hash)return chain.track(qr.confirmed_transaction_hash);
  if(qr.pending_transaction_hash)return chain.track(qr.pending_transaction_hash);
  if(!receipt||receipt.distributionId!==payload.distributionId||String(receipt.revision)!==String(qr.revision)||receipt.schoolId!==req.user.scope||!/^0x[0-9a-f]{130}$/i.test(signature??''))fail('QR_RECEIPT_MISMATCH',400);
  return chain.relay({...req.user,qrTokenId:qr.id},'EvidenceAnchoring','submitReceipt',[receipt,signature],randomUUID());
 });
 app.post('/qr/:id/cancel',guarded,async(req:any)=>{
  if(!['SPPG','SCHOOL'].includes(req.user.role))fail('ROLE_FORBIDDEN',403);
  if(!uuid.test(req.params.id))fail('QR_INVALID',400);
  const r=await db.query('UPDATE qr_tokens SET revoked_at=now() WHERE id=$1 AND user_id=$2 AND consumed_at IS NULL AND revoked_at IS NULL AND pending_transaction_hash IS NULL RETURNING id',[req.params.id,req.user.id]);
  if(!r.rowCount)fail('QR_UNAVAILABLE');
  return {cancelled:true};
 });
}
