"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.parent = exports.fileDigest = exports.domain = exports.types = exports.fields = void 0;
exports.canonicalRecord = canonicalRecord;
exports.canonicalBytes = canonicalBytes;
exports.structHash = structHash;
exports.typedDigest = typedDigest;
exports.leaf = leaf;
exports.tree = tree;
exports.boundRoot = boundRoot;
exports.batchIdentifier = batchIdentifier;
exports.verifyProof = verifyProof;
exports.verifyBundle = verifyBundle;
exports.verifyOnChain = verifyOnChain;
const ethers_1 = require("ethers");
const evidence_v2_json_1 = __importDefault(require("../spec/evidence-v2.json"));
exports.fields = evidence_v2_json_1.default.fields;
exports.types = { EvidenceRecordV2: exports.fields.map(([name, type]) => ({ name, type })) };
const coder = ethers_1.AbiCoder.defaultAbiCoder();
const hash = (t, v) => (0, ethers_1.keccak256)(coder.encode(t, v));
function canonicalRecord(record) {
    if (Object.keys(record).length !== exports.fields.length || Object.keys(record).some(k => !exports.fields.some(([n]) => n === k)))
        throw Error('Exact evidence fields required');
    const out = {};
    for (const [name, type] of exports.fields) {
        const value = record[name];
        if (value === undefined)
            throw Error('Missing ' + name);
        if (type === 'bytes32') {
            if (typeof value !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(value))
                throw Error('bytes32 ' + name);
            out[name] = value.toLowerCase();
        }
        else if (type === 'address')
            out[name] = (0, ethers_1.getAddress)(String(value));
        else {
            if (typeof value === 'number' && !Number.isSafeInteger(value))
                throw Error('Unsafe integer');
            if (!/^(0|[1-9][0-9]*)$/.test(String(value)))
                throw Error('Unsigned decimal integer');
            const n = BigInt(value), bits = Number(type.slice(4));
            if (n >= (1n << BigInt(bits)))
                throw Error('Integer overflow');
            out[name] = String(n);
        }
    }
    if (out.schemaVersion !== '2' || out.evidenceType !== '1')
        throw Error('Unsupported schema/type');
    return out;
}
const domain = (chainId, core) => ({ name: 'SPPG Evidence', version: '1', chainId, verifyingContract: (0, ethers_1.getAddress)(core) });
exports.domain = domain;
function canonicalBytes(record) { const r = canonicalRecord(record); return coder.encode(exports.fields.map(x => x[1]), exports.fields.map(([n]) => r[n])); }
function structHash(record) { return ethers_1.TypedDataEncoder.hashStruct('EvidenceRecordV2', exports.types, canonicalRecord(record)); }
function typedDigest(record, chainId, core) { return ethers_1.TypedDataEncoder.hash((0, exports.domain)(chainId, core), exports.types, canonicalRecord(record)); }
function leaf(record, chainId, core) { return hash(['bytes32', 'uint256', 'address', 'bytes32'], [(0, ethers_1.id)(evidence_v2_json_1.default.leafDomain), chainId, core, structHash(record)]); }
const fileDigest = (bytes) => (0, ethers_1.sha256)(bytes);
exports.fileDigest = fileDigest;
const parent = (left, right) => hash(['bytes32', 'bytes32', 'bytes32'], [(0, ethers_1.id)(evidence_v2_json_1.default.nodeDomain), left, right]);
exports.parent = parent;
function tree(leaves) {
    if (!leaves.length || leaves.length > 30 || new Set(leaves.map(x => x.toLowerCase())).size !== leaves.length)
        throw Error('Invalid/duplicate leaves');
    const levels = [leaves.slice()];
    while (levels.at(-1).length > 1) {
        const old = levels.at(-1), next = [];
        for (let i = 0; i < old.length; i += 2)
            next.push((0, exports.parent)(old[i], old[i + 1] ?? old[i]));
        levels.push(next);
    }
    return { root: levels.at(-1)[0], proofs: leaves.map((_, index) => { const proof = []; for (let i = 0; i < levels.length - 1; i++) {
            proof.push(levels[i][index ^ 1] ?? levels[i][index]);
            index = Math.floor(index / 2);
        } return proof; }) };
}
function boundRoot(treeRoot, batchId, count, chainId, core) {
    return hash(['bytes32', 'uint256', 'address', 'bytes32', 'uint256', 'bytes32'], [(0, ethers_1.id)(evidence_v2_json_1.default.rootDomain), chainId, core, batchId, count, treeRoot]);
}
function batchIdentifier(chainId, core, submitter, nonce) {
    return hash(['bytes32', 'uint256', 'address', 'address', 'uint256', 'uint32'], [(0, ethers_1.id)(evidence_v2_json_1.default.batchIdDomain), chainId, core, submitter, nonce, 2]);
}
function verifyProof(node, proof, index, count, root, batchId, chainId, core) {
    if (!Number.isInteger(index) || !Number.isInteger(count) || index < 0 || count < 1 || count > 30 || index >= count)
        return false;
    let level = 0, width = count;
    while (width > 1) {
        if (level >= proof.length)
            return false;
        const sibling = proof[level++];
        if (index % 2 === 0) {
            if (index + 1 >= width && sibling !== node)
                return false;
            node = (0, exports.parent)(node, sibling);
        }
        else
            node = (0, exports.parent)(sibling, node);
        index = Math.floor(index / 2);
        width = Math.ceil(width / 2);
    }
    return level === proof.length && boundRoot(node, batchId, count, chainId, core) === root;
}
function verifyBundle(bundle, document) {
    const r = canonicalRecord(bundle.record), computed = leaf(r, bundle.chainId, bundle.coreAddress);
    if (computed !== bundle.leaf)
        throw Error('Altered evidence/leaf');
    if ((0, ethers_1.getAddress)((0, ethers_1.verifyTypedData)((0, exports.domain)(bundle.chainId, bundle.coreAddress), exports.types, r, bundle.signature)) !== (0, ethers_1.getAddress)(r.signer))
        throw Error('Evidence signature');
    if (document && (0, exports.fileDigest)(document) !== r.documentDigest)
        throw Error('Document digest');
    if (bundle.method === 'individual') {
        if (bundle.batchId !== '0x' + '00'.repeat(32) || bundle.leafIndex !== 0 || bundle.recordCount !== 1 || bundle.proof.length || bundle.expectedRoot !== computed)
            throw Error('Individual metadata');
    }
    else if (bundle.method !== 'batch' || !verifyProof(computed, bundle.proof, bundle.leafIndex, bundle.recordCount, bundle.expectedRoot, bundle.batchId, bundle.chainId, bundle.coreAddress))
        throw Error('Merkle inclusion');
    return { valid: true, documentChecked: !!document, realWorldTruth: false };
}
async function verifyOnChain(bundle, trust, provider, document) {
    const local = verifyBundle(bundle, document), network = await provider.getNetwork();
    if (network.chainId !== BigInt(trust.chainId) || BigInt(bundle.chainId) !== network.chainId || (0, ethers_1.getAddress)(bundle.coreAddress) !== (0, ethers_1.getAddress)(trust.coreAddress))
        throw Error('Wrong network/contract');
    const blockTag = await provider.getBlockNumber(), code = await provider.getCode(trust.coreAddress, blockTag);
    if (code === '0x' || (0, ethers_1.keccak256)(code) !== trust.runtimeCodeHash)
        throw Error('Untrusted runtime code');
    const core = new ethers_1.Contract(trust.coreAddress, [
        'function anchoredRecords(bytes32) view returns(bytes32 leaf,bytes32 batchId,uint32 index,uint8 method)',
        'function batches(bytes32) view returns(bytes32 root,uint32 count,uint32 schemaVersion,address submitter,uint64 anchoredAt)',
        'function isAnchored(address,bytes32,bytes32) view returns(bool)'
    ], provider);
    const a = await core.anchoredRecords(bundle.record.evidenceId, { blockTag });
    if (a.leaf !== bundle.leaf || a.batchId !== bundle.batchId || a.index !== BigInt(bundle.leafIndex) || a.method !== BigInt(bundle.method === 'batch' ? 2 : 1))
        throw Error('On-chain record mismatch');
    if (bundle.method === 'batch') {
        const b = await core.batches(bundle.batchId, { blockTag });
        if (b.root !== bundle.expectedRoot || b.count !== BigInt(bundle.recordCount) || b.schemaVersion !== 2n)
            throw Error('On-chain batch mismatch');
    }
    if (!await core.isAnchored(trust.coreAddress, bundle.record.evidenceId, bundle.leaf, { blockTag }))
        throw Error('Not anchored');
    return { ...local, authenticOnChainCommitment: true, verifiedBlock: blockTag, chainId: String(network.chainId), coreAddress: trust.coreAddress };
}
