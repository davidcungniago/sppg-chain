// Local synthetic accounts only. Never prints private keys or session tokens.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {Wallet}=require('ethers');
const root=path.resolve(__dirname,'..'),runtime=path.join(root,'.runtime/demo');
const roles=['sppg','bgn','pemda','inspektorat','kemendikdasmen','school','investigator'];
async function main(){
 const args=process.argv.slice(2),role=args.find(x=>x.startsWith('--role='))?.slice(7),copy=args.includes('--copy-key');
 if(args.includes('--help')){console.log('node scripts/metamask-account.cjs --role=bgn\nOptional: --copy-key --local-demo (Windows clipboard; never prints the key)\nRoles: '+roles.join(', '));return;}
 if(args.some(x=>!x.startsWith('--role=')&&!['--copy-key','--local-demo'].includes(x))||!roles.includes(role))throw Error('Pilih --role= yang didukung; gunakan --help.');
 if(copy&&(!args.includes('--local-demo')||process.platform!=='win32'))throw Error('Penyalinan kunci memerlukan Windows dan --local-demo.');
 const config=JSON.parse(fs.readFileSync(path.join(runtime,'config.json'),'utf8'));
 if(config.variant!=='demo'||config.chainId!==20261201||config.schema!=='app')throw Error('Runtime bukan demonstrasi lokal yang disetujui.');
 const credentials=JSON.parse(fs.readFileSync(path.join(runtime,'secrets/demo-presentation-users.json'),'utf8'))['lab.'+role];
 if(!credentials||credentials.role!==role.toUpperCase())throw Error('Identitas akun demo tidak cocok.');
 const base='http://127.0.0.1:5283/api';let token;
 async function api(url,body){const res=await fetch(base+url,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error('Aplikasi belum siap atau akun tidak berwenang (HTTP '+res.status+').');return res.json();}
 try{
  token=(await api('/auth/login',{username:'lab.'+role,password:credentials.password})).accessToken;
  const me=await api('/me'),context=await api('/wallet/context');
  if(me.role!==credentials.role||!me.account||context.chainId!==20261201||context.account.toLowerCase()!==me.account.toLowerCase())throw Error('Binding akun atau jaringan tidak cocok.');
  const keys=JSON.parse(fs.readFileSync(path.join(runtime,'secrets/accounts.json'),'utf8'));
  const account=keys.find(x=>String(x.address).toLowerCase()===me.account.toLowerCase());
  if(!account||new Wallet(account.privateKey).address.toLowerCase()!==me.account.toLowerCase())throw Error('Kunci aplikasi sintetis yang cocok tidak ditemukan.');
  console.log('Akun aplikasi: lab.'+role+'\nNama yang disarankan di MetaMask: SPPG Demo - '+credentials.role+'\nAlamat publik: '+me.account+'\nChain ID: 20261201');
  if(copy){
   const result=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','Set-Clipboard -Value ([Console]::In.ReadToEnd())'],{input:account.privateKey,encoding:'utf8',windowsHide:true,stdio:['pipe','ignore','pipe']});
   if(result.status!==0)throw Error('Clipboard belum dapat diakses; kunci tidak dicetak.');
   console.log('Kunci akun aplikasi demo disalin ke clipboard. Tempel hanya ke Import private key di MetaMask. Setelah impor, bersihkan clipboard dan riwayat clipboard Windows.');
  }else console.log('Tidak ada kunci yang ditampilkan/disalin. Untuk impor lokal: tambahkan --copy-key --local-demo.');
 }finally{if(token)try{await api('/auth/logout',{});}catch{console.error('Sesi pemeriksaan belum dapat dicabut; periksa layanan aplikasi.');}}
}
main().catch(()=>{console.error('Persiapan akun gagal. Periksa --role, layanan Compose, runtime demo, dan akun aplikasi. Tidak ada kunci yang dicetak.');process.exitCode=1;});
