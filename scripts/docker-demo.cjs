const fs=require('fs');
const {spawn}=require('child_process');
const root='/runtime';
const read=p=>JSON.parse(fs.readFileSync(root+'/'+p,'utf8'));
const d=read('secrets/database.json'),a=read('secrets/accounts.json');
const url=new URL('postgresql://postgres:5432/'+d.database);url.username=d.user;url.password=d.password;url.searchParams.set('options','-c search_path=app');
const env={...process.env,SPPG_CONTAINER:'true',SPPG_DATABASE_URL:url.toString(),SPPG_API_PORT:'3215',SPPG_RPC_URL:'http://bgn:8545',SPPG_RPC_SIGNING_KEY_FILE:root+'/secrets/rpc-private.pem',SPPG_RELAYER_ADDRESS:a[0].address,SPPG_RELAYER_PRIVATE_KEY:a[0].privateKey,SPPG_MANIFEST:root+'/deployment-manifest.json',SPPG_NODE_IDENTITIES_FILE:root+'/public-identities.json',SPPG_OBSERVER_RPC_URL:'http://gateway:8546',SPPG_DOCUMENT_ROOT:root+'/documents'};
let stopping=false, child, attempts=0;
function start(){if(stopping)return;if(++attempts>24){console.error('BACKEND_STARTUP_RETRY_LIMIT');process.exitCode=1;return;} child=spawn(process.execPath,['backend/build/server.js'],{cwd:'/app/versions/demo',env,stdio:'inherit'});child.on('exit',(code,signal)=>{if(!stopping){console.error(JSON.stringify({event:'BACKEND_RETRY',code,signal}));setTimeout(start,5000);}});}
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>{stopping=true;if(child)child.kill(sig);else process.exit(0)});
start();
