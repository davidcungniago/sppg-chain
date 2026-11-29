"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.applicationApi = applicationApi;
const chain_1 = require("./chain");
const node_crypto_1 = require("node:crypto");
const ethers_1 = require("ethers");
function applicationApi(app, db, chain, auth) {
    const guarded = { preHandler: auth };
    const operations = { 'payment-policy': ['ApprovalWorkflow', 'configurePaymentPolicy'], 'governance-policy': ['ApprovalWorkflow', 'configureGovernancePolicy'], 'expire-request': ['ApprovalWorkflow', 'expire'], registration: ['InstitutionRegistry', 'activateEntity'], account: ['InstitutionRegistry', 'configureAccount'], 'entity-status': ['InstitutionRegistry', 'setEntityActive'], request: ['ApprovalWorkflow', 'createRequest'], approval: ['ApprovalWorkflow', 'approve'], rejection: ['ApprovalWorkflow', 'reject'], budget: ['EvidenceAnchoring', 'allocateBudget'], procurement: ['EvidenceAnchoring', 'createProcurement'], 'procurement-correction': ['EvidenceAnchoring', 'correctProcurement'], distribution: ['EvidenceAnchoring', 'createDistribution'], receipt: ['EvidenceAnchoring', 'submitReceipt'], 'payment-authorization': ['PaymentAuthorization', 'authorize'], settlement: ['PaymentAuthorization', 'settle'], dispute: ['EvidenceAnchoring', 'dispute'], correction: ['EvidenceAnchoring', 'reopenDistribution'], 'void-payment': ['PaymentAuthorization', 'voidAuthorization'] };
    for (const [operation, [contract, method]] of Object.entries(operations))
        app.post('/workflow/' + operation + '/prepare', { ...guarded, schema: { body: { type: 'object', additionalProperties: false, required: ['args', 'sender'], properties: { args: { type: 'array', maxItems: 10 }, sender: { type: 'string', pattern: '^0x[0-9a-fA-F]{40}$' } } } } }, async (req) => chain.prepare(req.user, contract, method, req.body.args, req.body.sender));
    app.get('/contracts', guarded, async (req) => { if (req.user.role === 'PUBLIC')
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); return { chainId: chain.manifest.chainId, contracts: chain.manifest.deployments.map((d) => ({ name: d.name, address: d.address, runtimeCodeHash: d.bytecode_keccak256, abi: JSON.parse(chain.interfaces[d.name].formatJson()) })) }; });
    app.get('/institutions', guarded, async (req) => { if (req.user.role === 'PUBLIC')
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); return { institutions: (await db.query('SELECT * FROM institutions ORDER BY id')).rows }; });
    app.get('/accounts/me', guarded, async (req) => { if (!req.user.account)
        (0, chain_1.fail)('WALLET_NOT_BOUND', 403); return JSON.parse((0, chain_1.json)(await chain.registry.account(req.user.account))); });
    app.post('/signing/approval', guarded, async (req) => { if (!['BGN', 'PEMDA', 'INSPEKTORAT', 'KEMENDIKDASMEN'].includes(req.user.role))
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); const r = await chain.workflow.requests(req.body.requestId), latest = await chain.provider.getBlock('latest'); if (!latest)
        (0, chain_1.fail)('RPC_BLOCK_UNAVAILABLE', 503); if (r.state !== 0n || r.expiry < BigInt(latest.timestamp) || r.version !== await chain.workflow.policyVersion())
        (0, chain_1.fail)('REQUEST_CLOSED', 409); const account = await chain.registry.account(req.user.account); if (!account[3] || Number(account[0]) !== req.user.institution || (BigInt(r.required) & (1n << BigInt(req.user.institution - 1))) === 0n)
        (0, chain_1.fail)('INSTITUTION_SCOPE', 403); return { domain: { name: 'SPPG Approval', version: '1', chainId: chain.manifest.chainId, verifyingContract: await chain.workflow.getAddress() }, types: { Approval: [['requestId', 'bytes32'], ['institution', 'uint8'], ['payload', 'bytes32'], ['nonce', 'uint256'], ['expiry', 'uint64'], ['accountEpoch', 'uint64']].map(([name, type]) => ({ name, type })) }, value: { requestId: req.body.requestId, institution: req.user.institution, payload: r.payload, nonce: String(await chain.workflow.approvalNonces(req.user.account)), expiry: String(r.expiry), accountEpoch: String(account[4]) } }; });
    app.post('/signing/receipt', guarded, async (req) => { if (req.user.role !== 'SCHOOL')
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); const id = req.body.distributionId, d = await chain.core.distributions(id); if (d.schoolId !== req.user.scope || d.state !== 1n)
        (0, chain_1.fail)('SCHOOL_SCOPE', 403); const a = await chain.registry.account(req.user.account); if (!a[3] || a[1] !== d.schoolId)
        (0, chain_1.fail)('SCHOOL_REVOKED', 403); return { domain: { name: 'SPPG Evidence', version: '1', chainId: chain.manifest.chainId, verifyingContract: await chain.core.getAddress() }, types: { Receipt: [['distributionId', 'bytes32'], ['schoolId', 'bytes32'], ['quantity', 'uint256'], ['evidenceDigest', 'bytes32'], ['revision', 'uint64'], ['accepted', 'bool'], ['signer', 'address'], ['accountEpoch', 'uint64'], ['nonce', 'uint256'], ['expiry', 'uint64']].map(([name, type]) => ({ name, type })) }, value: { distributionId: id, schoolId: d.schoolId, quantity: String(d.quantity), evidenceDigest: d.evidenceDigest, revision: String(d.revision), accepted: req.body.accepted !== false, signer: req.user.account, accountEpoch: String(a[4]), nonce: String(await chain.core.receiptNonces(req.user.account)), expiry: String(Number((await chain.provider.getBlock('latest')).timestamp) + 900) } }; });
    app.post('/anchors/individual/prepare', guarded, async (req) => { const rows = await db.query('SELECT e.* FROM evidence e JOIN documents d ON d.id=e.document_id WHERE e.id=$1 AND e.owner_id=$2', [req.body.evidenceId, req.user.id]); if (!rows.rowCount)
        (0, chain_1.fail)('NOT_FOUND', 404); return chain.prepare(req.user, 'EvidenceAnchoring', 'anchorIndividual', [rows.rows[0].record, rows.rows[0].signature], req.user.account); });
    app.get('/network/validators', guarded, async (req) => { if (!['AUDITOR', 'RESEARCH'].includes(req.user.role))
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); const rows = await Promise.all([0, 1, 2, 3].map(async (i) => { const request = chain.provider._getConnection(); request.url = 'http://127.0.0.1:' + (18545 + i); request.timeout = 3000; const provider = new ethers_1.JsonRpcProvider(request); const begin = process.hrtime.bigint(); try {
        const height = await provider.getBlockNumber(), chainId = String((await provider.getNetwork()).chainId), membership = await provider.send('qbft_getValidatorsByBlockNumber', ['latest']);
        return { institution: ['BGN', 'Pemda', 'Inspektorat', 'Kemendikdasmen'][i], available: true, height, chainId, membership, latencyNs: String(process.hrtime.bigint() - begin) };
    }
    catch {
        return { institution: ['BGN', 'Pemda', 'Inspektorat', 'Kemendikdasmen'][i], available: false };
    }
    finally {
        provider.destroy();
    } })); const live = rows.filter(x => x.available), height = live.length ? Math.min(...live.map(x => x.height)) : null; const blocks = height === null ? [] : await Promise.all(live.map(async (row) => { const i = rows.indexOf(row), r = chain.provider._getConnection(); r.url = 'http://127.0.0.1:' + (18545 + i); r.timeout = 3000; const p = new ethers_1.JsonRpcProvider(r); try {
        return (await p.getBlock(height))?.hash;
    }
    catch {
        return null;
    }
    finally {
        p.destroy();
    } })); return { validators: rows, comparisonHeight: height, blockHashes: blocks, consistent: blocks.length === 4 && blocks.every(x => x && x === blocks[0]), consensusFailure: null, note: 'Downtime alone does not establish Byzantine behavior or consensus failure' }; });
    app.post('/research/experiments', guarded, async (req) => { if (req.user.role !== 'RESEARCH')
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); const b = req.body; if (typeof b.datasetId !== 'string' || !['anchoring-only', 'business-workflow'].includes(b.scope))
        (0, chain_1.fail)('EXPERIMENT_INPUT', 400); const id = (0, node_crypto_1.randomUUID)(); await db.query('INSERT INTO experiments VALUES($1,$2,$3,$4)', [id, b.datasetId, b.scope, (0, chain_1.json)(b.metadata || {})]); return { id }; });
    app.get('/research/export.csv', guarded, async (req, reply) => { if (req.user.role !== 'RESEARCH')
        (0, chain_1.fail)('ROLE_FORBIDDEN', 403); const rows = (await db.query('SELECT id,experiment_id,transaction_hash,metrics,created_at FROM observations ORDER BY id')).rows; const cell = (x) => '"' + String(typeof x === 'object' ? (0, chain_1.json)(x) : x ?? '').replace(/"/g, '""') + '"'; return reply.type('text/csv').send('id,experiment_id,transaction_hash,metrics,created_at\n' + rows.map(r => [r.id, r.experiment_id, r.transaction_hash, r.metrics, r.created_at].map(cell).join(',')).join('\n')); });
}
