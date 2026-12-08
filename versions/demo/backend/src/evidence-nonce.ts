import {Pool,PoolClient} from 'pg';
import {fail} from './chain';

export async function reservedEvidenceNonces(db:Pool|PoolClient,userId:string,signer:string,timestamp:number,epoch:string){
 const {rows}=await db.query(`SELECT record->>'nonce' AS nonce FROM evidence
  WHERE owner_id=$1 AND status<>'anchored' AND lower(record->>'signer')=lower($2)
  AND (record->>'expiry')::numeric>$3 AND record->>'accountEpoch'=$4`,[userId,signer,timestamp,epoch]);
 return new Set<string>(rows.map(r=>r.nonce));
}

export async function nextEvidenceNonce(db:Pool,userId:string,signer:string,current:bigint,timestamp:number,epoch:string){
 const reserved=await reservedEvidenceNonces(db,userId,signer,timestamp,epoch);
 for(let offset=0n;offset<30n;offset++){
  const nonce=current+offset;
  if(!reserved.has(String(nonce)))return nonce;
 }
 fail('EVIDENCE_QUEUE_FULL');
}
