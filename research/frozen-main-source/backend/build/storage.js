"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LocalDocumentStorage = void 0;
const promises_1 = require("node:fs/promises");
const node_path_1 = __importDefault(require("node:path"));
const security_1 = require("./security");
const chain_1 = require("./chain");
class LocalDocumentStorage {
    root;
    constructor(root) {
        this.root = root;
        this.root = node_path_1.default.resolve(root);
    }
    filename(id) { if (!/^[0-9a-f]{64}$/.test(id))
        (0, chain_1.fail)('INVALID_DOCUMENT_ID', 400); return node_path_1.default.join(this.root, id); }
    async get(id) { let bytes; try {
        bytes = await (0, promises_1.readFile)(this.filename(id));
    }
    catch (e) {
        if (e.statusCode)
            throw e;
        (0, chain_1.fail)('DOCUMENT_UNAVAILABLE', 409);
    } if ((0, security_1.digest)(bytes) !== id)
        (0, chain_1.fail)('DOCUMENT_INTEGRITY_FAILURE', 409); return bytes; }
    async put(bytes) { if (bytes.length < 1 || bytes.length > 1048576)
        (0, chain_1.fail)('FILE_SIZE', 413); const id = (0, security_1.digest)(bytes); await (0, promises_1.mkdir)(this.root, { recursive: true }); try {
        await (0, promises_1.writeFile)(this.filename(id), bytes, { flag: 'wx' });
    }
    catch (e) {
        if (e.code !== 'EEXIST')
            throw e;
        await this.get(id);
    } return id; }
}
exports.LocalDocumentStorage = LocalDocumentStorage;
