"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.frontendRead = frontendRead;
const chain_1 = require("./chain");
const node_os_1 = __importDefault(require("node:os"));
function frontendRead(app, db, chain, auth) {
    app.get('/ui/research-context', { preHandler: auth }, async (req) => { if (req.user.role !== 'RESEARCH')
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); const size = Number(process.env.SPPG_BATCH_SIZE || 30), wait = Number(process.env.SPPG_BATCH_WAIT_MS || 5000); if (!Number.isInteger(size) || size < 1 || size > 30 || !Number.isInteger(wait) || wait < 0 || wait > 3600000)
        (0, chain_1.fail)('INVALID_BATCH_CONFIG', 503); const memory = process.memoryUsage(), cpu = process.cpuUsage(); return { asOf: new Date().toISOString(), batchSize: size, maximumWaitMs: wait, autoFlush: process.env.SPPG_AUTO_FLUSH === 'true', backend: { rssBytes: memory.rss, heapUsedBytes: memory.heapUsed, cpuUserMicroseconds: cpu.user, cpuSystemMicroseconds: cpu.system }, host: { totalBytes: node_os_1.default.totalmem(), availableBytes: node_os_1.default.freemem() }, measurement: 'point-in-time diagnostic;not benchmark;CPU cumulative not utilization' }; });
    app.get('/ui/workspace', { preHandler: auth }, async (req) => {
        const u = req.user;
        if (u.role === 'PUBLIC')
            (0, chain_1.fail)('ROLE_FORBIDDEN', 403);
        const privileged = ['AUDITOR', 'RESEARCH'].includes(u.role), approver = ['BGN', 'PEMDA', 'INSPEKTORAT', 'KEMENDIKDASMEN'].includes(u.role);
        const events = (await db.query("SELECT * FROM blockchain_events WHERE event_name IN ('EntityChanged','ProcurementRecorded','DistributionRecorded','Requested') ORDER BY block_number DESC,log_index DESC LIMIT 3000")).rows;
        const entities = [], procurements = [], distributions = [], requests = [];
        for (const id of [...new Set(events.filter(e => e.event_name === 'EntityChanged').map(e => e.payload[0]))]) {
            const r = await chain.registry.entities(id);
            if (r.active)
                entities.push({ id, kind: Number(r.kind), active: r.active });
        }
        const pids = [...new Set(events.filter(e => e.event_name === 'ProcurementRecorded').map(e => e.payload[0]))];
        const pm = new Map();
        for (const id of pids) {
            const p = await chain.core.procurements(id);
            pm.set(id, p);
            if (privileged || approver || u.role === 'SPPG' && p.sppg === u.scope || u.role === 'VENDOR' && p.vendor === u.scope)
                procurements.push({ id, ...Object.fromEntries(['sppg', 'vendor', 'quantity', 'unitPrice', 'allocated', 'version', 'documentDigest'].map(k => [k, String(p[k])])) });
        }
        for (const id of [...new Set(events.filter(e => e.event_name === 'DistributionRecorded').map(e => e.payload[0]))]) {
            const d = await chain.core.distributions(id), p = pm.get(d.procurementId);
            if (privileged || approver || u.role === 'SCHOOL' && d.schoolId === u.scope || u.role === 'SPPG' && p?.sppg === u.scope || u.role === 'VENDOR' && p?.vendor === u.scope) {
                const eid = await chain.core.distributionEvidence(id), a = eid !== '0x' + '00'.repeat(32) ? await chain.core.anchoredRecords(eid) : null;
                distributions.push({ id, procurementId: d.procurementId, schoolId: d.schoolId, quantity: String(d.quantity), digest: d.evidenceDigest, revision: String(d.revision), state: Number(d.state), evidenceId: eid, anchoringMethod: a ? Number(a.method) : 0, authorized: await chain.contracts.PaymentAuthorization.authorized(id), settled: await chain.contracts.PaymentAuthorization.settled(id) });
            }
        }
        for (const id of [...new Set(events.filter(e => e.event_name === 'Requested').map(e => e.payload[0]))]) {
            const r = await chain.workflow.requests(id);
            if (privileged || approver || r.proposer.toLowerCase() === u.account?.toLowerCase())
                requests.push({ id, target: r.target, proposer: r.proposer, action: r.action, subject: r.subject, payload: r.payload, version: String(r.version), expiry: Number(r.expiry), required: Number(r.required), voted: Number(r.voted), state: Number(r.state), approved: await chain.workflow.isApproved(id) });
        }
        const evidence = (await db.query("SELECT e.id,e.distribution_id,e.record,e.status,q.status AS queue_status FROM evidence e JOIN documents d ON d.id=e.document_id LEFT JOIN batch_queue q ON q.evidence_id=e.id WHERE $1::boolean OR e.owner_id=$2 ORDER BY e.id LIMIT 500", [privileged, u.id])).rows;
        const budget = u.role === 'SPPG' ? JSON.parse((0, chain_1.json)(await chain.core.budgets(u.scope))) : null;
        return { entities, procurements, distributions, requests, evidence, budget, scope: u.scope, asOf: new Date().toISOString(), truncated: events.length === 3000, authority: 'live contract state with indexed ID discovery', institutions: (await db.query('SELECT id,name FROM institutions ORDER BY id')).rows };
    });
    app.get('/ui/evidence-draft/:id', { preHandler: auth }, async (req) => {
        const u = req.user;
        if (u.role !== 'SPPG')
            (0, chain_1.fail)('ROLE_FORBIDDEN', 403);
        const d = await chain.core.distributions(req.params.id), q = await chain.core.procurements(d.procurementId);
        if (q.sppg !== u.scope || d.state !== 2n)
            (0, chain_1.fail)('EVIDENCE_NOT_ELIGIBLE', 409);
        const account = await chain.registry.account(u.account), at = await chain.core.receiptConfirmedAt(req.params.id), block = await chain.provider.getBlock('latest');
        if (!block)
            (0, chain_1.fail)('RPC_UNAVAILABLE', 503);
        return { schemaVersion: '2', procurementId: d.procurementId, distributionId: req.params.id, sppgId: q.sppg, schoolId: d.schoolId, confirmedQuantity: String(d.quantity), documentDigest: d.evidenceDigest, schoolReceiptHash: await chain.core.receiptHashes(req.params.id), sppgApprovalId: await chain.registry.registrationRequests(q.sppg), vendorApprovalId: await chain.registry.registrationRequests(q.vendor), schoolApprovalId: await chain.registry.registrationRequests(d.schoolId), procurementApprovalId: await chain.core.procurementApprovalRequests(d.procurementId), distributionRevision: String(d.revision), procurementVersion: String(q.version), policyVersion: String(await chain.workflow.policyVersion()), observedAt: String(at), signedAt: String(block.timestamp), signer: u.account, accountEpoch: String(account[4]), nonce: String(await chain.core.evidenceNonces(u.account)), expiry: String(block.timestamp + 1800), evidenceType: '1' };
    });
}
