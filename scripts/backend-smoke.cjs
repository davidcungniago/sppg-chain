const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'),results=[];
(async()=>{for(const version of ['historical','demo']){const base=path.join(root,'versions',version),{passwordHash,passwordValid}=require(path.join(base,'backend/build/security')),{LocalDocumentStorage}=require(path.join(base,'backend/build/storage')),{createApp}=require(path.join(base,'backend/build/app'));
const check=async(name,fn)=>{await fn();results.push({version,name,status:'PASS'});};
await check('password hash is salted and incorrect credentials fail',async()=>{const a=passwordHash('synthetic-test-fixture-12b'),b=passwordHash('synthetic-test-fixture-12b');assert.notEqual(a,b);assert(passwordValid('synthetic-test-fixture-12b',a));assert(!passwordValid('wrong',a));});
await check('invalid password length fails',async()=>{assert.throws(()=>passwordHash('short'));assert(!passwordValid('x'.repeat(129),passwordHash('synthetic-test-fixture-12b')));});
const dir=path.join(root,'.runtime','storage-smoke-'+version+'-'+crypto.randomUUID()),store=new LocalDocumentStorage(dir);fs.mkdirSync(dir,{recursive:true});
await check('file path traversal rejected',()=>assert.rejects(()=>store.get('../outside')));
await check('oversized evidence rejected',()=>assert.rejects(()=>store.put(Buffer.alloc(1048577))));
const bytes=Buffer.from('synthetic publication storage fixture'),id=await store.put(bytes);
await check('digest and duplicate storage deterministic',async()=>{assert.equal(id,crypto.createHash('sha256').update(bytes).digest('hex'));assert.equal(await store.put(bytes),id);});
await check('altered document detected',async()=>{fs.writeFileSync(path.join(dir,id),'altered');await assert.rejects(()=>store.get(id));});
const app=createApp({query:async()=>{throw Object.assign(Error('intentional isolated database outage'),{code:'ECONNREFUSED'});}},dir);
try{const url=await app.listen({host:'127.0.0.1',port:0});await check('actual loopback HTTP live endpoint responds',async()=>assert.equal((await fetch(url+'/health/live')).status,200));await check('readiness fails closed without database',async()=>assert.equal((await fetch(url+'/health/ready')).status,503));await check('protected request requires session',async()=>assert.equal((await fetch(url+'/me')).status,401));}finally{await app.close();}
}
console.log(JSON.stringify({status:'PASS',checks:results.length,results,postgresIntegration:false,reason:'Explicit dependency-failure smoke; fresh Docker integration recorded separately'}));})().catch(e=>{console.error(e.code||e.message);process.exitCode=1;});
