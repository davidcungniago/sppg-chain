"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const rpc_auth_1 = require("./rpc-auth");
const node_fs_1 = require("node:fs");
const batch_worker_1 = require("./batch-worker");
const pg_1 = require("pg");
const ethers_1 = require("ethers");
const node_path_1 = __importDefault(require("node:path"));
const app_1 = require("./app");
const chain_1 = require("./chain");
const url = process.env.SPPG_DATABASE_URL;
if (!url)
    throw Error('SPPG_DATABASE_URL required');
const port = Number(process.env.SPPG_API_PORT || 3105);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
    throw Error('Invalid port');
const rpc = process.env.SPPG_RPC_URL || 'http://127.0.0.1:18545';
if (!/^http:\/\/127\.0\.0\.1:[0-9]+\/?$/.test(rpc) && !rpc.startsWith('https://'))
    throw Error('RPC requires loopback or TLS');
if (!process.env.SPPG_RELAYER_ADDRESS)
    throw Error('Application relayer address required');
const signingKey = process.env.SPPG_RPC_SIGNING_KEY_FILE ? (0, node_fs_1.readFileSync)(process.env.SPPG_RPC_SIGNING_KEY_FILE, 'utf8') : undefined;
const request = (0, rpc_auth_1.renewableRpcRequest)(rpc, { staticToken: process.env.SPPG_RPC_JWT, signingKey, onRenew: event => console.log(JSON.stringify(event)) });
const provider = new ethers_1.JsonRpcProvider(request);
provider.pollingInterval = 500;
const db = new pg_1.Pool({ connectionString: url, max: 3, connectionTimeoutMillis: 3000, statement_timeout: 15000 });
// Idle connections can fail independently of a request during PostgreSQL restart.
// Keep the process available to return503 and let the pool reconnect;never log credentials/client objects.
db.on('error', (error) => console.error(JSON.stringify({ level: 'error', event: 'DATABASE_POOL_CONNECTION_LOST', code: error.code || 'CONNECTION_LOST' })));
const chain = new chain_1.ChainService(db, provider, process.cwd(), process.env.SPPG_MANIFEST || node_path_1.default.resolve('../phase-4-report/evidence/deployment-manifest.json'), process.env.SPPG_RELAYER_ADDRESS);
if (process.env.SPPG_RELAYER_PRIVATE_KEY) {
    chain.relayerWallet = new ethers_1.Wallet(process.env.SPPG_RELAYER_PRIVATE_KEY);
    if (chain.relayerWallet.address.toLowerCase() !== chain.relayer.toLowerCase())
        throw Error('Relayer wallet mismatch');
}
chain.experimentId = process.env.SPPG_EXPERIMENT_ID || undefined;
const app = (0, app_1.createApp)(db, process.env.SPPG_DOCUMENT_ROOT || 'backend/data/documents', chain);
let timer;
let busy = false;
async function stop() { clearInterval(timer); await app.close(); await db.end(); provider.destroy(); }
process.once('SIGINT', () => void stop());
process.once('SIGTERM', () => void stop());
(async () => { let startupStage = 'database'; try {
    await db.query('SELECT 1');
    if (chain.experimentId) {
        const e = await db.query('SELECT id FROM experiments WHERE id=$1', [chain.experimentId]);
        if (!e.rowCount)
            throw Error('Unknown experiment');
    }
    startupStage = 'chain-verification';
    await chain.verify();
    startupStage = 'application-relayer';
    const consensus = JSON.parse((0, node_fs_1.readFileSync)('network/deployment-manifest.json', 'utf8')).validators;
    if (consensus.some((v) => v.address.toLowerCase() === chain.relayer.toLowerCase()))
        throw Error('Validator identity cannot be application relayer');
    const relayerAccount = await chain.registry.account(chain.relayer);
    if (!relayerAccount[3] || Number(relayerAccount[0]) !== 0 || (relayerAccount[2] & 64n) === 0n)
        throw Error('Relayer must be active and non-institutional');
    startupStage = 'reconciliation';
    await chain.reconcile();
    startupStage = 'listen';
    await app.listen({ host: '127.0.0.1', port });
    timer = setInterval(async () => { if (busy)
        return; busy = true; try {
        await chain.reconcile();
        if (process.env.SPPG_AUTO_FLUSH === 'true')
            await (0, batch_worker_1.flushReadyBatches)(db, chain);
    }
    catch {
        app.log.error('Reconciliation failed; checkpoint retained');
    }
    finally {
        busy = false;
    } }, 10000);
}
catch (error) {
    console.error(JSON.stringify({ event: 'BACKEND_STARTUP_FAILED', stage: startupStage, errorCode: error.code || 'UNCLASSIFIED', errorName: error.name, nestedRpcCode: typeof error.info?.error?.code === 'number' ? error.info.error.code : null }));
    process.exitCode = 1;
    await stop();
} })();
