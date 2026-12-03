// Final read-only visual review; reuses the already confirmed integration fixture.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('../versions/demo/frontend/node_modules/playwright');
const root='.runtime/presentation/proposal-ux',dir=fs.readdirSync(root).filter(x=>/^20/.test(x)&&fs.statSync(path.join(root,x)).isDirectory()).sort().at(-1),fixture=JSON.parse(fs.readFileSync(path.join(root,dir,'integration.json'))),users=JSON.parse(fs.readFileSync('.runtime/demo/secrets/demo-presentation-users.json'));
assert.equal(fixture.status,'PASS');const out=root+'/final-review-'+new Date().toISOString().replace(/[:.]/g,'-');fs.mkdirSync(out,{recursive:true});let browser,context;const result={status:'RUNNING',checks:[],screenshots:[],newBusinessTransactions:0};
function save(){fs.writeFileSync(out+'/review.json',JSON.stringify(result,null,2));}
(async()=>{
 for(let i=0;i<90;i++){try{const r=await fetch('http://127.0.0.1:5283/api/health/ready');if(r.ok&&(await r.json()).ready)break;}catch{}if(i===89)throw Error('Readiness failed');await new Promise(r=>setTimeout(r,2000));}
 browser=await chromium.launch({channel:'msedge',headless:true});context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 for(const role of ['sppg','bgn','inspektorat']){
  await p.goto('http://127.0.0.1:5283');await p.getByLabel('Nama pengguna',{exact:true}).fill('lab.'+role);await p.getByLabel('Kata sandi',{exact:true}).fill(users['lab.'+role].password);await p.getByRole('button',{name:'Masuk ke ruang kerja',exact:true}).click();await p.locator('.sidebar').waitFor();
  await p.locator('nav a[href="#'+(role==='sppg'?'proposals':'approvals')+'"]').click();
  if(role!=='sppg')await p.getByLabel('Tampilkan').selectOption('all');
  const card=p.locator(role==='sppg'?'.proposal-record':'.approval-record').filter({has:p.getByRole('heading',{name:fixture.title,exact:true})});await card.waitFor();
  for(const width of [1440,1280,768,390]){
   await p.setViewportSize({width,height:1000});await p.locator('#content').evaluate(e=>e.scrollTop=0);await p.evaluate(()=>scrollTo(0,0));assert(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
   const wallet=out+'/'+role+'-wallet-'+width+'.png';await p.locator('.wallet-connect').screenshot({path:wallet});result.screenshots.push(wallet);
   const shot=out+'/'+role+'-proposal-'+width+'.png';await card.screenshot({path:shot});result.screenshots.push(shot);
   assert(!(await card.locator('h3').innerText()).startsWith('0x'));assert.equal(await p.locator('.simulation').count(),0);assert.equal(await p.getByText('VERSI DEMONSTRASI FINAL',{exact:false}).count(),0);
   result.checks.push({role,width,status:'PASS',humanReadableTitle:true,legacyBannerRemoved:true});save();
  }
  if(role==='sppg'){
   const response=await context.request.get('http://127.0.0.1:5283/api/transactions/'+fixture.transactions[0].hash);assert.equal(response.status(),200);const tx=await response.json();assert.equal(tx.status,'confirmed');assert.equal(Number(tx.receipt.status),1);
   for(const width of [1440,390]){await p.setViewportSize({width,height:1000});await p.reload();await p.locator('.wallet-connect').waitFor();await p.evaluate(tx=>window.dispatchEvent(new CustomEvent('sppg:confirmed',{detail:{hash:tx.hash,blockNumber:tx.receipt.blockNumber,events:tx.events}})),tx);await p.getByRole('dialog',{name:'Transaksi berhasil dikonfirmasi'}).waitFor();const box=await p.locator('.success-dialog').boundingBox();assert(box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=1000);const shot=out+'/existing-confirmed-receipt-dialog-'+width+'.png';await p.locator('.success-dialog').screenshot({path:shot});result.screenshots.push(shot);result.checks.push({role,width,status:'PASS',check:'Read-only render using existing verified receipt; not a new transaction'});save();await p.getByRole('button',{name:'Selesai',exact:true}).click();}
  }
  await p.setViewportSize({width:1440,height:1000});await p.getByRole('button',{name:'Keluar',exact:true}).click();await p.getByLabel('Nama pengguna',{exact:true}).waitFor();
 }
 assert.deepEqual(errors,[]);result.status='PASS';result.fixtureProposalId=fixture.proposalId;save();console.log(JSON.stringify({status:'PASS',checks:result.checks.length,screenshots:result.screenshots.length,newBusinessTransactions:0,evidence:out}));
})().catch(e=>{result.status='FAIL';result.error=e.message;save();console.error(e.message);process.exitCode=1;}).finally(async()=>{await context?.close();await browser?.close();});
