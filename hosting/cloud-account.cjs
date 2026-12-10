// Owner's local access helper. Credentials are private and never included in Git or printed.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {Wallet}=require('ethers');
const roles=['sppg','bgn','pemda','inspektorat','kemendikdasmen','school','investigator','vendor','auditor','research','public'];
const writers=roles.slice(0,7);
(async()=>{
 const args=process.argv.slice(2),role=args.find(arg=>arg.startsWith('--role='))?.slice(7);
 if(args.includes('--help')){console.log('node hosting/cloud-account.cjs --role=sppg [--copy-password|--copy-key]\nRoles: '+roles.join(', '));return;}
 if(!roles.includes(role)||args.some(arg=>!arg.startsWith('--role=')&&!['--copy-password','--copy-key'].includes(arg)))throw Error('Choose one supported role; see --help');
 const copyPassword=args.includes('--copy-password'),copyKey=args.includes('--copy-key');
 if(copyPassword&&copyKey)throw Error('Copy one credential at a time');
 if((copyPassword||copyKey)&&process.platform!=='win32')throw Error('Clipboard copying requires the owner Windows computer');
 if(copyKey&&!writers.includes(role))throw Error('This read-only role does not receive a transaction signing key');
 const file=path.resolve(__dirname,'../.runtime/aws/cloud-demo-access.json');
 const data=JSON.parse(fs.readFileSync(file,'utf8')),username='lab.'+role,user=data.users[username];
 const origin=new URL(data.origin);if(origin.protocol!=='https:'||origin.origin!==data.origin||data.chainId!==20261201||!user)throw Error('Invalid private cloud access record');
 let token;
 const api=async(route,body)=>{const r=await fetch(origin.origin+'/api'+route,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('Cloud identity verification failed (HTTP '+r.status+')');return r.json();};
 try{
  token=(await api('/auth/login',{username,password:user.password})).accessToken;
  const me=await api('/me');if(me.role!==user.role||me.account?.toLowerCase()!==user.account?.toLowerCase())throw Error('Cloud account binding changed; retrieve a fresh private access record');
  let value;
  if(copyPassword)value=user.password;
  if(copyKey){const context=await api('/wallet/context');if(context.chainId!==data.chainId||context.account.toLowerCase()!==me.account.toLowerCase())throw Error('Wallet context mismatch');const account=data.accounts.find(a=>a.address.toLowerCase()===me.account.toLowerCase());if(!account||new Wallet(account.privateKey).address.toLowerCase()!==me.account.toLowerCase())throw Error('Wallet key mismatch');value=account.privateKey;}
  console.log('Website: '+data.origin+'\nAkun: '+username+'\nNama MetaMask: SPPG Cloud - '+user.role+'\nAlamat publik: '+me.account);
  if(value){const result=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','Set-Clipboard -Value ([Console]::In.ReadToEnd())'],{input:value,encoding:'utf8',windowsHide:true,stdio:['pipe','ignore','pipe']});if(result.status!==0)throw Error('Clipboard unavailable; credential was not printed');console.log(copyKey?'Key wallet cloud disalin. Tempel hanya ke Import private key di MetaMask.':'Password cloud disalin. Tempel di kolom kata sandi website.');console.log('Bersihkan clipboard setelah digunakan. Jangan bagikan file akses privat.');}
 }finally{if(token)await api('/auth/logout',{});}
})().catch(error=>{console.error(error.code==='ENOENT'?'Private cloud access record is missing on this computer.':error.message);process.exitCode=1;});
