const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

const {chromium}=require('../versions/demo/frontend/node_modules/playwright');

const out=path.resolve('.runtime/presentation/regression-'+new Date().toISOString().replace(/[:.]/g,'-')),users=JSON.parse(fs.readFileSync('.runtime/demo/secrets/demo-presentation-users.json'));let browser;

fs.mkdirSync(out,{recursive:true});
const results=[];function pass(name){results.push({name,status:'PASS'});fs.writeFileSync(out+'/browser-checks.json',JSON.stringify(results,null,2));}

(async()=>{browser=await chromium.launch({channel:'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage();page.setDefaultTimeout(20000);

try{

await page.goto('http://127.0.0.1:5283/');await page.locator('.character-side').waitFor();await page.waitForTimeout(2600);assert(await page.locator('.character-side').evaluate(el=>el.complete&&el.naturalWidth>0));pass('compiled UI loads front and left-facing artwork');

for(const width of [1440,1280,768,390]){await page.setViewportSize({width,height:900});await page.waitForTimeout(2600);await page.screenshot({path:out+'/login-'+width+'.png',fullPage:true});assert(!await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));if(width<=768){const boxes=await page.evaluate(()=>{const a=document.querySelector('.welcome-scene').getBoundingClientRect(),b=document.querySelector('.welcome-access').getBoundingClientRect();return {sceneWidth:a.width,accessWidth:b.width,availableWidth:document.getElementById('root').getBoundingClientRect().width,stacked:b.top>=a.bottom-1}});assert(boxes.sceneWidth>boxes.availableWidth-5&&boxes.accessWidth>boxes.availableWidth-5&&boxes.stacked);}pass('login responsive '+width);}

await page.setViewportSize({width:1440,height:900});await page.getByRole('button',{name:'Jalan lagi'}).click();await page.waitForTimeout(300);assert.equal(await page.locator('.character-side').evaluate(el=>getComputedStyle(el).opacity),'1');await page.waitForTimeout(2300);assert.equal(await page.locator('.character-front').evaluate(el=>getComputedStyle(el).opacity),'1');pass('left-facing entry turns to front and replay works');

await page.getByLabel('Tampilkan kata sandi').click();assert.equal(await page.locator('#login-password').getAttribute('type'),'text');await page.getByLabel('Sembunyikan kata sandi').click();pass('password visibility control');

await page.setViewportSize({width:1440,height:900});

const loginInterval=6500;let lastLogin=0;
for(const [username,u]of Object.entries(users)){
const remaining=loginInterval-(Date.now()-lastLogin);if(remaining>0)await page.waitForTimeout(remaining);lastLogin=Date.now();

await page.getByLabel('Nama pengguna',{exact:true}).fill(username);await page.getByLabel('Kata sandi',{exact:true}).fill(u.password);const loginResponse=page.waitForResponse(r=>r.url().endsWith('/api/auth/login')&&r.request().method()==='POST');await page.getByRole('button',{name:'Masuk ke ruang kerja',exact:true}).click();assert.equal((await loginResponse).status(),200,'browser login must pass without relaxing rate limit');await page.getByRole('button',{name:'Keluar',exact:true}).waitFor();pass(username+' browser login');

if(u.role==='SPPG'){await page.getByRole('heading',{name:'Perjalanan satu distribusi'}).waitFor();pass('SPPG actual distribution journey');for(const [route,title]of [['registration','Registrasi'],['proposals','Proposal proyek'],['procurement','Pengadaan'],['distribution','Distribusi'],['receipt','Penerimaan & QR'],['evidence','Pengelolaan bukti'],['payment','Pembayaran simulasi'],['verification','Verifikasi independen']]){await page.goto('http://127.0.0.1:5283/#'+route);await page.locator('h1').filter({hasText:title}).waitFor();await page.waitForFunction(()=>!document.querySelector('.empty[aria-live]'));await page.screenshot({path:out+'/sppg-'+route+'.png',fullPage:true});pass('SPPG route '+route);}const w=await page.evaluate(async()=>{const r=await fetch('/api/ui/workspace');if(!r.ok)throw Error('workspace');return r.json()});assert(w.distributions.some(d=>d.anchoringMethod===1&&d.settled));assert(w.distributions.some(d=>d.anchoringMethod===2&&d.settled));pass('both actual anchored and settled workflows visible');await page.goto('http://127.0.0.1:5283/#overview');await page.getByText('Wallet transaksi',{exact:false}).click();await page.getByRole('button',{name:'Hubungkan dan periksa wallet'}).click();await page.getByText('Wallet belum tersedia.',{exact:false}).first().waitFor();pass('missing wallet explains authorization prerequisite');}

if(['BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN'].includes(u.role)){await page.locator('h1').filter({hasText:'Ringkasan'}).waitFor();pass(u.role+' scoped overview landing');await page.goto('http://127.0.0.1:5283/#approvals');await page.locator('h1').filter({hasText:'Pusat persetujuan'}).waitFor();pass(u.role+' approval landing');}

if(u.role==='AUDITOR'){await page.goto('http://127.0.0.1:5283/#network');await page.getByRole('heading',{name:/Node observer BPK/}).waitFor();await page.getByText(/Tidak.*observer baca-saja/).waitFor();await page.screenshot({path:out+'/network.png',fullPage:true});await page.goto('http://127.0.0.1:5283/#receipt');await page.getByRole('heading',{name:'Akses tidak diizinkan'}).waitFor();pass('auditor cannot access school workflow');}

if(u.role==='RESEARCH'){await page.goto('http://127.0.0.1:5283/#research');await page.getByRole('heading',{name:'Hasil penelitian SPPG-Chain'}).waitFor();for(const g of ['A','B-steady','B-overload']){await page.getByLabel('Workload penelitian').selectOption(g);await page.screenshot({path:out+'/research-'+g+'.png',fullPage:true});pass('archived workload filter '+g);}}

if(u.role==='PUBLIC'){await page.locator('h1').filter({hasText:'Transparansi publik'}).waitFor();assert.equal(await page.getByRole('link',{name:'Pengadaan',exact:true}).count(),0);pass('public navigation hides restricted actions');}

await page.getByLabel('Buka panduan aplikasi').click();await page.getByRole('region',{name:'Petunjuk halaman',exact:true}).waitFor();assert((await page.locator('.guide-popover strong').innerText()).length>6);assert((await page.locator('.guide-popover p').innerText()).length>30);await page.getByLabel('Tutup panduan',{exact:true}).click();pass(username+' contextual guide');await page.getByRole('button',{name:'Keluar',exact:true}).click();await page.getByRole('heading',{name:'Selamat datang kembali.'}).waitFor();pass(username+' browser logout');

}

const publicResponse=await context.request.get('http://127.0.0.1:5283/api/me');assert.equal(publicResponse.status(),401);pass('logout protected API inaccessible');

for(const p of ['/scripts/docker-demo.cjs','/images/../../.runtime/demo/secrets/accounts.json','/.env','/assets/missing.js']){const r=await context.request.get('http://127.0.0.1:5283'+p);assert.notEqual(r.status(),200);pass('static boundary '+p);}

console.log(JSON.stringify({status:'PASS',checks:results.length}));

}catch(e){await page.locator('input[name=password]').fill('').catch(()=>{});await page.screenshot({path:out+'/browser-failure-'+Date.now()+'.png',fullPage:true}).catch(()=>{});fs.writeFileSync(out+'/browser-failure-'+Date.now()+'.json',JSON.stringify({name:e.name,message:e.message}));throw e;}finally{await context.close();}

})().catch(e=>{console.error(e.message);process.exitCode=1}).finally(async()=>{await browser?.close();});

