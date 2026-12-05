import {renewableRpcRequest} from './rpc-auth';
import {readFileSync} from 'node:fs';
import {flushReadyBatches} from './batch-worker';
﻿import {Pool} from 'pg';
import {JsonRpcProvider,Wallet} from 'ethers';
import path from 'node:path';
import {createApp} from './app';
import {ChainService} from './chain';
const url=process.env.SPPG_DATABASE_URL;if(!url)throw Error('SPPG_DATABASE_URL required');
const port=Number(process.env.SPPG_API_PORT||3215);if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid port');
const rpc=process.env.SPPG_RPC_URL||'http://127.0.0.1:20545';if(!/^http:\/\/(?:127\.0\.0\.1:[0-9]+|bgn:8545)\/?$/.test(rpc)&&!rpc.startsWith('https://'))throw Error('RPC requires loopback, demo network, or TLS');
if(!process.env.SPPG_RELAYER_ADDRESS)throw Error('Application relayer address required');
const signingKey=process.env.SPPG_RPC_SIGNING_KEY_FILE?readFileSync(process.env.SPPG_RPC_SIGNING_KEY_FILE,'utf8'):undefined;
const request=renewableRpcRequest(rpc,{staticToken:process.env.SPPG_RPC_JWT,signingKey,onRenew:event=>console.log(JSON.stringify(event))});
if(process.env.SPPG_CONTAINER==='true')request.setHeader('Host','localhost');
const provider=new JsonRpcProvider(request);provider.pollingInterval=500;
const db=new Pool({connectionString:url,max:3,connectionTimeoutMillis:3000,statement_timeout:15000});
// Idle connections can fail independently of a request during PostgreSQL restart.
// Keep the process available to return503 and let the pool reconnect;never log credentials/client objects.
db.on('error',(error:any)=>console.error(JSON.stringify({level:'error',event:'DATABASE_POOL_CONNECTION_LOST',code:error.code||'CONNECTION_LOST'})));
const chain=new ChainService(db,provider,process.cwd(),process.env.SPPG_MANIFEST||(()=>{throw Error('SPPG_MANIFEST required; use repository launcher');})(),process.env.SPPG_RELAYER_ADDRESS);
if(process.env.SPPG_RELAYER_PRIVATE_KEY){chain.relayerWallet=new Wallet(process.env.SPPG_RELAYER_PRIVATE_KEY);if(chain.relayerWallet.address.toLowerCase()!==chain.relayer.toLowerCase())throw Error('Relayer wallet mismatch');}
chain.experimentId=process.env.SPPG_EXPERIMENT_ID||undefined;
const app=createApp(db,process.env.SPPG_DOCUMENT_ROOT||'backend/data/documents',chain,{walletRpcCapability:process.env.SPPG_WALLET_RPC_CAPABILITY});
let timer:NodeJS.Timeout;let busy=false;
async function stop(){clearInterval(timer);await app.close();await db.end();provider.destroy();}
process.once('SIGINT',()=>void stop());process.once('SIGTERM',()=>void stop());
(async()=>{let startupStage='database';try{await db.query('SELECT 1');if(chain.experimentId){const e=await db.query('SELECT id FROM experiments WHERE id=$1',[chain.experimentId]);if(!e.rowCount)throw Error('Unknown experiment');}startupStage='chain-verification';await chain.verify();startupStage='application-relayer';const consensus=JSON.parse(readFileSync(process.env.SPPG_NODE_IDENTITIES_FILE!,'utf8')).nodes.filter((n:any)=>n.validator);if(consensus.some((v:any)=>v.address.toLowerCase()===chain.relayer.toLowerCase()))throw Error('Validator identity cannot be application relayer');const relayerAccount=await chain.registry.account(chain.relayer);if(!relayerAccount[3]||Number(relayerAccount[0])!==0||(relayerAccount[2]&64n)===0n)throw Error('Relayer must be active and non-institutional');startupStage='reconciliation';await chain.reconcile();startupStage='listen';await app.listen({host:process.env.SPPG_CONTAINER==='true'?'0.0.0.0':'127.0.0.1',port});timer=setInterval(async()=>{if(busy)return;busy=true;try{await chain.reconcile();if(process.env.SPPG_AUTO_FLUSH==='true')await flushReadyBatches(db,chain);}catch{app.log.error('Reconciliation failed; checkpoint retained');}finally{busy=false;}},10000);}catch(error:any){if(process.send)process.send({event:'startup-failure',code:error.code||'UNCLASSIFIED'});console.error(JSON.stringify({event:'BACKEND_STARTUP_FAILED',stage:startupStage,errorCode:error.code||'UNCLASSIFIED',errorName:error.name,nestedRpcCode:typeof error.info?.error?.code==='number'?error.info.error.code:null}));process.exitCode=1;await stop();}})();
