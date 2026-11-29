import {ChainService} from './chain';
export async function publicAggregate(chain:ChainService){
 const head=await chain.provider.getBlockNumber(),events:any[]=[];
 for(let from=Number(chain.manifest.startBlock||0);from<=head;from+=1000)events.push(...await chain.registry.queryFilter(chain.registry.filters.EntityChanged(),from,Math.min(head,from+999)));
 let allocation=0n,reserved=0n,spent=0n;
 for(const id of [...new Set(events.map(e=>e.args[0]))]){const entity=await chain.registry.entities(id);if(Number(entity.kind)!==1)continue;const b=await chain.core.budgets(id);allocation+=b.allocated;reserved+=b.reserved;spent+=b.spent;}
 let quantity=0n,confirmed=0,settled=0,recorded=0;
 for(let from=Number(chain.manifest.startBlock||0);from<=head;from+=1000){const logs:any[]=await chain.core.queryFilter(chain.core.filters.DistributionRecorded(),from,Math.min(head,from+999));for(const l of logs){const d=await chain.core.distributions(l.args[0]);quantity+=d.quantity;recorded++;if(Number(d.state)===2)confirmed++;if(Number(d.state)===5)settled++;}}
 return{project:'SPPG-Chain',synthetic:true,version:'demo-12a1',asOfBlock:head,allocation:String(allocation),reserved:String(reserved),expenditure:String(spent),remaining:String(allocation-spent-reserved),distributionQuantity:String(quantity),transactionStatus:{recorded,confirmed,settled},unit:'simulated_integer_accounting_units'};
}
