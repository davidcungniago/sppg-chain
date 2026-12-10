// Run on the demo server. Uses generated credentials privately; never prints tokens or keys.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),runtime=path.join(root,'.runtime/demo');
const base=process.argv[2]||'https://sppg-chain.duckdns.org';
if(new URL(base).protocol!=='https:')throw Error('HTTPS origin required');
const usersFile=fs.readdirSync(path.join(runtime,'secrets')).filter(name=>/^users-new-\d+\.json$/.test(name)).sort().at(-1);
const users=JSON.parse(fs.readFileSync(path.join(runtime,'secrets',usersFile),'utf8'));
const checks=[];let token;
const pass=name=>checks.push({name,status:'PASS'});
const api=(route,body,extra={})=>fetch(base+'/api'+route,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{}),...extra},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
(async()=>{
 assert.equal((await fetch(base)).status,200);pass('HTTPS frontend');
 assert.equal((await api('/health/ready')).status,200);pass('Database and blockchain readiness');
 assert.equal((await api('/me')).status,401);pass('Anonymous protected access rejected');
 assert.equal((await api('/wallet/network',{})).status,401);pass('Anonymous wallet capability acquisition rejected');
 const summary=await api('/public/summary');assert.equal(summary.status,200);pass('Anonymous public aggregate available');
 const login=await api('/auth/login',{username:'lab.sppg',password:users['lab.sppg'].password},{'x-sppg-client':'frontend'});assert.equal(login.status,200);token=(await login.json()).accessToken;
 for(const flag of ['Secure','HttpOnly','SameSite=Strict'])assert(login.headers.get('set-cookie').includes(flag));pass('Random seeded credentials and secure session cookie');
 assert.equal((await api('/me')).status,200);pass('Authenticated identity');
 const networkResponse=await api('/wallet/network',{});assert.equal(networkResponse.status,200);const network=await networkResponse.json();assert.equal(new URL(network.rpcUrls[0]).origin,base);assert.equal(BigInt(network.chainId),20261201n);pass('MetaMask receives public HTTPS RPC and correct chain ID');
 const rpc=async(method,params=[],origin=base)=>{const r=await fetch(network.rpcUrls[0],{method:'POST',headers:{'content-type':'application/json',Origin:origin},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(20000)});return{status:r.status,body:await r.json()};};
 assert.equal((await rpc('eth_chainId')).body.result,network.chainId);pass('RPC chain identity');
 assert((await rpc('eth_blockNumber')).body.result);pass('RPC current block');
 assert.equal((await rpc('eth_chainId',[],'https://example.invalid')).status,403);pass('Foreign origin rejected');
 assert.equal((await rpc('eth_chainId',[],'chrome-extension://'+'a'.repeat(32))).body.result,network.chainId);pass('Extension origin accepted');
 for(const method of ['admin_peers','debug_traceTransaction','personal_unlockAccount','eth_sendTransaction']){assert.equal((await rpc(method)).body.error.message,'RPC_METHOD_FORBIDDEN');pass(method+' rejected');}
 const invalid=await fetch(base+'/api/wallet-rpc/'+'x'.repeat(43),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_chainId',params:[]})});assert.equal(invalid.status,403);pass('Invalid capability rejected');
 const preflight=await fetch(network.rpcUrls[0],{method:'OPTIONS',headers:{Origin:base,'Access-Control-Request-Method':'POST'}});assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),base);pass('RPC CORS preflight');
 assert.equal((await api('/auth/logout',{})).status,200);assert.equal((await api('/me')).status,401);token=undefined;pass('Session revocation');
 const auditorLogin=await api('/auth/login',{username:'lab.auditor',password:users['lab.auditor'].password});assert.equal(auditorLogin.status,200);token=(await auditorLogin.json()).accessToken;
 const validatorsResponse=await api('/network/validators');assert.equal(validatorsResponse.status,200);const validators=await validatorsResponse.json();assert.equal(validators.validators.length,4);assert(validators.validators.every(v=>v.available&&v.membership.length===4));assert.equal(validators.consistent,true);pass('Four validators available with matching canonical block hashes and four-member QBFT set');
 const observerResponse=await api('/network/observer');assert.equal(observerResponse.status,200);const observer=await observerResponse.json();assert.equal(observer.available,true);assert.equal(observer.consistent,true);assert.equal(observer.validatorCount,4);assert.equal(observer.observerIsValidator,false);pass('Observer synchronized and excluded from consensus membership');
 assert.equal((await api('/wallet/network',{})).status,403);pass('Read-only auditor cannot acquire transaction signing gateway');
 assert.equal((await api('/auth/logout',{})).status,200);token=undefined;
 assert.equal((await fetch(base+'/.env')).status,404);pass('Hidden files not served');
 const result={status:'PASS',verifiedAt:new Date().toISOString(),origin:base,checks,newBlockchainTransactions:0,externalMetaMaskExtensionTested:false};
 fs.writeFileSync(path.join(runtime,'hosted-validation.json'),JSON.stringify(result,null,2)+'\n',{mode:0o600});console.log(JSON.stringify(result,null,2));
})().catch(error=>{console.error(String(error.message).replace(/\/wallet-rpc\/[^\s"/]+/g,'/wallet-rpc/[REDACTED]'));process.exitCode=1;}).finally(async()=>{if(token)try{await api('/auth/logout',{});}catch{}});
