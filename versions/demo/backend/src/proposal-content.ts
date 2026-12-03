import {randomBytes} from 'node:crypto';
import {keccak256,toUtf8Bytes} from 'ethers';
import {FastifyInstance} from 'fastify';
import {Pool} from 'pg';
import {ChainService,fail} from './chain';

export type ProposalContent={schemaVersion:1;proposalId:string;sppg:string;title:string;description:string;budget:string};
export function canonicalProposal(c:ProposalContent){return JSON.stringify({schemaVersion:1,proposalId:c.proposalId,sppg:c.sppg,title:c.title,description:c.description,budget:c.budget});}
export function proposalDigest(c:ProposalContent){return keccak256(toUtf8Bytes(canonicalProposal(c)));}
export async function verifiedProposalContent(db:Pool,p:any){
 const row=(await db.query('SELECT content,content_digest FROM proposal_content WHERE proposal_id=$1',[p.id])).rows[0];
 if(!row)return null;
 const c=row.content as ProposalContent;
 if(!c||Object.keys(c).sort().join(',')!=='budget,description,proposalId,schemaVersion,sppg,title'||c.schemaVersion!==1||c.proposalId!==p.id||c.sppg!==p.sppg||c.sppg!==p.scope||c.budget!==String(p.budget)||typeof c.title!=='string'||typeof c.description!=='string'||proposalDigest(c)!==p.digest||row.content_digest!==p.digest)fail('PROPOSAL_CONTENT_INTEGRITY',503);
 return{...c,digest:p.digest,verified:true};
}
export function proposalDrafts(app:FastifyInstance,db:Pool,chain:ChainService,auth:any){
 app.post('/proposals/drafts',{preHandler:auth,schema:{body:{type:'object',additionalProperties:false,required:['clientKey','title','description','budget'],properties:{clientKey:{type:'string',pattern:'^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'},title:{type:'string',minLength:3,maxLength:120},description:{type:'string',minLength:10,maxLength:4000},budget:{type:'string',pattern:'^[1-9][0-9]{0,77}$'}}}}},async(req:any)=>{
  if(req.user.role!=='SPPG'||!req.user.account||!/^0x[0-9a-fA-F]{64}$/.test(req.user.scope||''))fail('ROLE_FORBIDDEN',403);
  await chain.registry.requireRole(req.user.account,4n,req.user.scope);await chain.registry.requireEntity(req.user.scope,1);
  const title=req.body.title.trim().normalize('NFC'),description=req.body.description.trim().normalize('NFC'),budget=req.body.budget;
  if(title.length<3||description.length<10||BigInt(budget)>(1n<<256n)-1n)fail('INVALID_PROPOSAL_CONTENT',400);
  const existing=await db.query('SELECT content,content_digest,scope FROM proposal_content WHERE author_id=$1 AND client_key=$2',[req.user.id,req.body.clientKey]);
  if(existing.rowCount){const old=existing.rows[0],c=old.content as ProposalContent;if(old.scope!==req.user.scope||c.title!==title||c.description!==description||c.budget!==budget)fail('IDEMPOTENCY_CONFLICT');if(proposalDigest(c)!==old.content_digest)fail('PROPOSAL_CONTENT_INTEGRITY',503);return{...c,digest:old.content_digest,verified:true};}
  const content:ProposalContent={schemaVersion:1,proposalId:'0x'+randomBytes(32).toString('hex'),sppg:req.user.scope,title,description,budget};
  const digest=proposalDigest(content);
  // A race never creates a second row for the same author/client key. Retry reads the first row.
  const inserted=await db.query('INSERT INTO proposal_content(proposal_id,author_id,client_key,scope,content,content_digest) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(author_id,client_key) DO NOTHING RETURNING proposal_id',[content.proposalId,req.user.id,req.body.clientKey,req.user.scope,JSON.stringify(content),digest]);
  if(!inserted.rowCount){const row=(await db.query('SELECT content,content_digest,scope FROM proposal_content WHERE author_id=$1 AND client_key=$2',[req.user.id,req.body.clientKey])).rows[0];if(!row||row.scope!==req.user.scope||row.content.title!==title||row.content.description!==description||row.content.budget!==budget)fail('IDEMPOTENCY_CONFLICT');if(proposalDigest(row.content)!==row.content_digest)fail('PROPOSAL_CONTENT_INTEGRITY',503);return{...row.content,digest:row.content_digest,verified:true};}
  return{...content,digest,verified:true};
 });
}
