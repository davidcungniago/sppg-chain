// Serve the compiled demo UI and a same-origin API proxy. No runtime secrets served.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve('/app/versions/demo/frontend/dist');
const allowedHosts=new Set(['localhost','127.0.0.1']);
if(process.env.SPPG_PUBLIC_ORIGIN){
 const origin=new URL(process.env.SPPG_PUBLIC_ORIGIN);
 if(origin.protocol!=='https:'||origin.origin!==process.env.SPPG_PUBLIC_ORIGIN)throw Error('SPPG_PUBLIC_ORIGIN must be an HTTPS origin without a trailing slash');
 allowedHosts.add(origin.hostname);
}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.ico':'image/x-icon'};
const server=http.createServer((req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');
 const host=(req.headers.host||'').split(':')[0];if(!allowedHosts.has(host)){res.writeHead(403);return res.end('Host not allowed');}
 if(req.url==='/api'||req.url.startsWith('/api/')){
  const upstream=http.request({host:'backend',port:3215,path:req.url.slice(4)||'/',method:req.method,headers:{...req.headers,connection:'close'}},reply=>{res.writeHead(reply.statusCode,reply.headers);reply.pipe(res);});
  upstream.setTimeout(20000,()=>upstream.destroy());upstream.on('error',()=>{if(!res.headersSent){res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:{code:'DEPENDENCY_UNAVAILABLE'}}));}else res.destroy();});req.on('aborted',()=>upstream.destroy());req.pipe(upstream);return;
 }
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end();}
 let name;try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400);return res.end();}
 if(name.includes('\\')||name.split('/').some(x=>x.startsWith('.'))){res.writeHead(404);return res.end();}
 let file=path.resolve(root,'.'+name);if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(404);return res.end();}
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){if(path.extname(name)){res.writeHead(404);return res.end();}file=path.join(root,'index.html');}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':file.endsWith('index.html')?'no-cache':'public, max-age=3600'});if(req.method==='HEAD')return res.end();fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
});server.requestTimeout=30000;server.listen(5283,'0.0.0.0',()=>console.log('Compiled demo frontend listening on5283'));
process.on('SIGTERM',()=>server.close(()=>process.exit(0)));
