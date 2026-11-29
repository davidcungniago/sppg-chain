"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EvidenceRepository = exports.TransactionRepository = void 0;
// Read models are projections/application metadata, never an authority to change contract state.
class TransactionRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    findIdempotent(userId, key) { return this.db.query('SELECT * FROM transactions WHERE user_id=$1 AND idempotency_key=$2', [userId, key]); }
    findHash(hash) { return this.db.query('SELECT * FROM transactions WHERE transaction_hash=$1', [hash]); }
    pending() { return this.db.query("SELECT * FROM transactions WHERE status IN ('prepared','pending')"); }
}
exports.TransactionRepository = TransactionRepository;
class EvidenceRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    withOwner(id) { return this.db.query('SELECT e.* FROM evidence e WHERE e.id=$1', [id]); }
    documentBinding(id, owner, distribution) { return this.db.query('SELECT d.* FROM documents d JOIN document_bindings b ON b.document_id=d.id WHERE b.document_id=$1 AND b.owner_id=$2 AND b.distribution_id=$3', [id, owner, distribution]); }
}
exports.EvidenceRepository = EvidenceRepository;
