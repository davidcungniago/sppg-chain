import {FastifyInstance} from 'fastify';
import {Pool} from 'pg';
import {ChainService,fail,json} from './chain';
import {JsonRpcProvider} from 'ethers';
import {readFileSync} from 'node:fs';
export function demoProposals(app:FastifyInstance,db:Pool,chain:ChainService,auth:any){
 const contract=chain.contracts.ProjectProposal;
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
  const head=await chain.provider.getBlockNumber(),start=Number(chain.manifest.startBlock||0),logs:any[]=[];
  for(let from=start;from<=head;from+=1000)logs.push(...await contract.queryFilter(contract.filters.ProposalCreated(),from,Math.min(head,from+999)));
  const rows=[];
  for(const log of logs){const id=log.args[0],p=await contract.proposals(id);
   if(req.user.role==='SPPG'&&p.scope!==req.user.scope)continue;
   const data={id,sppg:p.sppg,digest:p.digest,scope:p.scope,budget:String(p.budget),revision:String(p.revision),expiry:Number(p.expiry),status:Number(p.status),requestId:p.requestId,payload:await contract.payload(id),transactionHash:log.transactionHash};
   await db.query('INSERT INTO project_proposals(id,scope,onchain_projection,updated_at) VALUES($1,$2,$3,now()) ON CONFLICT(id) DO UPDATE SET onchain_projection=EXCLUDED.onchain_projection,updated_at=now()',[id,p.scope,json(data)]);rows.push(data);
  }return{version:'demo-12a1',authoritative:'blockchain',proposals:rows,nextRevision:String(await contract.nextRevision(req.user.scope||'0x'+'00'.repeat(32)))};
 });
 app.post('/proposals/prepare',{preHandler:auth,schema:{body:{type:'object',additionalProperties:false,required:['method','args','sender'],properties:{method:{type:'string',enum:['createProposal','executeProposal','cancelProposal']},args:{type:'array',maxItems:8},sender:{type:'string',pattern:'^0x[0-9a-fA-F]{40}$'}}}}},async(req:any)=>{
  if(!contract)fail('DEMO_CONTRACT_UNAVAILABLE',503);
  return chain.prepare(req.user,'ProjectProposal',req.body.method,req.body.args,req.body.sender);
 });
}
