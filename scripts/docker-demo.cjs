const fs=require('fs');
const {spawn}=require('child_process');
const root='/runtime';
const read=p=>JSON.parse(fs.readFileSync(root+'/'+p,'utf8'));
const capabilityPath=root+'/secrets/wallet-rpc.json';if(!fs.existsSync(capabilityPath))fs.writeFileSync(capabilityPath,JSON.stringify({capability:require('crypto').randomBytes(32).toString('base64url')}),{mode:0o600,flag:'wx'});const walletCapability=read('secrets/wallet-rpc.json').capability;if(!/^[A-Za-z0-9_-]{43}$/.test(walletCapability))throw Error('Invalid wallet gateway capability');
const d=read('secrets/database.json'),a=read('secrets/accounts.json');
const url=new URL('postgresql://postgres:5432/'+d.database);url.username=d.user;url.password=d.password;url.searchParams.set('options','-c search_path=app');
const env={...process.env,SPPG_CONTAINER:'true',SPPG_WALLET_RPC_CAPABILITY:walletCapability,SPPG_DATABASE_URL:url.toString(),SPPG_API_PORT:'3215',SPPG_RPC_URL:'http://bgn:8545',SPPG_RPC_SIGNING_KEY_FILE:root+'/secrets/rpc-private.pem',SPPG_RELAYER_ADDRESS:a[0].address,SPPG_RELAYER_PRIVATE_KEY:a[0].privateKey,SPPG_MANIFEST:root+'/deployment-manifest.json',SPPG_NODE_IDENTITIES_FILE:root+'/public-identities.json',SPPG_OBSERVER_RPC_URL:'http://gateway:8546',SPPG_DOCUMENT_ROOT:root+'/documents'};
let stopping=false, child, attempts=0;
async function start(){if(stopping)return;if(++attempts>24){console.error('BACKEND_STARTUP_RETRY_LIMIT');process.exitCode=1;return;} try{await require('./docker-demo-migrate.cjs')(url.toString());}catch(e){console.error(JSON.stringify({event:'DEMO_MIGRATION_RETRY',code:e.code||'MIGRATION_FAILED'}));if(!stopping)setTimeout(start,5000);return;}if(stopping)return;child=spawn(process.execPath,['backend/build/server.js'],{cwd:'/app/versions/demo',env,stdio:['inherit','inherit','inherit','ipc']});let failure;child.on('message',message=>{if(message?.event==='startup-failure')failure=message.code;});child.on('exit',(code,signal)=>{if(!stopping){if(['CHECKPOINT_BLOCK_MISMATCH','BYTECODE_MISMATCH','CHAIN_MISMATCH'].includes(failure)){console.error(JSON.stringify({event:'BACKEND_RECOVERY_REQUIRED',code:failure}));process.exitCode=1;return;}console.error(JSON.stringify({event:'BACKEND_RETRY',code,signal}));setTimeout(start,5000);}});}
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>{stopping=true;if(child)child.kill(sig);else process.exit(0)});
start();
