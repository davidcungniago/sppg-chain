// Live read-only readiness: no transaction preparation, signing or broadcasting.
const fs=require('node:fs'),assert=require('node:assert/strict');
const base='http://127.0.0.1:5283/api',out='.runtime/presentation/metamask-setup/'+new Date().toISOString().replace(/[:.]/g,'-');
const users=JSON.parse(fs.readFileSync('.runtime/demo/secrets/demo-presentation-users.json','utf8'));
const report={status:'RUNNING',startedAt:new Date().toISOString(),checks:[],accounts:[],businessTransactions:0,extensionInstallation:'PENDING_OWNER',realExtensionSigning:'NOT_TESTED'};
fs.mkdirSync(out,{recursive:true});
function pass(name){report.checks.push({name,status:'PASS'});fs.writeFileSync(out+'/readiness.json',JSON.stringify(report,null,2));}
async function call(route,token,body){return fetch(base+route,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)});}
(async()=>{
 assert.equal((await (await call('/health/ready')).json()).ready,true);pass('Database and blockchain ready through same-origin proxy');
 for(const role of ['sppg','bgn','pemda','inspektorat','kemendikdasmen','school','investigator','auditor','public']){
  let token;
  try{
   const login=await call('/auth/login',null,{username:'lab.'+role,password:users['lab.'+role].password});assert.equal(login.status,200);token=(await login.json()).accessToken;
   const me=await (await call('/me',token)).json();assert.equal(me.role,role.toUpperCase());
   const response=await call('/wallet/network',token,{});
   if(['auditor','public'].includes(role)){assert.equal(response.status,403);pass(role+' cannot obtain writer wallet configuration');continue;}
   assert.equal(response.status,200);const network=await response.json();assert.equal(network.chainId,'0x'+(20261201).toString(16));
   const url=new URL(network.rpcUrls[0]);assert.equal(url.origin,'http://127.0.0.1:5283');assert.match(url.pathname,/^\/api\/wallet-rpc\/[A-Za-z0-9_-]{43}$/);
   const context=await (await call('/wallet/context',token)).json();assert.equal(context.account.toLowerCase(),me.account.toLowerCase());assert.equal(context.chainId,20261201);
   report.accounts.push({username:'lab.'+role,role:me.role,address:me.account,chainId:context.chainId});pass(role+' has active institution-bound wallet and restricted loopback transport');
   if(role==='sppg'){
    const rpc=async(method,params=[])=>{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(10000)});return {status:r.status,body:await r.json()};};
    assert.equal((await rpc('eth_chainId')).body.result,network.chainId);pass('Wallet RPC reports correct chain ID');
    assert.equal((await rpc('eth_gasPrice')).body.result,'0x0');pass('Laboratory gas price remains zero');
    assert.match((await rpc('eth_blockNumber')).body.result,/^0x[0-9a-f]+$/);pass('Wallet RPC reads actual block height');
    for(const method of ['admin_peers','personal_unlockAccount','eth_sendTransaction']){assert((await rpc(method)).body.error);pass('Restricted gateway rejects '+method);}
    const bad=new URL(url);bad.pathname='/api/wallet-rpc/'+'x'.repeat(43);const denied=await fetch(bad,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_chainId',params:[]})});assert.equal(denied.status,403);pass('Invalid transport capability rejected');
   }
  }finally{if(token)assert.equal((await call('/auth/logout',token,{})).status,200);}
 }
 assert.equal(new Set(report.accounts.map(a=>a.address.toLowerCase())).size,report.accounts.length);pass('Institutional/application signers remain distinct');
 report.status='PASS';report.finishedAt=new Date().toISOString();fs.writeFileSync(out+'/readiness.json',JSON.stringify(report,null,2));console.log(JSON.stringify({status:'PASS',checks:report.checks.length,writerAccounts:report.accounts.length,businessTransactions:0,actualExtension:'PENDING_OWNER',evidence:out}));
})().catch(e=>{report.status='FAIL';report.error=e.message;fs.writeFileSync(out+'/readiness.json',JSON.stringify(report,null,2));console.error('MetaMask readiness failed; inspect sanitized local report.');process.exitCode=1;});
