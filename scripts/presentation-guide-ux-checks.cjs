// Sequential, read-only UX checks against actual local services; no business signing.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('../versions/demo/frontend/node_modules/playwright');
const base='http://127.0.0.1:5283',out='.runtime/presentation/guide-ux/'+new Date().toISOString().replace(/[:.]/g,'-');
const users=JSON.parse(fs.readFileSync('.runtime/demo/secrets/demo-presentation-users.json','utf8'));
fs.mkdirSync(out,{recursive:true});
let browser,context;const report={status:'RUNNING',startedAt:new Date().toISOString(),checks:[],screenshots:[],newBusinessTransactions:0};
function save(){fs.writeFileSync(out+'/review.json',JSON.stringify(report,null,2));}
function pass(name,details={}){report.checks.push({name,status:'PASS',...details});save();}
(async()=>{
 for(let i=0;i<90;i++){try{const r=await fetch(base+'/api/health/ready',{signal:AbortSignal.timeout(2000)});if(r.ok&&(await r.json()).ready)break;}catch{}if(i===89)throw Error('Actual backend not ready');await new Promise(r=>setTimeout(r,2000));}
 browser=await chromium.launch({channel:'msedge',headless:true});context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[],writes=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(r.method()==='POST'&&!/\/auth\//.test(r.url()))writes.push(new URL(r.url()).pathname);});
 await page.goto(base);await page.getByLabel('Nama pengguna',{exact:true}).fill('lab.auditor');await page.getByLabel('Kata sandi',{exact:true}).fill(users['lab.auditor'].password);await page.getByRole('button',{name:'Masuk ke ruang kerja',exact:true}).click();await page.getByRole('heading',{name:'Pemeriksaan audit',exact:true}).waitFor();
 for(const width of [1440,1280,768,390]){
  await page.setViewportSize({width,height:1000});await page.goto(base+'/#audit');await page.getByLabel('Jenis aktivitas').waitFor();
  await page.getByLabel('Jenis aktivitas').selectOption('');
  if(await page.getByRole('button',{name:'Tutup panduan',exact:true}).count())await page.getByRole('button',{name:'Tutup panduan',exact:true}).click();
  const before=await page.locator('.guide-launch').boundingBox();
  await page.getByRole('button',{name:'Buka panduan aplikasi',exact:true}).click();await page.getByRole('region',{name:'Petunjuk halaman'}).waitFor();
  const after=await page.locator('.guide-launch').boundingBox();for(const key of ['x','y','width','height'])assert(Math.abs(before[key]-after[key])<1,'Launcher moved: '+key);
  assert.equal(await page.locator('#page-guide-slot .guide-popover').count(),1);
  assert.equal(await page.locator('.guide-steps li').count(),3);
  await page.getByRole('button',{name:'Tutup panduan',exact:true}).click();
  const closed=await page.locator('.guide-launch').boundingBox();assert(Math.abs(before.x-closed.x)<1&&Math.abs(before.y-closed.y)<1);
  pass('Launcher remains fixed when help opens/closes',{width});
  await page.getByLabel('Jenis aktivitas').selectOption('IndividualAnchored');
  await page.getByRole('region',{name:'Petunjuk halaman'}).waitFor();
  assert.equal(await page.locator('#audit-guide-slot .guide-popover').count(),1);
  assert.equal(await page.locator('.guide-popover strong').innerText(),'Bukti dicatat satu per satu');
  await page.waitForFunction(()=>{const p=document.querySelector('.guide-popover'),m=document.querySelector('#content');if(!p||!m)return false;const a=p.getBoundingClientRect(),b=getComputedStyle(m).overflowY==='auto'?m.getBoundingClientRect():{top:0,bottom:innerHeight,height:innerHeight};return a.height>b.height-36||a.top>=b.top-1&&a.bottom<=b.bottom+1;},{},{timeout:3000});
  assert.match(await page.locator('.guide-popover p').innerText(),/tidak membuktikan/);
  const noOverlap=await page.locator('.guide-popover').evaluate(panel=>{const a=panel.getBoundingClientRect();return [...document.querySelectorAll('#content input,#content select,#content textarea,#content button')].filter(e=>!panel.contains(e)).every(e=>{const b=e.getBoundingClientRect();return !b.width||!b.height||a.right<=b.left+.5||a.left>=b.right-.5||a.bottom<=b.top+.5||a.top>=b.bottom-.5;});});assert(noOverlap,'Guide must not cover input or action controls');
  assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
  const dock=await page.locator('.guide-launch').evaluate(button=>{const b=button.getBoundingClientRect(),m=document.querySelector('#content').getBoundingClientRect();return innerWidth>1100?b.left>=m.right:b.top>=m.bottom;});assert(dock,'Launcher needs a dedicated non-overlapping area');
  assert(await page.getByLabel('Persetujuan institusi').isDisabled());
  const image=out+'/audit-individual-'+width+'.png';await page.screenshot({path:image,fullPage:true});report.screenshots.push(image);
  pass('Selected technical event has plain-language explanation in flow, without overlay',{width});
  await page.getByLabel('Jenis aktivitas').selectOption('BatchAnchored');await page.getByText('Sekelompok bukti dicatat bersama',{exact:true}).first().waitFor();
  assert.equal(await page.locator('#page-guide-content').count(),1);assert.match(await page.locator('.guide-popover p').innerText(),/masing-masing lolos validasi/);
  await page.getByRole('button',{name:'Tutup panduan',exact:true}).click();await page.getByRole('button',{name:'Jelaskan aktivitas BatchAnchored',exact:true}).first().click();await page.getByRole('region',{name:'Petunjuk halaman'}).waitFor();
  await page.getByRole('region',{name:'Petunjuk halaman'}).press('Escape');await page.getByRole('region',{name:'Petunjuk halaman'}).waitFor({state:'detached'});assert.equal(await page.getByRole('region',{name:'Petunjuk halaman'}).count(),0);
  pass('Row explanation, topic change, dismissal and Escape work',{width});
 }
 await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>localStorage.setItem('sppg-guide-motion','enabled'));await page.reload();
 await page.getByLabel('Jenis aktivitas').waitFor();await page.getByLabel('Jenis aktivitas').selectOption('IndividualAnchored');await page.getByRole('region',{name:'Petunjuk halaman'}).waitFor();
 assert.equal(await page.locator('.explaining-character').evaluate(e=>getComputedStyle(e).animationName),'guide-explain');
 await page.getByRole('button',{name:'Hentikan gerak',exact:true}).click();assert.equal(await page.locator('.explaining-character').evaluate(e=>getComputedStyle(e).animationName),'none');
 await page.getByRole('button',{name:'Aktifkan gerak',exact:true}).click();await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('.explaining-character').evaluate(e=>getComputedStyle(e).animationName),'none');
 pass('Speaking gesture supports pause and reduced-motion');
 await page.getByLabel('Jenis aktivitas').selectOption('');await page.getByLabel('Cari aktivitas atau transaksi',{exact:true}).fill('Bukti dicatat satu per satu');
 await page.getByRole('button',{name:'Jelaskan aktivitas IndividualAnchored',exact:true}).first().waitFor();const technicalNames=await page.locator('.audit-event-code').allTextContents();assert(technicalNames.includes('IndividualAnchored'));assert(!technicalNames.includes('BatchAnchored'));
 pass('Search accepts Indonesian activity descriptions');
 await page.goto(base+'/#receipt');await page.getByRole('heading',{name:'Akses tidak diizinkan'}).waitFor();assert.equal(await page.locator('#audit-guide-slot .guide-popover').count(),0);
 pass('Role restrictions remain enforced and stale audit guide closes');
 await page.getByRole('button',{name:'Keluar',exact:true}).click();await page.getByLabel('Nama pengguna',{exact:true}).waitFor();
 assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);pass('No uncaught browser errors or business POST requests');
 report.status='PASS';report.finishedAt=new Date().toISOString();save();console.log(JSON.stringify({status:report.status,checks:report.checks.length,screenshots:report.screenshots.length,newBusinessTransactions:0,evidence:out}));
})().catch(e=>{report.status='FAIL';report.error=e.message;save();console.error(e.message);process.exitCode=1;}).finally(async()=>{await context?.close();await browser?.close();});
