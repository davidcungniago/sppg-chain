"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.businessRoutes = businessRoutes;
const repositories_1 = require("./repositories");
const storage_1 = require("./storage");
const chain_1 = require("./chain");
const node_crypto_1 = require("node:crypto");
const security_1 = require("./security");
const v = require('../../dist/src/evidence.js');
function businessRoutes(app, db, chain, auth, root) {
    const guarded = { preHandler: auth };
    const storage = new storage_1.LocalDocumentStorage(root);
    const evidenceRepository = new repositories_1.EvidenceRepository(db);
    app.post('/transactions/relay', guarded, async (req) => { const b = req.body; return chain.relay(req.user, b.contract, b.method, b.args, req.headers['idempotency-key'] || ''); });
    app.post('/transactions/prepare', guarded, async (req) => { const b = req.body; if (!b || typeof b.contract !== 'string' || typeof b.method !== 'string' || !Array.isArray(b.args) || typeof b.sender !== 'string')
        (0, chain_1.fail)('INVALID_PAYLOAD', 400); return chain.prepare(req.user, b.contract, b.method, b.args, b.sender); });
    app.post('/transactions/submit', guarded, async (req) => { if (typeof req.body?.rawTransaction !== 'string' || req.body.rawTransaction.length > 200000)
        (0, chain_1.fail)('INVALID_TRANSACTION', 400); return chain.submit(req.user, req.body.rawTransaction, req.headers['idempotency-key'] || ''); });
    app.get('/transactions/:hash', guarded, async (req) => { const r = await db.query('SELECT user_id FROM transactions WHERE transaction_hash=$1', [req.params.hash]); if (!r.rowCount || (r.rows[0].user_id !== req.user.id && !['AUDITOR', 'RESEARCH'].includes(req.user.role)))
        (0, chain_1.fail)('NOT_FOUND', 404); return chain.track(req.params.hash); });
    app.post('/wallet/refresh', guarded, async (req) => { if (!req.user.account)
        (0, chain_1.fail)('WALLET_NOT_BOUND', 403); const a = await chain.registry.account(req.user.account); if (!a[3])
        (0, chain_1.fail)('ACCOUNT_REVOKED', 403); await db.query('UPDATE users SET scope=$1 WHERE id=$2', [a[1], req.user.id]); return { scope: a[1] }; });
    app.get('/chain/records/:kind/:id', guarded, async (req) => { const method = { procurement: 'procurements', distribution: 'distributions', registration: 'entities', approval: 'requests', payment: 'authorized' }[req.params.kind]; if (typeof method !== 'string')
        (0, chain_1.fail)('INVALID_KIND', 400); if (req.user.role === 'PUBLIC')
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); const c = req.params.kind === 'registration' ? chain.registry : req.params.kind === 'approval' ? chain.workflow : req.params.kind === 'payment' ? chain.contracts.PaymentAuthorization : chain.core; const record = await c[method](req.params.id); if (['SPPG', 'SCHOOL', 'VENDOR'].includes(req.user.role) && ['procurement', 'distribution', 'payment'].includes(req.params.kind)) {
        const d = req.params.kind === 'procurement' ? null : await chain.core.distributions(req.params.id), q = req.params.kind === 'procurement' ? record : await chain.core.procurements(d.procurementId);
        if (req.user.role === 'SPPG' ? q.sppg !== req.user.scope : req.user.role === 'VENDOR' ? q.vendor !== req.user.scope : !d || d.schoolId !== req.user.scope)
            (0, chain_1.fail)('RESOURCE_SCOPE', 403);
    } if (req.params.kind === 'approval' && ['SPPG', 'SCHOOL', 'VENDOR'].includes(req.user.role) && record.proposer.toLowerCase() !== req.user.account?.toLowerCase() && record.subject !== req.user.scope)
        (0, chain_1.fail)('REQUEST_SCOPE', 403); return JSON.parse((0, chain_1.json)(record)); });
    app.get('/network/status', guarded, async (req) => { if (!['AUDITOR', 'RESEARCH'].includes(req.user.role))
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); const start = process.hrtime.bigint(), height = await chain.provider.getBlockNumber(), block = await chain.provider.getBlock(height); return { chainId: chain.manifest.chainId, height, blockHash: block.hash, timestamp: block.timestamp, rpcLatencyNs: String(process.hrtime.bigint() - start), consensusFailure: null }; });
    app.post('/audit/reconcile', guarded, async (req) => { if (req.user.role !== 'RESEARCH')
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); return chain.reconcile(); });
    app.post('/qr', guarded, async (req) => { if (!['SPPG', 'SCHOOL'].includes(req.user.role))
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); const d = await chain.core.distributions(req.body.distributionId), q = await chain.core.procurements(d.procurementId); if (req.user.role === 'SPPG' ? q.sppg !== req.user.scope : d.schoolId !== req.user.scope)
        (0, chain_1.fail)('RESOURCE_SCOPE', 403); if (d.state !== 1n)
        (0, chain_1.fail)('DISTRIBUTION_STATE'); const nonce = (0, security_1.token)(), id = (0, node_crypto_1.randomUUID)(); const inserted = await db.query("INSERT INTO qr_tokens(id,user_id,distribution_id,school_id,revision,action,nonce,expires_at) VALUES($1,$2,$3,$4,$5,'CONFIRM_RECEIPT',$6,date_trunc('milliseconds',now())+interval '5 minutes') RETURNING expires_at", [id, req.user.id, req.body.distributionId, d.schoolId, String(d.revision), (0, security_1.digest)(nonce)]); return { id, nonce, distributionId: req.body.distributionId, schoolId: d.schoolId, revision: String(d.revision), action: 'CONFIRM_RECEIPT', expiresIn: 300, expiresAt: inserted.rows[0].expires_at.toISOString() }; });
    app.post('/qr/consume', guarded, async (req) => { if (req.user.role !== 'SCHOOL')
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); const b = req.body; const d = await chain.core.distributions(b.distributionId); if (d.state !== 1n)
        (0, chain_1.fail)('DISTRIBUTION_STATE'); if ((b.schoolId && b.schoolId !== d.schoolId) || (b.revision && b.revision !== String(d.revision)) || (b.action && b.action !== 'CONFIRM_RECEIPT') || (b.expiresIn !== undefined && b.expiresIn !== 300))
        (0, chain_1.fail)('QR_METADATA_ALTERED'); const r = await db.query("UPDATE qr_tokens SET consumed_at=now(),consumed_by=$6 WHERE id=$1 AND nonce=$2 AND distribution_id=$3 AND school_id=$4 AND revision=$5 AND action='CONFIRM_RECEIPT' AND expires_at>now() AND consumed_at IS NULL AND ($7::timestamptz IS NULL OR expires_at=$7::timestamptz) RETURNING id", [b.id, (0, security_1.digest)(b.nonce), b.distributionId, req.user.scope, String(d.revision), req.user.id, b.expiresAt || null]); if (!r.rowCount)
        (0, chain_1.fail)('QR_INVALID_OR_REPLAY'); return { consumed: true, distributionId: b.distributionId, requiresSchoolWalletSignature: true }; });
    app.post('/evidence', guarded, async (req) => { const admissionNs = process.hrtime.bigint(), admissionUtc = new Date().toISOString(); if (req.user.role !== 'SPPG')
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); const b = req.body; let r; try {
        r = v.canonicalRecord(b.record);
    }
    catch {
        (0, chain_1.fail)('INVALID_CANONICAL_EVIDENCE', 400);
    } if (r.sppgId !== req.user.scope || r.signer.toLowerCase() !== req.user.account.toLowerCase())
        (0, chain_1.fail)('EVIDENCE_SCOPE', 403); try {
        await chain.core.validateEvidenceV2(r, b.signature);
    }
    catch (e) {
        if (e.reason !== 'evidence nonce/epoch')
            throw e;
        const nonce = await chain.core.evidenceNonces(r.signer), account = await chain.registry.account(r.signer);
        if (BigInt(r.nonce) < nonce || BigInt(r.nonce) >= nonce + 30n || BigInt(r.accountEpoch) !== account[4])
            throw e;
        v.verifyBundle({ record: r, signature: b.signature, chainId: String(chain.manifest.chainId), coreAddress: await chain.core.getAddress(), method: 'individual', leaf: v.leaf(r, String(chain.manifest.chainId), await chain.core.getAddress()), batchId: '0x' + '00'.repeat(32), leafIndex: 0, recordCount: 1, proof: [], expectedRoot: v.leaf(r, String(chain.manifest.chainId), await chain.core.getAddress()) });
    } const doc = await evidenceRepository.documentBinding(r.documentDigest.slice(2), req.user.id, r.distributionId); if (!doc.rowCount)
        (0, chain_1.fail)('DOCUMENT_BINDING'); const bytes = await storage.get(doc.rows[0].id); if ((0, security_1.digest)(bytes) !== doc.rows[0].id)
        (0, chain_1.fail)('DOCUMENT_INTEGRITY'); const client = await db.connect(); try {
        await client.query('BEGIN');
        await client.query('INSERT INTO evidence(id,distribution_id,record,signature,document_id,owner_id) VALUES($1,$2,$3,$4,$5,$6)', [r.evidenceId, r.distributionId, (0, chain_1.json)(r), b.signature, doc.rows[0].id, req.user.id]);
        await client.query('INSERT INTO observations(metrics) VALUES($1)', [(0, chain_1.json)({ kind: 'evidence-admission', scope: 'evidence-admission-to-anchor', evidenceId: r.evidenceId, processId: process.pid, admissionNs: String(admissionNs), admissionUtc, clock: 'same-process-monotonic' })]);
        await client.query('COMMIT');
    }
    catch (error) {
        await client.query('ROLLBACK');
        throw error;
    }
    finally {
        client.release();
    } return { evidenceId: r.evidenceId, status: 'submitted-awaiting-onchain-validation', anchored: false, validationContext: 'full-contract-validation-on-anchoring-transaction' }; });
    app.post('/batches/queue', guarded, async (req) => { if (req.user.role !== 'SPPG')
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); const e = await db.query('SELECT e.* FROM evidence e JOIN documents d ON d.id=e.document_id WHERE e.id=$1 AND e.owner_id=$2', [req.body.evidenceId, req.user.id]); if (!e.rowCount)
        (0, chain_1.fail)('NOT_FOUND', 404); if ((await chain.core.anchoredRecords(req.body.evidenceId)).method !== 0n)
        (0, chain_1.fail)('ALREADY_ANCHORED'); await db.query("INSERT INTO batch_queue(evidence_id,owner_id) VALUES($1,$2) ON CONFLICT(evidence_id) DO UPDATE SET status='waiting',queued_at=now(),flush_reason=NULL,transaction_hash=NULL WHERE batch_queue.owner_id=excluded.owner_id AND batch_queue.status='failed'", [req.body.evidenceId, req.user.id]); const queued = (await db.query('SELECT status FROM batch_queue WHERE evidence_id=$1 AND owner_id=$2', [req.body.evidenceId, req.user.id])).rows[0]; return { queued: queued?.status === 'waiting', status: queued?.status || 'unavailable' }; });
    app.post('/batches/prepare', guarded, async (req) => { if (req.user.role !== 'SPPG')
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); const max = Number(process.env.SPPG_BATCH_SIZE || 30), wait = Number(process.env.SPPG_BATCH_WAIT_MS || 5000); if (!Number.isInteger(max) || max < 1 || max > 30 || !Number.isFinite(wait) || wait < 0)
        (0, chain_1.fail)('BATCH_CONFIG', 503); const rows = await db.query("SELECT e.*,q.queued_at FROM batch_queue q JOIN evidence e ON e.id=q.evidence_id WHERE q.owner_id=$1 AND q.status='waiting' ORDER BY q.queued_at,e.id LIMIT $2", [req.user.id, max]); if (!rows.rowCount)
        (0, chain_1.fail)('EMPTY_QUEUE'); const age = Date.now() - new Date(rows.rows[0].queued_at).getTime(), reason = rows.rowCount === max ? 'size' : age >= wait ? 'timeout' : req.body?.force ? 'manual' : null; if (!reason)
        return { ready: false, waitingMs: age }; const records = rows.rows.map(r => r.record).sort((a, b) => Number(BigInt(a.nonce) - BigInt(b.nonce))), signatures = records.map(r => rows.rows.find(x => x.id === r.evidenceId).signature), id = await chain.core.nextBatchId(req.user.account); const prepared = await chain.prepare(req.user, 'EvidenceAnchoring', 'anchorBatch', [id, records, signatures], req.user.account); await db.query('INSERT INTO observations(metrics) VALUES($1)', [(0, chain_1.json)({ scope: 'anchoring-only', strategy: 'batch', actualBatchSize: records.length, configuredBatchSize: max, flushReason: reason, waitingMs: age, evidenceIds: records.map(r => r.evidenceId) })]); return { ready: true, batchId: id, flushReason: reason, waitingMs: age, transaction: prepared }; });
    app.get('/evidence/:id/proof', guarded, async (req) => {
        const proofStarted = process.hrtime.bigint();
        const e = await evidenceRepository.withOwner(req.params.id);
        if (!e.rowCount)
            (0, chain_1.fail)('NOT_FOUND', 404);
        const row = e.rows[0];
        if (row.owner_id !== req.user.id && !['AUDITOR', 'RESEARCH'].includes(req.user.role))
            (0, chain_1.fail)('ROLE_FORBIDDEN', 403);
        const a = await chain.core.anchoredRecords(row.id);
        if (a.method === 0n)
            (0, chain_1.fail)('NOT_ANCHORED');
        let proofGenerationNs = null;
        let xs = [row.record], proof = [], rootHash = a.leaf, count = 1, index = 0;
        if (a.method === 2n) {
            const b = await chain.core.batches(a.batchId), events = await chain.evidenceLogs(chain.core.filters.BatchRecordAnchored(a.batchId));
            const ids = events.map((l) => ({ id: l.args.evidenceId, index: Number(l.args.index), leaf: l.args.leaf })).sort((a, b) => a.index - b.index);
            const treeStarted = process.hrtime.bigint(), tree = v.tree(ids.map(x => x.leaf));
            count = Number(b.count);
            index = Number(a.index);
            proof = tree.proofs[index];
            proofGenerationNs = String(process.hrtime.bigint() - treeStarted);
            rootHash = b.root;
        }
        const logs = await chain.evidenceLogs(a.method === 1n ? chain.core.filters.IndividualAnchored(row.id) : chain.core.filters.BatchRecordAnchored(a.batchId, row.id));
        const bundle = { record: row.record, signature: row.signature, chainId: String(chain.manifest.chainId), coreAddress: await chain.core.getAddress(), method: a.method === 1n ? 'individual' : 'batch', leaf: a.leaf, batchId: a.batchId, leafIndex: index, recordCount: count, proof, expectedRoot: rootHash };
        const trust = { chainId: String(chain.manifest.chainId), coreAddress: await chain.core.getAddress(), runtimeCodeHash: chain.manifest.deployments.find((d) => d.name === 'EvidenceAnchoring').bytecode_keccak256 };
        const bytes = await storage.get(row.document_id);
        const verifyStarted = process.hrtime.bigint();
        const verification = await v.verifyOnChain(bundle, trust, chain.provider, bytes);
        await db.query('INSERT INTO observations(experiment_id,metrics) VALUES($1,$2)', [chain.experimentId || null, (0, chain_1.json)({ kind: 'proof-verification', scope: 'anchoring-only', evidenceId: row.id, transactionHash: logs[0].transactionHash, proofSiblingBytes: proof.length * 32, proofGenerationNs, proofGenerationDefinition: 'tree construction and path selection only;excludes RPC', proofVerificationOnlineNs: String(process.hrtime.bigint() - verifyStarted), proofPackageBuildAndFetchNs: String(verifyStarted - proofStarted), clock: 'same-process-monotonic', realWorldTruth: false })]);
        await db.query('INSERT INTO proofs VALUES($1,$2) ON CONFLICT(evidence_id) DO UPDATE SET bundle=excluded.bundle', [row.id, (0, chain_1.json)(bundle)]);
        return { ...bundle, transactionHash: logs[0].transactionHash, schemaVersion: 2, verification };
    });
    app.get('/audit/entities/:id', guarded, async (req) => { if (!['AUDITOR', 'RESEARCH'].includes(req.user.role))
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); if (!/^0x[0-9a-fA-F]{64}$/.test(req.params.id))
        (0, chain_1.fail)('INVALID_ID', 400); return { events: (await db.query('SELECT * FROM blockchain_events WHERE payload @> jsonb_build_array($1::text) ORDER BY block_number,log_index', [req.params.id])).rows }; });
    app.get('/research/export', guarded, async (req) => { if (req.user.role !== 'RESEARCH')
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); return { experiments: (await db.query('SELECT * FROM experiments ORDER BY id')).rows, observations: (await db.query('SELECT * FROM observations ORDER BY id')).rows }; });
}
