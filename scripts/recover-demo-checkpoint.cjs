// Explicit, bounded recovery of a changed EMPTY checkpoint block in the demo only.
// Never deletes events, replays transactions, or rewinds a business projection.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {Pool}=require('pg'),E=require('ethers');
const {renewableRpcRequest}=require('../versions/demo/backend/build/rpc-auth');
async function main(){
 const apply=process.argv.includes('--apply');
 if(process.argv.slice(2).some(x=>x!=='--apply'))throw Error('Use no arguments for verification, or --apply for guarded recovery.');
 const root=path.resolve(__dirname,'..'),runtime=path.join(root,'.runtime/demo');
 const read=p=>JSON.parse(fs.readFileSync(path.join(runtime,p),'utf8'));
 const manifest=read('deployment-manifest.json'),config=read('config.json'),d=read('secrets/database.json');
 if(config.variant!=='demo'||manifest.chainId!==20261201)throw Error('DEMO_ONLY');
 const out=path.join(root,'.runtime/startup-recovery',new Date().toISOString().replace(/[:.]/g,'-'));
 fs.mkdirSync(out,{recursive:true});
 const key=fs.readFileSync(path.join(runtime,'secrets/rpc-private.pem'),'utf8');
 const db=new Pool({host:'127.0.0.1',port:26435,user:d.user,password:d.password,database:d.database,options:'-c search_path=app'});
 const ps=Array.from({length:5},(_,i)=>new E.JsonRpcProvider(renewableRpcRequest('http://127.0.0.1:'+(21545+i),{signingKey:key}),manifest.chainId,{staticNetwork:true}));
 const report={timestamp:new Date().toISOString(),status:'VERIFYING',apply,checkedBlocks:0,checkedReceipts:0};
 try{
  const cp=(await db.query("SELECT * FROM sync_checkpoints WHERE name='events'")).rows[0];
  if(!cp)throw Error('NO_CHECKPOINT');report.oldCheckpoint=cp;
  const blocks=await Promise.all(ps.map(p=>p.getBlock(Number(cp.block_number))));
  if(blocks.some(b=>!b||b.hash!==blocks[0].hash))throw Error('NODES_DISAGREE');
  report.canonicalHash=blocks[0].hash;
  if(cp.block_hash===blocks[0].hash){report.status='ALREADY_MATCHES';return;}
  // Only empty tails qualify. All historical business blocks must still match on all nodes.
  const tail=await db.query('SELECT 1 FROM blockchain_events WHERE block_number >= $1 LIMIT 1',[cp.block_number]);
  if(tail.rowCount)throw Error('CHECKPOINT_HAS_BUSINESS_EVENTS');
  const logs=await ps[0].getLogs({address:manifest.deployments.map(x=>x.address),fromBlock:Number(cp.block_number),toBlock:Number(cp.block_number)});
  if(logs.length)throw Error('CANONICAL_CHECKPOINT_HAS_EVENTS');
  const stored=await db.query('SELECT DISTINCT block_number,block_hash FROM blockchain_events ORDER BY block_number');
  for(const row of stored.rows){const bs=await Promise.all(ps.map(p=>p.getBlock(Number(row.block_number))));if(bs.some(b=>!b||b.hash!==row.block_hash))throw Error('HISTORICAL_EVENT_BLOCK_CHANGED');report.checkedBlocks++;}
  const txs=await db.query("SELECT transaction_hash,receipt FROM transactions WHERE status IN ('confirmed','reverted')");
  for(const tx of txs.rows){const rs=await Promise.all(ps.map(p=>p.getTransactionReceipt(tx.transaction_hash)));const saved=typeof tx.receipt==='string'?JSON.parse(tx.receipt):tx.receipt;if(!saved||rs.some(r=>!r||r.blockHash!==saved.blockHash||r.status!==saved.status))throw Error('HISTORICAL_RECEIPT_CHANGED');report.checkedReceipts++;}
  for(const item of manifest.deployments){const codes=await Promise.all(ps.map(p=>p.getCode(item.address)));if(codes.some(code=>E.keccak256(code)!==item.bytecode_keccak256))throw Error('DEPLOYMENT_CODE_CHANGED');}
  report.status='SAFE_EMPTY_CHECKPOINT_RECOVERY';
  if(apply){
   const backup=spawnSync('docker',['compose','exec','-T','postgres','pg_dump','-U',d.user,'-d',d.database,'-Fc'],{cwd:root,maxBuffer:128*1024*1024,windowsHide:true});
   if(backup.status!==0)throw Error('BACKUP_FAILED');
   fs.writeFileSync(path.join(out,'database-before.dump'),backup.stdout,{mode:0o600});
   const result=await db.query("UPDATE sync_checkpoints SET block_hash=$1 WHERE name='events' AND block_number=$2 AND block_hash=$3",[blocks[0].hash,cp.block_number,cp.block_hash]);
   if(result.rowCount!==1)throw Error('CHECKPOINT_CONCURRENT_CHANGE');
   report.status='RECOVERED_EMPTY_CHECKPOINT';
  }
 }catch(e){report.status='FAILED';report.error=e.code||e.message;throw e;}
 finally{fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));await db.end();ps.forEach(p=>p.destroy());}
}
main().catch(()=>{process.exitCode=1;});
