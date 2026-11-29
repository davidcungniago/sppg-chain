"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const frontend_read_1 = require("./frontend-read");
const application_api_1 = require("./application-api");
const openapi_1 = require("./openapi");
const routes_1 = require("./routes");
const fastify_1 = __importDefault(require("fastify"));
const promises_1 = require("node:fs/promises");
const node_path_1 = __importDefault(require("node:path"));
const security_1 = require("./security");
function createApp(db, documentRoot, chain, options = {}) {
    const sessionTtl = options.sessionTtlSeconds ?? 1800, absoluteTtl = options.absoluteSessionTtlSeconds ?? 28800;
    if (!Number.isInteger(sessionTtl) || sessionTtl < 2 || sessionTtl > 1800 || !Number.isInteger(absoluteTtl) || absoluteTtl < sessionTtl || absoluteTtl > 28800)
        throw Error("Session lifetime may only shorten laboratory defaults");
    const sessionValue = (req) => req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : (req.headers.cookie || "").split(";").map((v) => v.trim()).find((v) => v.startsWith("sppg_session="))?.slice(13);
    function sessionCookie(reply, value, seconds) { reply.header("Set-Cookie", "sppg_session=" + value + "; HttpOnly; SameSite=Strict; Path=/api; Max-Age=" + seconds); }
    const app = (0, fastify_1.default)({ ajv: { customOptions: { removeAdditional: false } }, logger: { redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers.set-cookie', 'req.body.password'] }, bodyLimit: 1500000, requestTimeout: 15000 });
    app.addHook('onSend', async (req, reply, payload) => { reply.header('X-Content-Type-Options', 'nosniff'); reply.header('Cache-Control', 'no-store'); return payload; });
    (0, openapi_1.enableOpenApi)(app);
    const root = node_path_1.default.resolve(documentRoot);
    const dummyPasswordHash = (0, security_1.passwordHash)((0, security_1.token)());
    const attempts = new Map();
    app.addHook('onRequest', async (req, reply) => { if (req.url !== '/auth/login')
        return; const now = Date.now(); for (const [k, v] of attempts)
        if (v.until < now)
            attempts.delete(k); const key = req.ip, entry = attempts.get(key) || { count: 0, until: now + 60000 }; entry.count++; attempts.set(key, entry); if (entry.count > 20 || attempts.size > 10000)
        return reply.code(429).send({ error: { code: 'LOGIN_RATE_LIMIT' } }); });
    app.setErrorHandler((error, req, reply) => { req.log.error({ code: error.code }, 'Request failed'); const e = error; const status = e.statusCode || (e.code === 'CALL_EXCEPTION' ? 409 : e.code === '23505' ? 409 : ['INVALID_ARGUMENT', 'MISSING_ARGUMENT', 'UNEXPECTED_ARGUMENT', '22P02'].includes(e.code) ? 400 : 503); reply.code(status).send({ error: { code: e.statusCode ? e.code || 'REQUEST_REJECTED' : e.code === 'CALL_EXCEPTION' ? 'CONTRACT_REVERTED' : e.code === '23505' ? 'DUPLICATE_RECORD' : status === 400 ? 'INVALID_PAYLOAD' : 'DEPENDENCY_UNAVAILABLE', requestId: req.id } }); });
    async function authenticate(req, reply) { const authorization = req.headers.authorization; const cookie = (req.headers.cookie || '').split(';').map((v) => v.trim()).find((v) => v.startsWith('sppg_session='))?.slice(13); if (!authorization?.startsWith('Bearer ') && !cookie)
        return reply.code(401).send({ error: { code: 'AUTH_REQUIRED' } }); if (!authorization && cookie && req.method !== 'GET' && req.headers['x-sppg-client'] !== 'frontend')
        return reply.code(403).send({ error: { code: 'CSRF_HEADER_REQUIRED' } }); const sessionToken = authorization?.startsWith('Bearer ') ? authorization.slice(7) : cookie; const rows = await db.query('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now() AND s.absolute_expires_at>now() AND u.active', [(0, security_1.digest)(sessionToken)]); if (!rows.rowCount)
        return reply.code(401).send({ error: { code: 'INVALID_SESSION' } }); req.user = rows.rows[0]; if (chain && req.user.account && ['SPPG', 'SCHOOL', 'BGN', 'PEMDA', 'INSPEKTORAT', 'KEMENDIKDASMEN'].includes(req.user.role)) {
        const a = await chain.registry.account(req.user.account), bit = req.user.role === 'SPPG' ? 4n : req.user.role === 'SCHOOL' ? 16n : 1n;
        if (!a[3] || (a[2] & bit) === 0n || (bit === 1n && Number(a[0]) !== req.user.institution))
            return reply.code(403).send({ error: { code: 'CHAIN_ACCOUNT_REVOKED_OR_ROLE' } });
        req.user.scope = a[1];
    } }
    app.get('/health/live', async () => ({ status: 'up' }));
    app.get('/health/ready', async (req, reply) => { await db.query('SELECT 1'); if (!chain)
        return reply.code(503).send({ ready: false, blockchain: 'unconfigured' }); await chain.verify(); return { database: 'ready', blockchain: 'ready', ready: true }; });
    app.post('/auth/login', { schema: { body: { type: 'object', additionalProperties: false, required: ['username', 'password'], properties: { username: { type: 'string', minLength: 1, maxLength: 100 }, password: { type: 'string', minLength: 1, maxLength: 128 } } } } }, async (req, reply) => { const body = req.body, r = await db.query('SELECT * FROM users WHERE username=$1 AND active', [body.username]); const valid = (0, security_1.passwordValid)(body.password, r.rows[0]?.password_hash || dummyPasswordHash); if (!r.rowCount || !valid)
        return reply.code(401).send({ error: { code: 'INVALID_CREDENTIALS' } }); const value = (0, security_1.token)(); const inserted = await db.query("INSERT INTO sessions(token_hash,user_id,expires_at,created_at,absolute_expires_at) VALUES($1,$2,now()+make_interval(secs=>$3),now(),now()+make_interval(secs=>$4)) RETURNING absolute_expires_at", [(0, security_1.digest)(value), r.rows[0].id, sessionTtl, absoluteTtl]); reply.header("Cache-Control", "no-store"); if (req.headers["x-sppg-client"] === "frontend")
        sessionCookie(reply, value, sessionTtl); return { accessToken: value, expiresIn: sessionTtl, absoluteExpiresAt: inserted.rows[0].absolute_expires_at }; });
    app.post('/auth/refresh', { preHandler: authenticate, schema: { body: { type: 'object', additionalProperties: false, properties: {} } } }, async (req, reply) => {
        const previous = (0, security_1.digest)(sessionValue(req)), value = (0, security_1.token)(), c = await db.connect();
        let renewed;
        try {
            await c.query('BEGIN');
            const old = await c.query('DELETE FROM sessions WHERE token_hash=$1 AND user_id=$2 AND expires_at>now() AND absolute_expires_at>now() RETURNING user_id,created_at,absolute_expires_at', [previous, req.user.id]);
            if (!old.rowCount) {
                await c.query('ROLLBACK');
                return reply.code(401).send({ error: { code: 'SESSION_RENEWAL_CONFLICT' } });
            }
            renewed = (await c.query('INSERT INTO sessions(token_hash,user_id,created_at,absolute_expires_at,expires_at) VALUES($1,$2,$3,$4,LEAST(now()+make_interval(secs=>$5),$4)) RETURNING expires_at,absolute_expires_at', [(0, security_1.digest)(value), old.rows[0].user_id, old.rows[0].created_at, old.rows[0].absolute_expires_at, sessionTtl])).rows[0];
            await c.query('COMMIT');
        }
        catch (e) {
            await c.query('ROLLBACK');
            throw e;
        }
        finally {
            c.release();
        }
        const expiresIn = Math.max(0, Math.ceil((new Date(renewed.expires_at).getTime() - Date.now()) / 1000));
        if (req.headers['x-sppg-client'] === 'frontend')
            sessionCookie(reply, value, expiresIn);
        return { accessToken: value, expiresIn, absoluteExpiresAt: renewed.absolute_expires_at };
    });
    app.post('/auth/logout', { preHandler: authenticate }, async (req, reply) => { const c = (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith('sppg_session='))?.slice(13); const token = req.headers.authorization?.slice(7) || c || ''; await db.query('DELETE FROM sessions WHERE token_hash=$1', [(0, security_1.digest)(token)]); reply.header('Set-Cookie', 'sppg_session=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0'); return { revoked: true }; });
    app.get('/me', { preHandler: authenticate }, async (req) => ({ id: req.user.id, role: req.user.role, institution: req.user.institution, scope: req.user.scope, account: req.user.account }));
    app.post('/documents', { preHandler: authenticate, schema: { body: { type: 'object', additionalProperties: false, required: ['distributionId', 'content'], properties: { distributionId: { type: 'string', pattern: '^0x[0-9a-fA-F]{64}$' }, content: { type: 'string', minLength: 1, maxLength: 1048576 } } } } }, async (req, reply) => {
        if (req.user.role !== 'SPPG')
            return reply.code(403).send({ error: { code: 'ROLE_FORBIDDEN' } });
        if (!chain)
            return reply.code(503).send({ error: { code: 'CHAIN_SCOPE_VALIDATION_UNAVAILABLE' } });
        const b = req.body, d = await chain.core.distributions(b.distributionId), q = await chain.core.procurements(d.procurementId);
        if (q.sppg !== req.user.scope)
            return reply.code(403).send({ error: { code: 'RESOURCE_SCOPE' } });
        const bytes = Buffer.from(b.content, 'utf8');
        if (bytes.length > 1048576)
            return reply.code(413).send({ error: { code: 'FILE_TOO_LARGE' } });
        const id = (0, security_1.digest)(bytes);
        if ('0x' + id !== d.evidenceDigest)
            return reply.code(409).send({ error: { code: 'DOCUMENT_BINDING' } });
        await (0, promises_1.mkdir)(root, { recursive: true });
        try {
            await (0, promises_1.writeFile)(node_path_1.default.join(root, id), bytes, { flag: 'wx' });
        }
        catch (e) {
            if (e.code !== 'EEXIST')
                throw e;
            if ((0, security_1.digest)(await (0, promises_1.readFile)(node_path_1.default.join(root, id))) !== id)
                throw Error('Stored document corrupted');
        }
        await db.query("INSERT INTO documents(id,owner_id,distribution_id,size,media_type) VALUES($1,$2,$3,$4,'text/plain') ON CONFLICT DO NOTHING", [id, req.user.id, b.distributionId, bytes.length]);
        await db.query('INSERT INTO document_bindings(document_id,owner_id,distribution_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [id, req.user.id, b.distributionId]);
        return { id, digest: '0x' + id, distributionId: b.distributionId };
    });
    app.get('/documents/:id', { preHandler: authenticate }, async (req, reply) => { const id = req.params.id; if (!/^[a-f0-9]{64}$/.test(id))
        return reply.code(400).send({ error: { code: 'INVALID_DIGEST' } }); const r = await db.query('SELECT d.* FROM documents d WHERE d.id=$1 AND ($3=$4 OR EXISTS(SELECT 1 FROM document_bindings b WHERE b.document_id=d.id AND b.owner_id=$2))', [id, req.user.id, req.user.role, 'AUDITOR']); if (!r.rowCount)
        return reply.code(404).send({ error: { code: 'NOT_FOUND' } }); let bytes; try {
        bytes = await (0, promises_1.readFile)(node_path_1.default.join(root, id));
    }
    catch {
        return reply.code(409).send({ error: { code: 'DOCUMENT_UNAVAILABLE' } });
    } if ((0, security_1.digest)(bytes) !== id)
        return reply.code(409).send({ error: { code: 'DOCUMENT_INTEGRITY_FAILURE' } }); return reply.type('text/plain').send(bytes); });
    app.get('/audit/events', { preHandler: authenticate }, async (req, reply) => { if (req.user.role !== 'AUDITOR' && req.user.role !== 'RESEARCH')
        return reply.code(403).send({ error: { code: 'ROLE_FORBIDDEN' } }); return { events: (await db.query('SELECT * FROM blockchain_events ORDER BY block_number DESC,log_index DESC LIMIT 100')).rows }; });
    app.get('/public/summary', async () => ({ project: 'SPPG-Chain', synthetic: true, availability: 'partial', businessStatistics: null }));
    if (chain) {
        (0, frontend_read_1.frontendRead)(app, db, chain, authenticate);
        (0, routes_1.businessRoutes)(app, db, chain, authenticate, root);
        (0, application_api_1.applicationApi)(app, db, chain, authenticate);
    }
    return app;
}
