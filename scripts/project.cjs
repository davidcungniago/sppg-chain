const fs=require('fs'),path=require('path'),{spawnSync,spawn}=require('child_process');
const root=path.resolve(__dirname,'..'),[action,...rest]=process.argv.slice(2);
function run(file,args=[],cwd=root){const r=spawnSync(process.execPath,[file,...args],{cwd,stdio:'inherit',windowsHide:true});if(r.status!==0)process.exit(r.status||1);}
const version=action?.split(':')[1];
if(['compile','test','build','frontend','frontend-build','frontend-typecheck','backend'].includes(action?.split(':')[0])){
 if(!['historical','demo'].includes(version))throw Error('Select historical or demo');const base=path.join(root,'versions',version),tsc=path.join(root,'node_modules/typescript/bin/tsc'),hh=path.join(root,'node_modules/hardhat/internal/cli/cli.js');
 const command=action.split(':')[0];
 if(['compile','test','build'].includes(command)){run(tsc,['-p','tsconfig.json'],base);run(hh,[command==='test'?'test':'compile'],base);}
 if(command==='build')run(tsc,['-p','backend/tsconfig.json'],base);
 if(['build','frontend-typecheck'].includes(command))run(tsc,['-p','frontend/tsconfig.json','--noEmit'],base);
 if(['build','frontend','frontend-build'].includes(command)){const vite=path.join(base,'frontend/node_modules/vite/bin/vite.js');run(vite,command==='frontend'?[]:['build'],path.join(base,'frontend'));}
 if(command==='backend')run(path.join(__dirname,'bootstrap.cjs'),['backend','--variant='+version,...rest]);
}else if(['network:init','network:up','network:stop','db:init','deploy','seed'].includes(action))run(path.join(__dirname,'bootstrap.cjs'),[action,...rest]);
else if(['data:verify','analysis','security:scan','check:scripts'].includes(action)){const r=spawnSync('python',[path.join(__dirname,'repository.py'),action,...rest],{cwd:root,stdio:'inherit',windowsHide:true});process.exitCode=r.status||0;}
else{console.error('Use a documented npm script');process.exitCode=1;}
