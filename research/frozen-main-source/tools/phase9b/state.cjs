const assert=require('assert/strict');
function groups(matrix){const out=[];for(const r of matrix){const key=r.pairedBlock+':'+r.group;let g=out.find(x=>x.key===key);if(!g){g={key,pairedBlock:r.pairedBlock,group:r.group,attempt:1,status:'PENDING',members:[],attempts:[]};out.push(g);}g.members.push(r.runId);}assert.equal(out.length,15);assert(out.every(g=>g.members.length===3));assert.deepEqual(out.flatMap(g=>g.members),matrix.map(r=>r.runId),'Grouped execution must preserve approved exactorder');return out;}
function invalidate(g,reason){g.attempts.push({attempt:g.attempt,status:'INVALID',reason,completedResults:{...(g.results||{})},timestamp:new Date().toISOString()});g.status='INVALID';g.results={};return g;}
function complete(g){assert(g.members.every(id=>g.results?.[id]));g.status='VALID';g.validAttempt=g.attempt;return g;}
module.exports={groups,invalidate,complete};
