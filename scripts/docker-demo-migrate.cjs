const fs=require('fs'),path=require('path'),{Pool}=require('pg');
// Called only by the demonstration Docker entrypoint, using its isolated DB URL.
module.exports=async function migrateDemo(connectionString){const pool=new Pool({connectionString,max:1}),client=await pool.connect();try{
 await client.query('SELECT pg_advisory_lock(12001201)');await client.query('CREATE SCHEMA IF NOT EXISTS app');
 const dir='/app/versions/demo/backend/migrations';for(const name of fs.readdirSync(dir).filter(x=>/^\d{3}_.*\.sql$/.test(x)).sort()){
  const version=Number(name.slice(0,3)),exists=(await client.query("SELECT to_regclass('app.schema_migrations') AS table")).rows[0].table;
  if(exists&&(await client.query('SELECT version FROM schema_migrations WHERE version=$1',[version])).rowCount)continue;
  const sql=fs.readFileSync(path.join(dir,name),'utf8').replace(/^\uFEFF/,'').replace(/^\s*BEGIN;\s*$/gm,'').replace(/^\s*COMMIT;\s*$/gm,'');
  try{await client.query('BEGIN');await client.query(sql);await client.query('INSERT INTO schema_migrations(version) VALUES($1) ON CONFLICT DO NOTHING',[version]);await client.query('COMMIT');console.log(JSON.stringify({event:'DEMO_MIGRATION_APPLIED',version}));}catch(e){await client.query('ROLLBACK');throw e;}
 }
 }finally{await client.query('SELECT pg_advisory_unlock(12001201)').catch(()=>{});client.release();await pool.end();}};
