// Compose include imports cannot be overridden on all Compose releases.
// Render a standalone server configuration while retaining generated network identities and mounts.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),runtime=path.join(root,'.runtime/demo');
const config=JSON.parse(fs.readFileSync(path.join(runtime,'compose.json'),'utf8'));
const host=process.argv.find(arg=>arg.startsWith('--host='))?.slice(7);
if(host&&!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host))throw Error('A registered DNS hostname is required');
const env=host?{SPPG_PUBLIC_ORIGIN:'https://'+host}:{};
const health=(port,route)=>({test:['CMD','node','-e',`require('http').get('http://127.0.0.1:${port}${route}',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))`],interval:'15s',timeout:'10s',retries:12,start_period:'60s'});
config.services.postgres.healthcheck={test:['CMD-SHELL','pg_isready -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"'],interval:'5s',timeout:'3s',retries:20,start_period:'10s'};
config.services.backend={build:{context:root,dockerfile:'Dockerfile.demo'},image:'sppg-chain-hosted-local',environment:{SPPG_QR_TTL_SECONDS:'86400',...env},init:true,restart:'no',mem_limit:'256m',volumes:[runtime+':/runtime'],networks:['rpc','consensus'],depends_on:Object.fromEntries(['postgres','bgn','pemda','inspektorat','kemendikdasmen','gateway'].map(name=>[name,{condition:'service_healthy'}])),ports:['127.0.0.1:3215:3215'],healthcheck:health(3215,'/health/ready')};
config.services.frontend={image:'sppg-chain-hosted-local',init:true,restart:'unless-stopped',mem_limit:'192m',working_dir:'/app/versions/demo/frontend',environment:{SPPG_CONTAINER:'true',...env},command:['node','/app/scripts/serve-demo.cjs'],networks:['rpc'],ports:['127.0.0.1:5283:5283'],depends_on:{backend:{condition:'service_healthy'}},healthcheck:health(5283,'/')};
if(host){
 config.services.https={image:'caddy@sha256:05d7be1eb161002c57802c6e55758fb833decec4de0ad085a91306d42c7dba41',restart:'unless-stopped',mem_limit:'128m',environment:{SPPG_PUBLIC_HOST:host},ports:['80:80','443:443'],volumes:[path.join(root,'hosting/Caddyfile')+':/etc/caddy/Caddyfile:ro','https-data:/data','https-config:/config'],networks:['rpc'],depends_on:{frontend:{condition:'service_healthy'}},security_opt:['no-new-privileges:true'],logging:{driver:'json-file',options:{'max-size':'2m','max-file':'2'}}};
 config.volumes['https-data']={};config.volumes['https-config']={};
}
const output=path.join(runtime,'compose.hosted.json');
fs.writeFileSync(output,JSON.stringify(config,null,2)+'\n',{mode:0o600});
console.log(JSON.stringify({output,httpsEnabled:Boolean(host),validators:4,observer:1}));
