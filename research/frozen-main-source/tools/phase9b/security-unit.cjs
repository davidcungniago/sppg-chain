const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {passwordHash,passwordValid}=require('../../backend/build/security'),{LocalDocumentStorage}=require('../../backend/build/storage');
(async()=>{const results=[];const check=async(name,fn)=>{await fn();results.push({name,passed:true});};try{
 await check('salted password hashes differ and verify correctly',async()=>{const a=passwordHash('synthetic-password-one'),b=passwordHash('synthetic-password-one');assert.notEqual(a,b);assert(passwordValid('synthetic-password-one',a));assert(!passwordValid('incorrect',a));});
 await check('oversized and undersized passwords rejected',async()=>{assert.throws(()=>passwordHash('short'));assert.throws(()=>passwordHash('x'.repeat(129)));assert(!passwordValid('x'.repeat(129),passwordHash('synthetic-password-two')));});
 const root=path.resolve('backend/data','unit-'+randomUUID()),store=new LocalDocumentStorage(root);
 await check('document traversal IDs rejected',async()=>assert.rejects(()=>store.get('../outside'),e=>e.code==='INVALID_DOCUMENT_ID'));
 await check('empty or oversized file rejected before writes',async()=>{await assert.rejects(()=>store.put(Buffer.alloc(0)),e=>e.code==='FILE_SIZE');await assert.rejects(()=>store.put(Buffer.alloc(1048577)),e=>e.code==='FILE_SIZE');});
 const bytes=Buffer.from('synthetic exact document bytes\r\n'),id=await store.put(bytes);
 await check('content address is deterministic and duplicate write preserves bytes',async()=>{assert.equal(await store.put(bytes),id);assert((await store.get(id)).equals(bytes));});
 await check('content modification produces integrity failure',async()=>{await fs.writeFile(path.join(root,id),'changed');await assert.rejects(()=>store.get(id),e=>e.code==='DOCUMENT_INTEGRITY_FAILURE');});
 await check('missing content produces explicit unavailable result',async()=>assert.rejects(()=>store.get('00'.repeat(32)),e=>e.code==='DOCUMENT_UNAVAILABLE'));
 }catch(e){results.push({passed:false,error:e.message});process.exitCode=1;}finally{await fs.writeFile('../phase-9-report/stage-9b/preflight/evidence/backend-unit-final.json',JSON.stringify(results,null,2));console.log(JSON.stringify({passed:results.filter(x=>x.passed).length,failed:results.filter(x=>!x.passed).length}));}})();
