"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChainService = exports.json = void 0;
exports.fail = fail;
const repositories_1 = require("./repositories");
const ethers_1 = require("ethers");
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
const node_path_1 = __importDefault(require("node:path"));
const json = (v) => JSON.stringify(v, (_, x) => typeof x === 'bigint' ? String(x) : x);
exports.json = json;
function fail(code, status = 409) { throw Object.assign(Error(code), { statusCode: status, code }); }
const access = { configurePaymentPolicy: ['SPPG'], configureGovernancePolicy: ['SPPG'], expire: ['SPPG'], createRequest: ['SPPG'], approve: ['BGN', 'PEMDA', 'INSPEKTORAT', 'KEMENDIKDASMEN'], reject: ['BGN', 'PEMDA', 'INSPEKTORAT', 'KEMENDIKDASMEN'], activateEntity: ['SPPG'], configureAccount: ['SPPG'], setEntityActive: ['SPPG'], allocateBudget: ['SPPG'], createProcurement: ['SPPG'], correctProcurement: ['SPPG'], createDistribution: ['SPPG'], submitReceipt: ['SCHOOL'], anchorIndividual: ['SPPG'], anchorBatch: ['SPPG'], authorize: ['SPPG'], settle: ['SPPG'], voidAuthorization: ['SPPG'], dispute: ['SPPG', 'SCHOOL'], reopenDistribution: ['SPPG'] };
class ChainService {
    db;
    provider;
    root;
    relayer;
    transactions;
    relayerWallet;
    experimentId;
    clocks = new Map();
    contracts = {};
    interfaces = {};
    manifest;
    verified = false;
    constructor(db, provider, root, manifestPath, relayer) {
        this.db = db;
        this.provider = provider;
        this.root = root;
        this.relayer = relayer;
        this.transactions = new repositories_1.TransactionRepository(db);
        this.manifest = JSON.parse((0, node_fs_1.readFileSync)(manifestPath, 'utf8'));
        for (const d of this.manifest.deployments) {
            const abi = JSON.parse((0, node_fs_1.readFileSync)(node_path_1.default.join(root, 'artifacts/contracts', d.name + '.sol', d.name + '.json'), 'utf8')).abi;
            this.interfaces[d.name] = new ethers_1.Interface(abi);
            this.contracts[d.name] = new ethers_1.Contract(d.address, abi, provider);
        }
    }
    async verify() { this.verified = false; if ((await this.provider.getNetwork()).chainId !== BigInt(this.manifest.chainId))
        fail('CHAIN_MISMATCH', 503); for (const d of this.manifest.deployments) {
        if ((0, ethers_1.keccak256)(await this.provider.getCode(d.address)) !== d.bytecode_keccak256)
            fail('BYTECODE_MISMATCH', 503);
    } this.verified = true; return true; }
    get core() { return this.contracts.EvidenceAnchoring; }
    get registry() { return this.contracts.InstitutionRegistry; }
    get workflow() { return this.contracts.ApprovalWorkflow; }
    async evidenceLogs(filter) {
        // Besu restricts RPC log ranges. Pin the head and paginate without changing node limits.
        const head = await this.provider.getBlockNumber(), logs = [];
        for (let from = 0; from <= head; from += 1000)
            logs.push(...await this.core.queryFilter(filter, from, Math.min(head, from + 999)));
        return logs;
    }
    async relay(actor, name, method, args, key) {
        if (!this.relayerWallet || !['approve', 'submitReceipt', 'anchorIndividual', 'anchorBatch'].includes(method))
            fail('RELAY_FORBIDDEN', 403);
        const data = this.interfaces[name]?.encodeFunctionData(method, args);
        if (!data)
            fail('UNKNOWN_CONTRACT', 400);
        const old = await this.transactions.findIdempotent(actor.id, key);
        if (old.rowCount) {
            if (old.rows[0].payload_hash !== (0, ethers_1.keccak256)(data))
                fail('IDEMPOTENCY_CONFLICT');
            return this.track(old.rows[0].transaction_hash);
        }
        const prepared = await this.prepare(actor, name, method, args, this.relayer);
        return this.submit(actor, await this.relayerWallet.signTransaction(prepared), key);
    }
    async authorize(actor, name, method, args, sender) {
        if (!Object.hasOwn(access, method) || !access[method].includes(actor.role) || !Object.hasOwn(this.interfaces, name))
            fail('ROLE_FORBIDDEN', 403);
        if (!actor.account)
            fail('WALLET_NOT_BOUND', 403);
        if (method === 'approve') {
            const [id, inst, nonce, expiry, epoch, sig] = args, r = await this.workflow.requests(id);
            const types = { Approval: [['requestId', 'bytes32'], ['institution', 'uint8'], ['payload', 'bytes32'], ['nonce', 'uint256'], ['expiry', 'uint64'], ['accountEpoch', 'uint64']].map(([name, type]) => ({ name, type })) };
            const signer = (0, ethers_1.verifyTypedData)({ name: 'SPPG Approval', version: '1', chainId: this.manifest.chainId, verifyingContract: await this.workflow.getAddress() }, types, { requestId: id, institution: inst, payload: r.payload, nonce, expiry, accountEpoch: epoch }, sig);
            if (Number(inst) !== actor.institution || signer.toLowerCase() !== actor.account.toLowerCase() || sender.toLowerCase() !== this.relayer.toLowerCase())
                fail('INSTITUTION_SIGNATURE', 403);
        }
        else if (method === 'submitReceipt') {
            const r = args[0], d = await this.core.distributions(r.distributionId);
            const grant = await this.db.query('SELECT id FROM qr_tokens WHERE distribution_id=$1 AND consumed_by=$2 AND revision=$3 AND expires_at>now()', [r.distributionId, actor.id, String(r.revision)]);
            if (!grant.rowCount)
                fail('QR_GRANT_REQUIRED', 403);
            if (r.signer.toLowerCase() !== actor.account.toLowerCase() || d.schoolId !== actor.scope || sender.toLowerCase() !== this.relayer.toLowerCase())
                fail('SCHOOL_SCOPE', 403);
        }
        else if (['anchorIndividual', 'anchorBatch'].includes(method)) {
            const records = method === 'anchorIndividual' ? [args[0]] : args[1];
            if (![actor.account.toLowerCase(), this.relayer.toLowerCase()].includes(sender.toLowerCase()) || records.some((r) => r.signer.toLowerCase() !== actor.account.toLowerCase()))
                fail('EVIDENCE_SIGNER', 403);
        }
        else if (sender.toLowerCase() !== actor.account.toLowerCase())
            fail('WALLET_MISMATCH', 403);
        if (actor.role === 'SPPG') {
            const a = await this.registry.account(actor.account);
            if (!a[3] || a[1] !== actor.scope)
                fail('SCOPE_REVOKED', 403);
            if (['createProcurement', 'allocateBudget'].includes(method) && args[method === 'allocateBudget' ? 0 : 1] !== actor.scope)
                fail('SPPG_SCOPE', 403);
            if (['createDistribution', 'correctProcurement'].includes(method)) {
                const q = await this.core.procurements(args[method === 'createDistribution' ? 1 : 0]);
                if (q.sppg !== actor.scope)
                    fail('PROCUREMENT_SCOPE', 403);
            }
            if (['authorize', 'settle', 'voidAuthorization', 'reopenDistribution', 'dispute'].includes(method)) {
                const d = await this.core.distributions(args[0]), q = await this.core.procurements(d.procurementId);
                if (q.sppg !== actor.scope)
                    fail('DISTRIBUTION_SCOPE', 403);
            }
            if (method === 'anchorIndividual' && args[0].sppgId !== actor.scope)
                fail('EVIDENCE_SCOPE', 403);
            if (method === 'anchorBatch' && args[1].some((r) => r.sppgId !== actor.scope))
                fail('EVIDENCE_SCOPE', 403);
        }
    }
    async prepare(actor, name, method, args, sender) { if (!Object.hasOwn(access, method) || !access[method].includes(actor.role) || !Object.hasOwn(this.interfaces, name))
        fail('ROLE_FORBIDDEN', 403); await this.verify(); const data = this.interfaces[name].encodeFunctionData(method, args), normalized = this.interfaces[name].decodeFunctionData(method, data).toArray(); await this.authorize(actor, name, method, normalized, sender); const to = await this.contracts[name].getAddress(); await this.provider.call({ from: sender, to, data }); return { chainId: this.manifest.chainId, to, data, value: '0', nonce: await this.provider.getTransactionCount(sender, 'pending'), gasLimit: String((await this.provider.estimateGas({ from: sender, to, data })) * 12n / 10n), gasPrice: '0', type: 0 }; }
    async submit(actor, raw, key) {
        if (!/^[A-Za-z0-9_-]{8,100}$/.test(key))
            fail('IDEMPOTENCY_KEY', 400);
        const t = ethers_1.Transaction.from(raw);
        if (!t.from || !t.to || !t.hash || t.value !== 0n || t.chainId !== BigInt(this.manifest.chainId))
            fail('INVALID_TRANSACTION', 400);
        const name = this.manifest.deployments.find((d) => d.address.toLowerCase() === t.to.toLowerCase())?.name;
        if (!name)
            fail('UNKNOWN_CONTRACT', 403);
        const decoded = this.interfaces[name].parseTransaction({ data: t.data });
        if (!decoded)
            fail('UNKNOWN_METHOD', 400);
        const old = await this.db.query('SELECT * FROM transactions WHERE user_id=$1 AND idempotency_key=$2', [actor.id, key]);
        if (old.rowCount) {
            if (old.rows[0].transaction_hash !== t.hash)
                fail('IDEMPOTENCY_CONFLICT');
            return this.track(old.rows[0].transaction_hash);
        }
        await this.verify();
        await this.authorize(actor, name, decoded.name, decoded.args.toArray(), t.from);
        const c = await this.db.connect();
        try {
            await c.query('BEGIN');
            await c.query('SELECT pg_advisory_xact_lock(hashtext($1))', [t.from.toLowerCase()]);
            const existing = await c.query('SELECT transaction_hash FROM transactions WHERE transaction_hash=$1', [t.hash]);
            if (existing.rowCount)
                fail('TRANSACTION_ALREADY_SUBMITTED');
            const pending = await c.query("SELECT raw_transaction FROM transactions WHERE status IN ('prepared','pending')");
            if (pending.rows.some(r => { const x = ethers_1.Transaction.from(r.raw_transaction); return x.from?.toLowerCase() === t.from.toLowerCase() && x.nonce === t.nonce; }))
                fail('NONCE_RESERVED');
            const nonce = await this.provider.getTransactionCount(t.from, 'pending');
            if (t.nonce !== nonce)
                fail('NONCE_CONFLICT');
            await c.query('INSERT INTO transactions(id,user_id,idempotency_key,payload_hash,raw_transaction,transaction_hash,status,contract_name,method) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)', [(0, node_crypto_1.randomUUID)(), actor.id, key, (0, ethers_1.keccak256)(t.data), raw, t.hash, 'prepared', name, decoded.name]);
            await c.query('COMMIT');
        }
        catch (e) {
            await c.query('ROLLBACK');
            throw e;
        }
        finally {
            c.release();
        }
        // Durable raw signed transaction precedes broadcast. A crash can safely rebroadcast identical bytes.
        this.clocks.set(t.hash, process.hrtime.bigint());
        try {
            await this.provider.broadcastTransaction(raw);
            await this.db.query("UPDATE transactions SET status='pending' WHERE transaction_hash=$1", [t.hash]);
        }
        catch (e) {
            if (!await this.provider.getTransaction(t.hash))
                throw e;
        }
        return this.track(t.hash);
    }
    async track(hash) {
        const receipt = await this.provider.getTransactionReceipt(hash);
        if (!receipt)
            return { hash, status: 'pending' };
        const events = [];
        for (const log of receipt.logs) {
            const d = this.manifest.deployments.find((d) => d.address.toLowerCase() === log.address.toLowerCase());
            if (d)
                try {
                    const e = this.interfaces[d.name].parseLog(log);
                    if (e)
                        events.push({ name: e.name, args: e.args.toArray() });
                }
                catch { }
        }
        if (receipt.status === 1 && events.length === 0)
            fail('EXPECTED_EVENT_MISSING', 503);
        const status = receipt.status === 1 ? 'confirmed' : 'reverted';
        await this.db.query('UPDATE transactions SET status=$1,receipt=$2 WHERE transaction_hash=$3', [status, (0, exports.json)(receipt.toJSON()), hash]);
        const row = await this.transactions.findHash(hash);
        if (row.rowCount) {
            const tx = ethers_1.Transaction.from(row.rows[0].raw_transaction), started = this.clocks.get(hash);
            await this.db.query("INSERT INTO observations(experiment_id,transaction_hash,metrics) VALUES($1,$2,$3) ON CONFLICT(transaction_hash) WHERE transaction_hash IS NOT NULL DO UPDATE SET experiment_id=COALESCE(observations.experiment_id,excluded.experiment_id),metrics=observations.metrics || excluded.metrics || jsonb_build_object('receiptObservedAtUtc',COALESCE(observations.metrics->'receiptObservedAtUtc',excluded.metrics->'receiptObservedAtUtc'),'submissionToObservedNs',COALESCE(observations.metrics->'submissionToObservedNs',excluded.metrics->'submissionToObservedNs'),'clock',COALESCE(observations.metrics->'clock',excluded.metrics->'clock'))", [this.experimentId || null, hash, (0, exports.json)({ scope: row.rows[0].method?.startsWith('anchor') ? 'anchoring-only' : 'business-workflow', strategy: row.rows[0].method === 'anchorBatch' ? 'batch' : row.rows[0].method === 'anchorIndividual' ? 'individual' : null, gasUsed: String(receipt.gasUsed), acceptedRecords: events.filter(e => e.name === 'EvidenceConsumed').length, rejectedTransactions: receipt.status === 0 ? 1 : 0, calldataBytes: (tx.data.length - 2) / 2, eventBytes: receipt.logs.reduce((n, l) => n + (l.data.length - 2) / 2 + l.topics.length * 32, 0), submittedAtUtc: row.rows[0].created_at, receiptObservedAtUtc: new Date().toISOString(), submissionToObservedNs: started ? String(process.hrtime.bigint() - started) : null, clock: started ? 'same-process-monotonic' : 'restart-no-monotonic-duration', status })]);
            this.clocks.delete(hash);
            for (const event of events.filter(e => e.name === 'EvidenceConsumed')) {
                const evidenceId = String(event.args[0]), admission = (await this.db.query("SELECT metrics FROM observations WHERE metrics->>'kind'='evidence-admission' AND metrics->>'evidenceId'=$1 ORDER BY id LIMIT 1", [evidenceId])).rows[0]?.metrics;
                if (admission) {
                    const duration = admission.processId === process.pid ? String(process.hrtime.bigint() - BigInt(admission.admissionNs)) : null;
                    await this.db.query("INSERT INTO observations(transaction_hash,metrics) VALUES(NULL,$1) ON CONFLICT DO NOTHING", [(0, exports.json)({ kind: 'record-anchor-latency', scope: 'evidence-admission-to-anchor', evidenceId, anchorTransactionHash: hash, admissionUtc: admission.admissionUtc, receiptObservedAtUtc: new Date().toISOString(), endToEndNs: duration, clock: duration ? 'same-process-monotonic' : 'restart-no-monotonic-duration' })]);
                }
            }
        }
        await this.sync();
        return { hash, status, receipt: receipt.toJSON(), events: JSON.parse((0, exports.json)(events)) };
    }
    async reconcile() { const rows = await this.transactions.pending(); for (const r of rows.rows) {
        const mined = await this.provider.getTransactionReceipt(r.transaction_hash);
        if (!mined && !await this.provider.getTransaction(r.transaction_hash))
            await this.provider.broadcastTransaction(r.raw_transaction);
        await this.track(r.transaction_hash);
    } await this.sync(); return { processed: rows.rowCount }; }
    async sync() {
        const c = await this.db.connect();
        try {
            await c.query('BEGIN');
            await c.query("SELECT pg_advisory_xact_lock(hashtext('sppg-event-sync'))");
            const last = await c.query("SELECT * FROM sync_checkpoints WHERE name='events'");
            let from = last.rowCount ? Number(last.rows[0].block_number) + 1 : Math.min(...(await Promise.all(this.manifest.deployments.map(async (d) => (await this.provider.getTransactionReceipt(d.transaction_hash)).blockNumber))));
            const head = await this.provider.getBlockNumber();
            if (last.rowCount && (await this.provider.getBlock(Number(last.rows[0].block_number)))?.hash !== last.rows[0].block_hash)
                fail('CHECKPOINT_BLOCK_MISMATCH', 503);
            for (; from <= head; from += 200) {
                const to = Math.min(head, from + 199);
                const logs = await this.provider.getLogs({ address: this.manifest.deployments.map((d) => d.address), fromBlock: from, toBlock: to });
                for (const log of logs) {
                    const d = this.manifest.deployments.find((d) => d.address.toLowerCase() === log.address.toLowerCase());
                    let e;
                    try {
                        e = this.interfaces[d.name].parseLog(log);
                    }
                    catch {
                        continue;
                    }
                    if (!e)
                        continue;
                    if (e.name === 'EvidenceConsumed') {
                        await c.query("UPDATE evidence SET status='anchored' WHERE id=$1", [e.args[0]]);
                        await c.query("UPDATE batch_queue SET status='anchored',transaction_hash=$1 WHERE evidence_id=$2", [log.transactionHash, e.args[0]]);
                    }
                    await c.query('INSERT INTO blockchain_events VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING', [this.manifest.chainId, log.transactionHash, log.index, log.blockNumber, log.blockHash, log.address, e.name, (0, exports.json)(e.args.toArray())]);
                    if (e.args.length && typeof e.args[0] === 'string')
                        await c.query('INSERT INTO business_projections VALUES($1,$2,$3,$4) ON CONFLICT(kind,id) DO UPDATE SET payload=excluded.payload,block_number=excluded.block_number', [e.name, e.args[0], (0, exports.json)(e.args.toArray()), log.blockNumber]);
                }
                const b = await this.provider.getBlock(to);
                await c.query("INSERT INTO sync_checkpoints VALUES('events',$1,$2) ON CONFLICT(name) DO UPDATE SET block_number=excluded.block_number,block_hash=excluded.block_hash", [to, b.hash]);
            }
            await c.query('COMMIT');
        }
        catch (e) {
            await c.query('ROLLBACK');
            throw e;
        }
        finally {
            c.release();
        }
    }
}
exports.ChainService = ChainService;
