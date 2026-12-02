const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {Pool}=require('pg');
const {JsonRpcProvider}=require('ethers');

const root=path.resolve(__dirname,'..');
const runtime=path.join(root,'.runtime/demo');
const mode=process.argv[2];

function run(action,args=[]){
 const result=spawnSync(process.execPath,[path.join(__dirname,'project.cjs'),action,'--variant=demo',...args],{cwd:root,stdio:'inherit'});
 if(result.status!==0)throw Error(`${action} failed; inspect the log before retrying`);
}

function initialize(){
 const config=path.join(runtime,'config.json');
 if(!fs.existsSync(config))run('network:init');
 const identitiesPath=path.join(runtime,'public-identities.json');
 const accountsPath=path.join(runtime,'secrets/accounts.json');
 if(fs.existsSync(identitiesPath)&&fs.existsSync(accountsPath)){
  const nodes=JSON.parse(fs.readFileSync(identitiesPath,'utf8')).nodes;
  const accounts=JSON.parse(fs.readFileSync(accountsPath,'utf8'));
  for(const node of nodes){
   const peers=path.join(runtime,node.name,'static-nodes.json');
   if(fs.existsSync(peers)){
    if(!fs.statSync(peers).isFile())throw Error(`${peers} must be a file; inspect the incomplete runtime before retrying`);
   }else{
    fs.mkdirSync(path.dirname(peers),{recursive:true});
    fs.writeFileSync(peers,JSON.stringify(nodes.filter(n=>n.name!==node.name).map(n=>n.enode),null,2),{mode:0o600});
   }
   const file=path.join(runtime,node.name,'permissions_config.toml');
   if(fs.existsSync(file)){
    if(!fs.statSync(file).isFile())throw Error(`${file} must be a file; inspect the incomplete runtime before retrying`);
    continue;
   }
   fs.mkdirSync(path.dirname(file),{recursive:true});
   fs.writeFileSync(file,'nodes-allowlist='+JSON.stringify(nodes.map(n=>n.enode))+'\naccounts-allowlist='+JSON.stringify(accounts.map(a=>a.address))+'\n',{mode:0o600});
  }
 }
 const required=['config.json','genesis.json','rpc-public.pem','public-identities.json','secrets/accounts.json','secrets/database.json','secrets/pg.env','secrets/rpc-private.pem',...['bgn','pemda','inspektorat','kemendikdasmen','observer'].flatMap(n=>[`secrets/${n}.key`,`${n}/static-nodes.json`,`${n}/permissions_config.toml`])];
 const missing=required.filter(name=>{const file=path.join(runtime,name);return !fs.existsSync(file)||!fs.statSync(file).isFile();});
 if(missing.length)throw Error(`Existing demo runtime is incomplete (${missing.join(', ')}). Preserve and inspect .runtime/demo before retrying.`);
 console.log('Demo identities and configuration are ready.');
}

async function waitFor(label,check,timeoutMs=180000){
 const deadline=Date.now()+timeoutMs;
 while(Date.now()<deadline){
  try{if(await check())return;}catch{}
  await new Promise(resolve=>setTimeout(resolve,2000));
 }
 throw Error(`${label} did not become ready within ${Math.round(timeoutMs/1000)} seconds`);
}

async function prepare(){
 initialize();
 const {renewableRpcRequest}=require('../versions/demo/backend/build/rpc-auth');
 const database=JSON.parse(fs.readFileSync(path.join(runtime,'secrets/database.json'),'utf8'));
 await waitFor('PostgreSQL',async()=>{
  const pool=new Pool({host:'postgres',port:5432,user:database.user,password:database.password,database:database.database,connectionTimeoutMillis:2000,max:1});
  try{await pool.query('SELECT 1');return true;}finally{await pool.end();}
 });
 const signingKey=fs.readFileSync(path.join(runtime,'secrets/rpc-private.pem'),'utf8');
 const hosts=['bgn','pemda','inspektorat','kemendikdasmen'];
 await waitFor('QBFT validators',async()=>{
  await Promise.all(hosts.map(async host=>{
   const provider=new JsonRpcProvider(renewableRpcRequest(`http://${host}:8545`,{signingKey}));
   try{await provider.getBlockNumber();const validators=await provider.send('qbft_getValidatorsByBlockNumber',['latest']);if(validators.length!==4)throw Error('Validator set incomplete');}finally{provider.destroy();}
  }));
  return true;
 });
 run('db:init');
 const manifestPath=path.join(runtime,'deployment-manifest.json');
 if(!fs.existsSync(manifestPath))run('deploy');
 const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 const expected=['InstitutionRegistry','ApprovalWorkflow','EvidenceAnchoring','PaymentAuthorization','ProjectProposal'];
 if(manifest.variant!=='demo'||expected.some(name=>!manifest.deployments?.some(item=>item.name===name)))throw Error('Deployment manifest is partial or mismatched; inspect its transaction journal before retrying.');
 const provider=new JsonRpcProvider(renewableRpcRequest('http://bgn:8545',{signingKey}));
 try{for(const item of manifest.deployments)if(await provider.getCode(item.address)==='0x')throw Error(`Deployed contract ${item.name} is absent from the current chain`);}finally{provider.destroy();}
 run('seed',['--lab-fixtures']);
 console.log('Demo database, contracts, and synthetic accounts are ready.');
}

(async()=>{if(mode==='init')initialize();else if(mode==='prepare')await prepare();else throw Error('Use init or prepare');})().catch(error=>{console.error(error.message);process.exitCode=1;});
