/* Bounded read-only reliability probe. No wallet, no business mutation. */
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process'),L=require('./lab.cjs');
const out=path.join(L.report,'evidence/history-probes.jsonl'),stop=path.join(L.report,'history-probe.stop'),archive=JSON.parse(fs.readFileSync('../phase-8-report/evidence/final-network-health.json'));
const archivedBlock='0x4c6e';let cycle=0;
async function tick(){if(fs.existsSync(stop)){L.destroy();return;}const t=process.hrtime.bigint(),item={timestamp:new Date().toISOString(),cycle:cycle++,purpose:'read-only reliability diagnostic,not capacity benchmark',rpc:[]};
 try{for(let i=0;i<4;i++){const start=process.hrtime.bigint(),head=await L.rpc(i,'eth_blockNumber'),block=await L.rpc(i,'eth_getBlockByNumber',[archive.commonBlock,false]);if(block?.hash!==archive.hashes[0])throw Object.assign(Error('Archived prefix changed'),{code:'ARCHIVED_PREFIX_CHANGED'});item.rpc.push({endpointIndex:i,head,archivedPrefixHash:block.hash,responseMs:Number(process.hrtime.bigint()-start)/1e6});}
 if(cycle%3===0){const start=process.hrtime.bigint(),logs=await L.rpc(0,'eth_getLogs',[{fromBlock:archivedBlock,toBlock:'0x'+(Number(archivedBlock)+10).toString(16)}]);item.historicalLogRead={fromBlock:archivedBlock,span:11,eventCount:logs.length,responseMs:Number(process.hrtime.bigint()-start)/1e6};}
 const r=await fetch('http://127.0.0.1:3105/health/ready',{signal:AbortSignal.timeout(15000)});item.backend={status:r.status,body:await r.json()};
 if(cycle%3===0){const x=spawnSync('docker',['inspect','--format','{{json .State}}','sppg-chain-validator-bgn-1','sppg-chain-validator-pemda-1','sppg-chain-validator-inspektorat-1','sppg-chain-validator-kemendikdasmen-1'],{encoding:'utf8',windowsHide:true,timeout:5000});item.validatorStates=(x.stdout||'').trim().split(/\r?\n/).map(x=>JSON.parse(x));}
 }catch(e){item.failure={code:e.code||'READ_PROBE_FAILURE',name:e.name};}
 item.durationMs=Number(process.hrtime.bigint()-t)/1e6;fs.appendFileSync(out,JSON.stringify(item)+'\n');setTimeout(tick,20000);
}tick();
