// Explicit local demonstration credential reset. Never runs during normal startup.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {Pool}=require('pg');
const root=path.resolve(__dirname,'..'),runtime=path.join(root,'.runtime','demo');
const roles=['SPPG','BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN','VENDOR','SCHOOL','AUDITOR','INVESTIGATOR','RESEARCH','PUBLIC'];
function demoHash(password){const salt=crypto.randomBytes(16).toString('hex');return salt+':'+crypto.scryptSync(password,salt,64,{N:16384,r:8,p:1}).toString('hex');}
async function main(){
 if(!process.argv.includes('--local-demo'))throw Error('Explicit --local-demo required; short passwords are for isolated synthetic accounts only');
 const config=JSON.parse(fs.readFileSync(path.join(runtime,'config.json'),'utf8'));
 if(config.variant!=='demo'||config.chainId!==20261201||config.schema!=='app')throw Error('Not the approved local demo runtime');
 const db=JSON.parse(fs.readFileSync(path.join(runtime,'secrets/database.json'),'utf8'));
 const pool=new Pool({host:'127.0.0.1',port:config.pgPort,database:db.database,user:db.user,password:db.password,max:1,connectionTimeoutMillis:5000});
 const backup=path.join(runtime,'secrets','credential-backups');
 let client;
 try{
 client=await pool.connect();await client.query('BEGIN');
 const accounts=[];
 for(const role of roles){const username='lab.'+role.toLowerCase();const result=await client.query('SELECT id,username,role,password_hash,active FROM app.users WHERE username=$1 FOR UPDATE',[username]);if(result.rowCount!==1||result.rows[0].role!==role||!result.rows[0].active)throw Error('Expected active synthetic account missing or role mismatch: '+username);accounts.push(result.rows[0]);}
 fs.mkdirSync(backup,{recursive:true,mode:0o700});
 fs.writeFileSync(path.join(backup,Date.now()+'.json'),JSON.stringify({purpose:'local demo rollback; sensitive password hashes',createdAt:new Date().toISOString(),accounts},null,2),{mode:0o600,flag:'wx'});
 for(const account of accounts){await client.query('UPDATE app.users SET password_hash=$1 WHERE id=$2',[demoHash(account.username.slice(4)),account.id]);await client.query('DELETE FROM app.sessions WHERE user_id=$1',[account.id]);}
 await client.query('COMMIT');
 const credentials=Object.fromEntries(accounts.map(a=>[a.username,{role:a.role,password:a.username.slice(4)}]));
 fs.writeFileSync(path.join(runtime,'secrets/demo-presentation-users.json'),JSON.stringify(credentials,null,2),{mode:0o600});
 console.log(JSON.stringify({status:'PASS',accounts:accounts.length,sessionsRevoked:true,scope:'local synthetic demo only',rolesChanged:false,walletsChanged:false}));
 }catch(e){if(client)await client.query('ROLLBACK').catch(()=>{});throw e;}finally{client?.release();await pool.end();}
}
if(require.main===module)main().catch(e=>{console.error(JSON.stringify({event:'DEMO_PASSWORD_SETUP_FAILED',code:e.code||'CONFIGURATION_ERROR',message:e.code?'Database unavailable or operation rejected':e.message}));process.exitCode=1;});
module.exports={demoHash};
