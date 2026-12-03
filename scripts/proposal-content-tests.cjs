const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),E=require('ethers');
const {proposalDigest,canonicalProposal,verifiedProposalContent}=require('../versions/demo/backend/build/proposal-content');
const results=[];async function check(name,fn){await fn();results.push({name,status:'PASS'});}
(async()=>{
 const c={schemaVersion:1,proposalId:E.id('content-unit-only'),sppg:E.id('sppg'),title:'Rencana makan siang',description:'Pengadaan dan distribusi untuk sekolah tujuan.',budget:'10'};
 await check('Canonical proposal field order and integer string are explicit',()=>assert.equal(canonicalProposal(c),JSON.stringify({schemaVersion:1,proposalId:c.proposalId,sppg:c.sppg,title:c.title,description:c.description,budget:'10'})));
 await check('Digest commits UTF8 canonical content',()=>assert.equal(proposalDigest(c),E.keccak256(E.toUtf8Bytes(canonicalProposal(c)))));
 for(const [field,value]of [['title','Rencana lain'],['description','Isi yang berbeda'],['budget','11'],['proposalId',E.id('other')],['sppg',E.id('other-sppg')]])await check('Changing '+field+' changes commitment',()=>assert.notEqual(proposalDigest({...c,[field]:value}),proposalDigest(c)));
 const record={id:c.proposalId,sppg:c.sppg,scope:c.sppg,budget:c.budget,digest:proposalDigest(c)};
 const db=content=>({query:async()=>({rows:content?[{content,content_digest:proposalDigest(c)}]:[]})});
 await check('Legacy records have no invented descriptive content',async()=>assert.equal(await verifiedProposalContent(db(null),record),null));
 await check('Verified description matches on-chain proposal fields',async()=>assert.equal((await verifiedProposalContent(db(c),record)).title,c.title));
 await check('Tampered description is rejected',()=>assert.rejects(()=>verifiedProposalContent(db({...c,description:'Altered description'}),record),/PROPOSAL_CONTENT_INTEGRITY/));
 await check('Uncommitted extra fields are rejected',()=>assert.rejects(()=>verifiedProposalContent(db({...c,bankAccount:'not committed'}),record),/PROPOSAL_CONTENT_INTEGRITY/));
 await check('Cross-scope metadata is rejected',()=>assert.rejects(()=>verifiedProposalContent(db(c),{...record,scope:E.id('wrong-scope')}),/PROPOSAL_CONTENT_INTEGRITY/));
 const source=fs.readFileSync('versions/demo/frontend/src/wallet.ts','utf8'),compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,events=[];
 const sandbox={exports:{},require:name=>name==='ethers'?E:{api:()=>{throw Error('Unexpected API call');}},sessionStorage:{getItem:()=>null},window:{dispatchEvent:event=>events.push(event.detail)},CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;}}};vm.runInNewContext(compiled,sandbox,{timeout:1000});
 const hash='0x'+'ab'.repeat(32);
 for(const [name,tx]of [['pending',{hash,status:'pending',receipt:{status:1}}],['reverted',{hash,status:'reverted',receipt:{status:0}}],['missing receipt',{hash,status:'confirmed'}],['failed receipt',{hash,status:'confirmed',receipt:{status:0}}]])await check('No success dialog notification for '+name,()=>{sandbox.exports.announceConfirmed(tx);assert.equal(events.length,0);});
 await check('Confirmed successful receipt produces notification',()=>{sandbox.exports.announceConfirmed({hash,status:'confirmed',receipt:{status:1,blockNumber:123},events:[]});assert.equal(events.length,1);assert.equal(events[0].hash,hash);assert.equal(events[0].blockNumber,123);});
 const out='.runtime/presentation/proposal-ux';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/unit-results.json',JSON.stringify({status:'PASS',checks:results.length,results},null,2));console.log(JSON.stringify({status:'PASS',checks:results.length}));
})().catch(e=>{console.error(e.message);process.exitCode=1;});
