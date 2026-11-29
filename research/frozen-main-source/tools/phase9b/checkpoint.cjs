const fs=require('fs'),path=require('path'),crypto=require('crypto');
function saveCheckpoint(file,value){const tmp=file+'.'+process.pid+'.'+crypto.randomBytes(4).toString('hex')+'.tmp';fs.mkdirSync(path.dirname(file),{recursive:true});const fd=fs.openSync(tmp,'wx');try{fs.writeFileSync(fd,JSON.stringify(value,null,2));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}for(let n=0;n<6;n++){try{fs.renameSync(tmp,file);return;}catch(e){if(!['EPERM','EBUSY','EACCES'].includes(e.code)||n===5)throw e;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,50*2**n);}}}
module.exports={saveCheckpoint};
