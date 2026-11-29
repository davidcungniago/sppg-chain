import {Pool} from 'pg';
// Read models are projections/application metadata, never an authority to change contract state.
export class TransactionRepository {
 constructor(private db:Pool){}
 findIdempotent(userId:string,key:string){return this.db.query('SELECT * FROM transactions WHERE user_id=$1 AND idempotency_key=$2',[userId,key]);}
 findHash(hash:string){return this.db.query('SELECT * FROM transactions WHERE transaction_hash=$1',[hash]);}
 pending(){return this.db.query("SELECT * FROM transactions WHERE status IN ('prepared','pending')");}
}
export class EvidenceRepository {
 constructor(private db:Pool){}
 withOwner(id:string){return this.db.query('SELECT e.* FROM evidence e WHERE e.id=$1',[id]);}
 documentBinding(id:string,owner:string,distribution:string){return this.db.query('SELECT d.* FROM documents d JOIN document_bindings b ON b.document_id=d.id WHERE b.document_id=$1 AND b.owner_id=$2 AND b.distribution_id=$3',[id,owner,distribution]);}
}
