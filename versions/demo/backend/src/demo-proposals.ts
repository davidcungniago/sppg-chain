import {proposalDrafts,verifiedProposalContent} from './proposal-content';
import {FastifyInstance} from 'fastify';
import {Pool} from 'pg';
import {ChainService,fail,json} from './chain';
import {JsonRpcProvider} from 'ethers';
import {readFileSync} from 'node:fs';

const hex32=/^0x[0-9a-fA-F]{64}$/;

export function demoProposals(app:FastifyInstance,db:Pool,chain:ChainService,auth:any){
 const contract=chain.contracts.ProjectProposal;
 proposalDrafts(app,db,chain,auth);
 app.get('/network/observer',{preHandler:auth},async(req:any)=>{
  if(!['AUDITOR','RESEARCH'].includes(req.user.role))fail('ROLE_FORBIDDEN',403);
  const request=chain.provider._getConnection();request.url=process.env.SPPG_OBSERVER_RPC_URL||'http://127.0.0.1:21549';request.timeout=5000;
  const observer=new JsonRpcProvider(request);try{
   const head=Math.min(await observer.getBlockNumber(),await chain.provider.getBlockNumber()),block=await observer.getBlock(head),reference=await chain.provider.getBlock(head),validators=await chain.provider.send('qbft_getValidatorsByBlockNumber',['latest']);
   const identity=JSON.parse(readFileSync(process.env.SPPG_NODE_IDENTITIES_FILE!,'utf8')).nodes.find((n:any)=>n.name==='observer');
   return{available:true,height:head,hash:block?.hash,consistent:!!block&&block.hash===reference?.hash,validatorCount:validators.length,observerIsValidator:validators.some((x:string)=>x.toLowerCase()===identity.address.toLowerCase()),readOnlyBoundary:true};
  }catch{return{available:false,consistent:false};}finally{observer.destroy();}
 });
 app.get('/proposals',{preHandler:auth},async(req:any)=>{
  if(!contract)fail('DEMO_CONTRACT_UNAVAILABLE',503);
  if(!['SPPG','BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN','AUDITOR','INVESTIGATOR'].includes(req.user.role))fail('ROLE_FORBIDDEN',403);
  const head=await chain.provider.getBlockNumber(),start=Number(chain.manifest.startBlock||0);
  if(!Number.isSafeInteger(head)||!Number.isSafeInteger(start)||start<0||head<start)fail('RPC_UNAVAILABLE',503);
  const logs:any[]=[];
  for(let from=start;from<=head;from+=1000)logs.push(...await contract.queryFilter(contract.filters.ProposalCreated(),from,Math.min(head,from+999)));
  const rows:any[]=[],seen=new Set<string>();
  for(const log of logs){
   const id=log.args?.[0];if(typeof id!=='string'||!hex32.test(id)||seen.has(id))fail('PROPOSAL_PROJECTION_INCONSISTENT',503);
   seen.add(id);
   const p=await contract.proposals(id);
   if(!p||p.status===0n||p.sppg!==log.args[1]||p.digest!==log.args[2]||p.scope!==log.args[3]||p.budget!==log.args[4]||p.revision!==log.args[5]||p.expiry!==log.args[6]||p.scope!==p.sppg)fail('PROPOSAL_PROJECTION_INCONSISTENT',503);
   if(req.user.role==='SPPG'&&p.scope!==req.user.scope)continue;
   rows.push({id,sppg:p.sppg,digest:p.digest,scope:p.scope,budget:String(p.budget),revision:String(p.revision),expiry:Number(p.expiry),status:Number(p.status),requestId:p.requestId,payload:await contract.payload(id),transactionHash:log.transactionHash});
  }
  for(const data of rows)data.content=await verifiedProposalContent(db,data);
  const nextRevision=String(await contract.nextRevision(req.user.scope||'0x'+'00'.repeat(32)));
  for(const data of rows)await db.query('INSERT INTO project_proposals(id,scope,onchain_projection,updated_at) VALUES($1,$2,$3,now()) ON CONFLICT(id) DO UPDATE SET onchain_projection=EXCLUDED.onchain_projection,updated_at=now()',[data.id,data.scope,json(data)]);
  return{version:'demo-12a1',authoritative:'blockchain',proposals:rows,nextRevision};
 });
 app.post('/proposals/prepare',{preHandler:auth,schema:{body:{type:'object',additionalProperties:false,required:['method','args','sender'],properties:{method:{type:'string',enum:['createProposal','executeProposal','cancelProposal']},args:{type:'array',minItems:2,maxItems:7},sender:{type:'string',pattern:'^0x[0-9a-fA-F]{40}$'}}}}},async(req:any)=>{
  if(!contract)fail('DEMO_CONTRACT_UNAVAILABLE',503);
  const count=req.body.method==='createProposal'?7:2;
  if(req.body.args.length!==count||!req.body.args.every((value:any,index:number)=>index<(count===7?4:2)?typeof value==='string'&&hex32.test(value):typeof value==='string'&&/^(0|[1-9][0-9]*)$/.test(value)||typeof value==='number'&&Number.isSafeInteger(value)&&value>=0))fail('INVALID_PROPOSAL_ARGUMENTS',400);
  return chain.prepare(req.user,'ProjectProposal',req.body.method,req.body.args,req.body.sender);
 });
}
