// Read-only browser review. Credentials remain in ignored local runtime files.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('../versions/demo/frontend/node_modules/playwright');
const base='http://127.0.0.1:5283',out='.runtime/presentation/dapur-nusantara/'+new Date().toISOString().replace(/[:.]/g,'-');
const users=JSON.parse(fs.readFileSync('.runtime/demo/secrets/demo-presentation-users.json','utf8'));
fs.mkdirSync(out,{recursive:true});
const report={startedAt:new Date().toISOString(),status:'RUNNING',checks:[],screenshots:[],newBusinessTransactions:0};
function save(){fs.writeFileSync(out+'/browser-review.json',JSON.stringify(report,null,2));}
function pass(name,details){report.checks.push({name,status:'PASS',...details});save();}
let browser,context;
(async()=>{
 let ready=false;
 for(let i=0;i<90;i++){try{const r=await fetch(base+'/api/health/ready',{signal:AbortSignal.timeout(2000)});if(r.ok&&(await r.json()).ready){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,2000));}
 assert(ready,'Actual application readiness');
 browser=await chromium.launch({channel:'msedge',headless:true});
 context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 async function capture(name){const path=out+'/'+name+'.png';await page.screenshot({path,fullPage:true});report.screenshots.push(path);save();}
 await page.goto(base);await page.getByLabel('Nama pengguna',{exact:true}).waitFor();
 for(const width of [1440,1280,768,390]){await page.setViewportSize({width,height:1000});assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));await capture('login-'+width);}
 pass('Login responsive across four widths');
 for(const [role,routes]of [['bgn',['overview','registration','proposals','approvals']],['sppg',['overview','procurement','distribution','evidence','payment']],['pemda',['approvals']],['inspektorat',['approvals']],['kemendikdasmen',['overview']],['vendor',['procurement','distribution']],['investigator',['distribution']],['school',['receipt']],['auditor',['audit','verification','network']],['research',['research']],['public',['public']]]){
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(base);await page.getByLabel('Nama pengguna',{exact:true}).fill('lab.'+role);await page.getByLabel('Kata sandi',{exact:true}).fill(users['lab.'+role].password);
  await page.getByRole('button',{name:'Masuk ke ruang kerja',exact:true}).click();await page.locator('.sidebar').waitFor();
  for(const route of routes){
   await page.evaluate(route=>{location.hash=route;},route);
   await page.locator(`nav a[href="#${route}"][aria-current="page"]`).waitFor();
   await page.waitForFunction(()=>!document.querySelector('#content')?.textContent.includes('Memuat state blockchain'));
   assert.equal(await page.getByRole('heading',{name:'Akses tidak diizinkan',exact:true}).count(),0);
   await page.getByRole('button',{name:'Buka panduan aplikasi',exact:true}).click();
   await page.getByRole('region',{name:'Petunjuk halaman'}).waitFor();
   assert((await page.locator('.guide-popover strong').innerText()).length>6);
   assert.equal(await page.locator('.guide-character-wrap').evaluate(e=>getComputedStyle(e).animationName),'none');
   const surfaces=await page.locator('body, .sidebar, .main>header, #content section, #content input, #content select, #content textarea, #content th, #content td, .guide-popover').evaluateAll(items=>items.filter(e=>e.getBoundingClientRect().width&&e.getBoundingClientRect().height).map(e=>({tag:e.tagName,bg:getComputedStyle(e).backgroundColor})));
   assert(!surfaces.some(e=>e.bg==='rgb(255, 255, 255)'),JSON.stringify(surfaces.filter(e=>e.bg==='rgb(255, 255, 255)')));
   const corners=await page.locator('#content section:not(.role-metrics), #content .table-scroll, #content input, #content textarea, #content select').evaluateAll(items=>items.filter(e=>e.getBoundingClientRect().width&&e.getBoundingClientRect().height).map(e=>({tag:e.tagName,radius:parseFloat(getComputedStyle(e).borderTopLeftRadius)})));
   assert(corners.every(e=>e.radius>=10),JSON.stringify(corners.filter(e=>e.radius<10)));
   if(role==='bgn'&&route==='overview'){
    const toggle=page.getByRole('button',{name:'Hentikan gerak',exact:true});await toggle.click();assert.equal(await page.getByRole('button',{name:'Aktifkan gerak',exact:true}).getAttribute('aria-pressed'),'true');
    assert.equal(await page.evaluate(()=>localStorage.getItem('sppg-guide-motion')),'paused');pass('Optional animation preference persists without storing credentials');
   }
   const actionGaps=await page.locator('#content .table-scroll').evaluateAll(tables=>tables.flatMap(t=>{const n=t.nextElementSibling;if(!n||!n.matches('button,.row-actions,.section-actions'))return[];const a=t.getBoundingClientRect(),b=n.getBoundingClientRect();return a.width&&b.width?[{gap:b.top-a.bottom}]:[];}));
   assert(actionGaps.every(a=>a.gap>=16),role+' '+route+' insufficient table-action gap: '+JSON.stringify(actionGaps));
   await capture(role+'-'+route+'-guide-1440');
   await page.getByRole('button',{name:'Tutup panduan',exact:true}).click();
   for(const width of [1440,1280,768,390]){
    await page.setViewportSize({width,height:1000});
    assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),role+' '+route+' '+width+' overflow');
    const actions=await page.locator('#content .table-scroll').evaluateAll(tables=>tables.flatMap(t=>{const n=t.nextElementSibling;if(!n||!n.matches('button,.row-actions,.section-actions'))return[];const a=t.getBoundingClientRect(),b=n.getBoundingClientRect();return a.width&&b.width?[b.top-a.bottom]:[];}));
    assert(actions.every(gap=>gap>=16),role+' '+route+' '+width+' action spacing');
    const clipped=await page.locator('#content td .row-actions button').evaluateAll(buttons=>buttons.filter(b=>{const r=b.getBoundingClientRect(),td=b.closest('td').getBoundingClientRect();return r.width>0&&(r.left<td.left-1||r.right>td.right+1);} ).length);
    assert.equal(clipped,0,role+' '+route+' '+width+' clipped row action');
    if(width===390)await capture(role+'-'+route+'-390');
   }
   pass('Warm surfaces, rounded controls, contextual guide and responsive layout',{role,route,surfaces:surfaces.length,corners:corners.length,widths:[1440,1280,768,390],tableActionGaps:actionGaps});
   await page.setViewportSize({width:1440,height:1000});
  }
  await page.getByRole('button',{name:'Keluar',exact:true}).click();await page.getByLabel('Nama pengguna',{exact:true}).waitFor();
 }
 await page.evaluate(()=>localStorage.setItem('sppg-guide-motion','enabled'));
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.getByRole('button',{name:'Buka transparansi publik',exact:true}).click();
 await page.locator('.guide-character-wrap').waitFor();
 assert.equal(await page.locator('.guide-character-wrap').evaluate(e=>getComputedStyle(e).animationName),'guide-arrive');
 await page.getByRole('button',{name:'Buka panduan aplikasi',exact:true}).click();
 await page.getByRole('button',{name:'Hentikan gerak',exact:true}).click();
 assert.equal(await page.locator('.guide-character-wrap').evaluate(e=>getComputedStyle(e).animationName),'none');
 pass('Normal-motion entrance animates; explicit pause stops it');
 await page.reload();await page.getByRole('button',{name:'Buka transparansi publik',exact:true}).click();await page.locator('.guide-character-wrap').waitFor();assert.equal(await page.locator('.guide-character-wrap').evaluate(e=>getComputedStyle(e).animationName),'none');
 pass('Motion preference remains paused after page reload');
 assert.deepEqual(errors,[]);pass('No uncaught browser errors');
 report.status='PASS';report.finishedAt=new Date().toISOString();save();
 console.log(JSON.stringify({status:report.status,checks:report.checks.length,screenshots:report.screenshots.length,newBusinessTransactions:0}));
})().catch(e=>{report.status='FAIL';report.error=e.message;save();console.error(e.message);process.exitCode=1;}).finally(async()=>{await context?.close();await browser?.close();});
