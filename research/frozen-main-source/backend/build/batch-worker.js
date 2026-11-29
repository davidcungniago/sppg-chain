"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.flushReadyBatches = flushReadyBatches;
const chain_1 = require("./chain");
const node_crypto_1 = require("node:crypto");
async function flushReadyBatches(db, chain) {
    if (!chain.relayerWallet)
        return { enabled: false };
    const size = Number(process.env.SPPG_BATCH_SIZE || 30), wait = Number(process.env.SPPG_BATCH_WAIT_MS || 5000);
    if (!Number.isInteger(size) || size < 1 || size > 30 || !Number.isInteger(wait) || wait < 0 || wait > 3600000)
        throw Error('Invalid batch policy');
    const c = await db.connect();
    let locked = false;
    let submitted = 0;
    try {
        locked = (await c.query("SELECT pg_try_advisory_lock(hashtext('sppg-batch-worker')) AS locked")).rows[0].locked;
        if (!locked)
            return { busy: true };
        const owners = await c.query("SELECT DISTINCT owner_id FROM batch_queue WHERE status='waiting'");
        for (const owner of owners.rows) {
            const u = await c.query("SELECT * FROM users WHERE id=$1 AND active AND role='SPPG'", [owner.owner_id]);
            if (!u.rowCount)
                continue;
            const actor = u.rows[0];
            const account = await chain.registry.account(actor.account);
            if (!account[3])
                continue;
            actor.scope = account[1];
            const rows = await c.query("SELECT e.*,q.queued_at FROM batch_queue q JOIN evidence e ON e.id=q.evidence_id WHERE q.owner_id=$1 AND q.status='waiting' ORDER BY q.queued_at,e.id LIMIT $2", [actor.id, size]);
            if (!rows.rowCount)
                continue;
            const age = Date.now() - new Date(rows.rows[0].queued_at).getTime(), reason = rows.rowCount === size ? 'size' : age >= wait ? 'timeout' : null;
            if (!reason)
                continue;
            const records = rows.rows.map(x => x.record).sort((a, b) => Number(BigInt(a.nonce) - BigInt(b.nonce))), sigs = records.map(r => rows.rows.find(x => x.id === r.evidenceId).signature), ids = rows.rows.map(x => x.id);
            const started = process.hrtime.bigint();
            try {
                const id = await chain.core.nextBatchId(chain.relayer);
                const tx = await chain.relay(actor, 'EvidenceAnchoring', 'anchorBatch', [id, records, sigs], (0, node_crypto_1.randomUUID)());
                await c.query("UPDATE batch_queue SET status=$1,flush_reason=$2,transaction_hash=$3 WHERE evidence_id=ANY($4)", [tx.status === 'confirmed' ? 'anchored' : 'pending', reason, tx.hash, ids]);
                await c.query('INSERT INTO observations(transaction_hash,metrics) VALUES($1,$2) ON CONFLICT(transaction_hash) WHERE transaction_hash IS NOT NULL DO UPDATE SET metrics=observations.metrics || excluded.metrics', [tx.hash, (0, chain_1.json)({ scope: 'anchoring-only', strategy: 'batch', configuredBatchSize: size, actualBatchSize: ids.length, waitingMs: age, flushReason: reason, submissionDurationNs: String(process.hrtime.bigint() - started), status: tx.status, evidenceIds: ids })]);
                submitted++;
            }
            catch (e) {
                await c.query("UPDATE batch_queue SET status='failed',flush_reason=$1 WHERE evidence_id=ANY($2)", [reason, ids]);
                await c.query('INSERT INTO observations(metrics) VALUES($1)', [(0, chain_1.json)({ scope: 'anchoring-only', strategy: 'batch', actualBatchSize: ids.length, accepted: 0, rejected: ids.length, waitingMs: age, flushReason: reason, status: 'failed', errorCode: e.code || 'DEPENDENCY_OR_VALIDATION', evidenceIds: ids })]);
            }
        }
        return { enabled: true, submitted };
    }
    finally {
        if (locked)
            await c.query("SELECT pg_advisory_unlock(hashtext('sppg-batch-worker'))");
        c.release();
    }
}
