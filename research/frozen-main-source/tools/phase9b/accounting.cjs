const assert=require('assert/strict');
function account(state,id,seconds,boundary){assert(Number.isFinite(seconds)&&seconds>=0);state.attemptTimings??={};if(Object.hasOwn(state.attemptTimings,id))return false;state.attemptTimings[id]={seconds,boundary};state.activeSeconds+=seconds;return true;}
module.exports={account};
