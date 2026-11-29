const fs=require('node:fs'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto'),{spawnSync}=require('node:child_process');
const {Pool}=require('pg'),{createApp}=require('../../backend/build/app'),{passwordHash}=require('../../backend/build/security');
const env=Object.fromEntries(fs.readFileSync('.secrets/phase5-db.env','utf8').trim().split(/\r?\n/).map(s=>s.split('=')));
const pool=new Pool({host:'127.0.0.1',port:15435,user:env.POSTGRES_USER,password:env.POSTGRES_PASSWORD,database:env.POSTGRES_DB,max:2});
const results=[];
async function check(name,fn){await fn();results.push({name,passed:true});}
(async()=>{let app;try{
 await pool.query('SELECT 1');const migration=await pool.query("SELECT to_regclass('public.schema_migrations') AS name");if(!migration.rows[0].name){const c=await pool.connect();try{await c.query('BEGIN');await c.query(fs.readFileSync('backend/migrations/001_initial.sql','utf8'));await c.query('COMMIT');}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}
 const password=require('node:crypto').randomBytes(24).toString('hex'),id=randomUUID();await pool.query('INSERT INTO users(id,username,password_hash,role) VALUES($1,$2,$3,$4)',[id,id,passwordHash(password),'AUDITOR']);app=createApp(pool,'backend/data/documents');
 await check('migration applied and canonical institutions persisted',async()=>assert.equal((await pool.query('SELECT count(*) FROM institutions')).rows[0].count,'4'));
 await check('invalid credentials rejected',async()=>assert.equal((await app.inject({method:'POST',url:'/auth/login',payload:{username:id,password:'incorrect'}})).statusCode,401));
 await check('anonymous audit denied',async()=>assert.equal((await app.inject('/audit/events')).statusCode,401));
 const login=await app.inject({method:'POST',url:'/auth/login',payload:{username:id,password}});assert.equal(login.statusCode,200);const token=login.json().accessToken,headers={authorization:'Bearer '+token};
 await check('authenticated auditor reads event projection',async()=>assert.equal((await app.inject({url:'/audit/events',headers})).statusCode,200));
 await check('auditor cannot upload evidence',async()=>assert.equal((await app.inject({method:'POST',url:'/documents',headers,payload:{distributionId:'0x'+'11'.repeat(32),content:'synthetic'}})).statusCode,403));
 await check('malformed login rejected',async()=>assert.equal((await app.inject({method:'POST',url:'/auth/login',payload:{username:id,password,extra:true}})).statusCode,400));
 await check('public endpoint exposes no evidence or balances',async()=>{const r=await app.inject('/public/summary');assert.equal(r.statusCode,200);assert.equal(r.json().businessStatistics,null);});
 await check('restart preserves session and database',async()=>{await app.close();app=createApp(pool,'backend/data/documents');assert.equal((await app.inject({url:'/me',headers})).statusCode,200);});
 await check('logout revokes session',async()=>{await app.inject({method:'POST',url:'/auth/logout',headers});assert.equal((await app.inject({url:'/me',headers})).statusCode,401);});
 await check('database outage returns explicit dependency failure',async()=>{const bad=new Pool({host:'127.0.0.1',port:1,user:'none',database:'none',connectionTimeoutMillis:300});const broken=createApp(bad,'backend/data/documents');assert.equal((await broken.inject('/health/ready')).statusCode,503);await broken.close();await bad.end();});
 await check('actual TCP server starts and answers live health',async()=>{const address=await app.listen({host:'127.0.0.1',port:0});assert.equal((await fetch(address+'/health/live')).status,200);});
 await pool.query('DELETE FROM sessions WHERE user_id=$1',[id]);await pool.query('DELETE FROM users WHERE id=$1',[id]);
 }catch(e){results.push({passed:false,error:e.message});process.exitCode=1;}finally{if(app)await app.close();await pool.end();fs.writeFileSync('../phase-9-report/stage-9b/preflight/evidence/backend-regression-results.json',JSON.stringify(results,null,2));console.log(JSON.stringify({passed:results.filter(x=>x.passed).length,failed:results.filter(x=>!x.passed).length}));}})();
