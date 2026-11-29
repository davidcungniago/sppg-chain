"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.token = void 0;
exports.digest = digest;
exports.passwordHash = passwordHash;
exports.passwordValid = passwordValid;
const node_crypto_1 = require("node:crypto");
function digest(value) { return (0, node_crypto_1.createHash)('sha256').update(value).digest('hex'); }
function passwordHash(password) { if (password.length < 12 || password.length > 128)
    throw Error('Password length'); const salt = (0, node_crypto_1.randomBytes)(16).toString('hex'); return salt + ':' + (0, node_crypto_1.scryptSync)(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex'); }
function passwordValid(password, stored) { if (password.length > 128)
    return false; const [salt, hex] = stored.split(':'); if (!salt || !hex || hex.length !== 128)
    return false; const expected = Buffer.from(hex, 'hex'), actual = (0, node_crypto_1.scryptSync)(password, salt, 64, { N: 16384, r: 8, p: 1 }); return (0, node_crypto_1.timingSafeEqual)(expected, actual); }
const token = () => (0, node_crypto_1.randomBytes)(32).toString('base64url');
exports.token = token;
