"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.enableOpenApi = enableOpenApi;
function enableOpenApi(app) {
    const hex32 = { type: 'string', pattern: '^0x[0-9a-fA-F]{64}$' }, address = { type: 'string', pattern: '^0x[0-9a-fA-F]{40}$' }, signature = { type: 'string', pattern: '^0x[0-9a-fA-F]{130}$' };
    const shape = (properties, required = Object.keys(properties)) => ({ type: 'object', additionalProperties: false, properties, required });
    const specification = require('../../spec/evidence-v2.json');
    const recordProperties = Object.fromEntries(specification.fields.map(([name, type]) => [name, type === 'bytes32' ? hex32 : type === 'address' ? address : { type: 'string', pattern: '^(0|[1-9][0-9]*)$' }]));
    recordProperties.schemaVersion = { type: 'string', enum: ['2'] };
    recordProperties.evidenceType = { type: 'string', enum: ['1'] };
    const bodySchemas = {
        '/transactions/prepare': shape({ contract: { type: 'string', enum: ['InstitutionRegistry', 'ApprovalWorkflow', 'EvidenceAnchoring', 'PaymentAuthorization'] }, method: { type: 'string', minLength: 1, maxLength: 80 }, args: { type: 'array', maxItems: 10 }, sender: address }),
        '/transactions/submit': shape({ rawTransaction: { type: 'string', pattern: '^0x[0-9a-fA-F]+$', maxLength: 200000 } }),
        '/transactions/relay': shape({ contract: { type: 'string', enum: ['ApprovalWorkflow', 'EvidenceAnchoring'] }, method: { type: 'string', enum: ['approve', 'submitReceipt', 'anchorIndividual', 'anchorBatch'] }, args: { type: 'array', maxItems: 10 } }),
        '/signing/approval': shape({ requestId: hex32 }), '/signing/receipt': shape({ distributionId: hex32, accepted: { type: 'boolean' } }, ['distributionId']),
        '/qr': shape({ distributionId: hex32 }), '/qr/consume': shape({ id: { type: 'string', format: 'uuid' }, nonce: { type: 'string', minLength: 1, maxLength: 200 }, distributionId: hex32, schoolId: hex32, revision: { type: 'string', pattern: '^[0-9]+$' }, action: { type: 'string', enum: ['CONFIRM_RECEIPT'] }, expiresIn: { type: 'integer', enum: [300] }, expiresAt: { type: 'string', format: 'date-time' } }, ['id', 'nonce', 'distributionId']),
        '/evidence': shape({ record: shape(recordProperties), signature }), '/batches/queue': shape({ evidenceId: hex32 }), '/anchors/individual/prepare': shape({ evidenceId: hex32 }),
        '/batches/prepare': shape({ force: { type: 'boolean' } }, []), '/wallet/refresh': shape({}), '/audit/reconcile': shape({}),
        '/research/experiments': shape({ datasetId: { type: 'string', minLength: 1, maxLength: 100 }, scope: { type: 'string', enum: ['anchoring-only', 'business-workflow'] }, metadata: { type: 'object', maxProperties: 50 } }, ['datasetId', 'scope'])
    };
    app.addHook('onRoute', route => { if (bodySchemas[route.url]) {
        route.schema ??= {};
        route.schema.body ??= bodySchemas[route.url];
    } });
    const paths = {};
    const walletResponse = { type: 'object', required: ['chainId', 'to', 'data', 'nonce', 'gasLimit'], properties: { chainId: { type: 'integer' }, to: address, data: { type: 'string' }, value: { type: 'string' }, nonce: { type: 'integer' }, gasLimit: { type: 'string' }, gasPrice: { type: 'string' }, type: { type: 'integer' } }, additionalProperties: true };
    const txResponse = { type: 'object', required: ['hash', 'status'], properties: { hash: hex32, status: { type: 'string', enum: ['pending', 'confirmed', 'reverted'] }, receipt: { type: 'object', additionalProperties: true }, events: { type: 'array', items: { type: 'object', additionalProperties: true } } }, additionalProperties: true };
    const responseSchema = (url) => url.startsWith('/chain/records/') || url === '/accounts/me' ? { type: 'array', items: {} } : (url === '/auth/login' || url === '/auth/refresh') ? { type: 'object', required: ['accessToken', 'expiresIn'], properties: { accessToken: { type: 'string' }, expiresIn: { type: 'integer' } } } : url === '/transactions/prepare' || url.startsWith('/workflow/') || url === '/anchors/individual/prepare' ? walletResponse : url === '/transactions/submit' || url === '/transactions/relay' || url === '/transactions/:hash' ? txResponse : url === '/evidence/:id/proof' ? { type: 'object', required: ['record', 'signature', 'leaf', 'batchId', 'proof', 'expectedRoot', 'chainId', 'coreAddress', 'transactionHash', 'schemaVersion'], properties: { record: shape(recordProperties), signature, leaf: hex32, batchId: hex32, proof: { type: 'array', items: hex32 }, expectedRoot: hex32, chainId: { type: 'string' }, coreAddress: address, transactionHash: hex32, schemaVersion: { type: 'integer', enum: [2] } }, additionalProperties: true } : { type: 'object', additionalProperties: true };
    app.addHook('onRoute', route => { const url = route.url.replace(/:([A-Za-z]+)/g, '{$1}'); for (const method of Array.isArray(route.method) ? route.method : [route.method]) {
        if (method === 'HEAD')
            continue;
        const entry = { operationId: method.toLowerCase() + url.replace(/[^A-Za-z0-9]/g, '_'), responses: { '200': { description: 'Successful response; business transaction submission may still be pending' }, '400': { description: 'Invalid payload' }, '401': { description: 'Invalid session' }, '403': { description: 'Role,scope or signing identity rejected' }, '409': { description: 'Conflict,replay,nonce or evidence rejection' }, '503': { description: 'Database/RPC unavailable; no mock success' } } };
        entry.responses['200'].content = route.url.endsWith('.csv') ? { 'text/csv': { schema: { type: 'string' } } } : route.url === '/documents/:id' ? { 'text/plain': { schema: { type: 'string', format: 'binary' } } } : { 'application/json': { schema: responseSchema(route.url) } };
        if (!url.startsWith('/public/') && !url.startsWith('/health/') && !url.startsWith('/auth/login') && url !== '/openapi.json')
            entry.security = [{ bearerAuth: [] }];
        const parameters = [...route.url.matchAll(/:([A-Za-z]+)/g)].map(m => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } }));
        if (['/transactions/submit', '/transactions/relay'].includes(route.url))
            parameters.push({ name: 'idempotency-key', in: 'header', required: true, schema: { type: 'string', minLength: 8, maxLength: 100 } });
        if (parameters.length)
            entry.parameters = parameters;
        if (route.schema?.body)
            entry.requestBody = { required: true, content: { 'application/json': { schema: route.schema.body } } };
        else if (method === 'POST')
            entry.requestBody = { required: true, content: { 'application/json': { schema: { type: 'object', description: 'ABI arguments and typed wallet-signing payloads documented in frontend-contract.ts and API examples' } } } };
        paths[url] ??= {};
        paths[url][method.toLowerCase()] = entry;
    } });
    const spec = () => ({ openapi: '3.0.3', info: { title: 'SPPG-Chain API', version: '0.6.0', description: 'Synthetic laboratory. Browser uses same-origin /api proxy, HttpOnly SameSiteStrict cookie and X-SPPG-Client: frontend on mutations. External clients may use bearer sessions. Receipt status determines transaction success.' }, servers: [{ url: 'http://127.0.0.1:3105' }, { url: '/api', description: 'Same-origin frontend development proxy' }], components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' }, browserSession: { type: 'apiKey', in: 'cookie', name: 'sppg_session' } } }, paths: Object.fromEntries(Object.entries(paths).map(([url, methods]) => [url, Object.fromEntries(Object.entries(methods).map(([method, entry]) => [method, entry.security ? { ...entry, security: [{ bearerAuth: [] }, { browserSession: [] }] } : entry]))])) });
    app.get('/openapi.json', async () => spec());
    return spec;
}
