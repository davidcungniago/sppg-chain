// Stage9A-only utilities. Importing this module never writes into prior phase archives.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{ethers:E}=require('ethers'),{renewableRpcRequest,laboratoryRpcPermissions}=require('../../backend/build/rpc-auth');
const root=path.resolve(__dirname,'../..'),report=path.resolve(root,'../phase-9-report/stage-9b'),manifest=JSON.parse(fs.readFileSync(path.join(root,'network/deployment-manifest.json'))),privatePem=fs.readFileSync(path.join(root,'.secrets/rpc-private.pem'),'utf8');
const providers=[0,1,2,3].map(i=>new E.JsonRpcProvider(renewableRpcRequest('http://127.0.0.1:'+(18545+i),{signingKey:privatePem,onRenew:e=>{if(fs.existsSync(report))fs.appendFileSync(path.join(report,'evidence/rpc-renewals.jsonl'),JSON.stringify({...e,endpointIndex:i,processId:process.pid,timestamp:new Date().toISOString()})+'\n');}}),manifest.chainId,{staticNetwork:true,cacheTimeout:0,batchMaxCount:40}));
const rpc=(i,m,p=[])=>providers[i].send(m,p);
function jwt(){const now=Math.floor(Date.now()/1000),a=Buffer.from('{"alg":"RS256","typ":"JWT"}').toString('base64url'),b=Buffer.from(JSON.stringify({sub:'phase2-lab',iat:now,exp:now+3600,permissions:laboratoryRpcPermissions})).toString('base64url'),x=a+'.'+b;return x+'.'+crypto.sign('RSA-SHA256',Buffer.from(x),privatePem).toString('base64url');}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f,timeout=180000){const end=Date.now()+timeout;while(Date.now()<end){try{const v=await f();if(v)return v;}catch{}await sleep(1500);}throw Error('Readiness timeout');}
module.exports={root,report,manifest,providers,rpc,jwt,sleep,until,destroy:()=>providers.forEach(p=>p.destroy())};
