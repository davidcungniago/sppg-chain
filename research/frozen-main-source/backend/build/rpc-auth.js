"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.laboratoryRpcPermissions = void 0;
exports.renewableRpcRequest = renewableRpcRequest;
const node_crypto_1 = require("node:crypto");
const ethers_1 = require("ethers");
// RPC transport authentication is separate from all Ethereum/institution signatures.
exports.laboratoryRpcPermissions = ['eth:*', 'net:*', 'web3:*', 'rpc:modules', 'qbft:getValidatorsByBlockNumber', 'qbft:getValidatorsByBlockHash'];
function renewableRpcRequest(url, options) {
    if (Boolean(options.staticToken) === Boolean(options.signingKey))
        throw Error('Exactly one RPC authentication source required');
    const ttl = options.ttlSeconds ?? 3600, margin = options.refreshBeforeSeconds ?? 60;
    if (!Number.isInteger(ttl) || ttl < 2 || ttl > 3600 || !Number.isInteger(margin) || margin < 1 || margin >= ttl)
        throw Error('Invalid RPC token lifetime');
    let key, cached;
    if (options.signingKey) {
        key = (0, node_crypto_1.createPrivateKey)(options.signingKey);
        if (key.asymmetricKeyType !== 'rsa' || (key.asymmetricKeyDetails?.modulusLength ?? 0) < 2048)
            throw Error('RPC requires RSA key of at least2048bits');
    }
    const request = new ethers_1.FetchRequest(url);
    request.preflightFunc = async (req) => {
        const now = Math.floor(Date.now() / 1000);
        if (key) {
            if (!cached || cached.expiresAt - now <= margin) {
                const issuedAt = now, expiresAt = now + ttl, head = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url'), body = Buffer.from(JSON.stringify({ sub: 'phase2-lab', iat: issuedAt, exp: expiresAt, permissions: exports.laboratoryRpcPermissions })).toString('base64url'), data = head + '.' + body;
                cached = { value: data + '.' + (0, node_crypto_1.sign)('RSA-SHA256', Buffer.from(data), key).toString('base64url'), expiresAt };
                options.onRenew?.({ event: 'RPC_TOKEN_RENEWED', issuedAt, expiresAt });
            }
            req.setHeader('Authorization', 'Bearer ' + cached.value);
        }
        else {
            let exp;
            try {
                const parts = options.staticToken.split('.');
                if (parts.length !== 3 || JSON.parse(Buffer.from(parts[0], 'base64url').toString()).alg !== 'RS256')
                    throw Error();
                exp = JSON.parse(Buffer.from(parts[1], 'base64url').toString()).exp;
            }
            catch {
                throw Object.assign(Error('Invalid static RPC token'), { code: 'RPC_AUTH_INVALID' });
            }
            if (!Number.isInteger(exp) || exp <= now)
                throw Object.assign(Error('Static RPC token expired;no fallback'), { code: 'RPC_AUTH_EXPIRED' });
            req.setHeader('Authorization', 'Bearer ' + options.staticToken);
        }
        return req;
    };
    return request;
}
