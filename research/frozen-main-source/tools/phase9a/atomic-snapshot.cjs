const fs=require('fs'),path=require('path'),crypto=require('crypto');
async function atomicSnapshot(target,value,{rename=fs.renameSync,sleep=ms=>new Promise(r=>setTimeout(r,ms)),attempts=6,onRetry=()=>{}}={}){
 const temporary=target+'.'+process.pid+'.'+crypto.randomBytes(4).toString('hex')+'.tmp';fs.mkdirSync(path.dirname(target),{recursive:true});const fd=fs.openSync(temporary,'wx');try{fs.writeFileSync(fd,JSON.stringify(value));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 for(let attempt=1;attempt<=attempts;attempt++){try{rename(temporary,target);return;}catch(e){if(!['EPERM','EBUSY','EACCES'].includes(e.code)||attempt===attempts){e.snapshotTemporary=temporary;throw e;}onRetry({code:e.code,attempt});await sleep(50*2**(attempt-1));}}
}
module.exports={atomicSnapshot};
