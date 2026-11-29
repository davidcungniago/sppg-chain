// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import "./SPPGCore.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice Original shared-validation individual/batch engine. No owner or arbitrary-root writer.
contract EvidenceAnchoring is SPPGCore, IAnchoring, ReentrancyGuard {
    uint32 public constant SCHEMA_VERSION = 2;
    uint256 public constant MAX_BATCH_SIZE = 30;
    bytes32 private constant LEAF_DOMAIN = keccak256("SPPG_CHAIN_EVIDENCE_LEAF_V2");
    bytes32 private constant NODE_DOMAIN = keccak256("SPPG_CHAIN_MERKLE_NODE_V2");
    bytes32 private constant ROOT_DOMAIN = keccak256("SPPG_CHAIN_BATCH_ROOT_V2");
    bytes32 private constant BATCH_DOMAIN = keccak256("SPPG_CHAIN_BATCH_ID_V2");
    bytes32 private constant TYPE_HASH = keccak256("EvidenceRecordV2(uint32 schemaVersion,bytes32 evidenceId,bytes32 procurementId,bytes32 distributionId,bytes32 sppgId,bytes32 schoolId,uint256 confirmedQuantity,bytes32 documentDigest,bytes32 dossierDigest,bytes32 schoolReceiptHash,bytes32 sppgApprovalId,bytes32 vendorApprovalId,bytes32 schoolApprovalId,bytes32 procurementApprovalId,uint64 distributionRevision,uint64 procurementVersion,uint64 policyVersion,uint64 observedAt,uint64 signedAt,address signer,uint64 accountEpoch,uint256 nonce,uint64 expiry,uint8 evidenceType)");

    struct EvidenceRecordV2 {
        uint32 schemaVersion;
        bytes32 evidenceId;
        bytes32 procurementId;
        bytes32 distributionId;
        bytes32 sppgId;
        bytes32 schoolId;
        uint256 confirmedQuantity;
        bytes32 documentDigest;
        bytes32 dossierDigest;
        bytes32 schoolReceiptHash;
        bytes32 sppgApprovalId;
        bytes32 vendorApprovalId;
        bytes32 schoolApprovalId;
        bytes32 procurementApprovalId;
        uint64 distributionRevision;
        uint64 procurementVersion;
        uint64 policyVersion;
        uint64 observedAt;
        uint64 signedAt;
        address signer;
        uint64 accountEpoch;
        uint256 nonce;
        uint64 expiry;
        uint8 evidenceType;
    }
    struct Anchor { bytes32 leaf; bytes32 batchId; uint32 index; uint8 method; }
    struct Batch { bytes32 root; uint32 count; uint32 schemaVersion; address submitter; uint64 anchoredAt; }
    mapping(bytes32 => Anchor) public anchoredRecords;
    mapping(bytes32 => Batch) public batches;
    mapping(address => uint256) public batchNonces;
    event IndividualAnchored(bytes32 indexed evidenceId, bytes32 indexed distributionId, bytes32 leaf, uint32 schemaVersion);
    event BatchRecordAnchored(bytes32 indexed batchId, bytes32 indexed evidenceId, bytes32 indexed distributionId, bytes32 leaf, uint32 index);
    event BatchAnchored(bytes32 indexed batchId, bytes32 root, uint32 count, uint32 schemaVersion, address indexed submitter);

    constructor(IRegistry r, IWorkflow w) SPPGCore(r,w) {}

    function canonicalStructHash(EvidenceRecordV2 calldata r) public pure returns(bytes32) {
        return keccak256(abi.encode(TYPE_HASH,r));
    }
    function canonicalLeaf(EvidenceRecordV2 calldata r) public view returns(bytes32) {
        return keccak256(abi.encode(LEAF_DOMAIN,block.chainid,address(this),canonicalStructHash(r)));
    }
    function _legacyState(EvidenceRecordV2 calldata r) private pure returns(EvidenceRecord memory) {
        return EvidenceRecord(1,r.evidenceId,r.procurementId,r.distributionId,r.schoolId,r.documentDigest,r.dossierDigest,r.distributionRevision,r.policyVersion,r.signer,r.accountEpoch,r.nonce,r.expiry);
    }
    function validateEvidenceV2(EvidenceRecordV2 calldata r, bytes calldata signature) public view returns(bytes32) {
        require(r.schemaVersion==SCHEMA_VERSION && r.evidenceType==1,"schema/type");
        _validateEvidenceState(_legacyState(r));
        Procurement memory q=procurements[r.procurementId];
        Distribution memory d=distributions[r.distributionId];
        require(r.sppgId==q.sppg && r.confirmedQuantity==d.quantity && r.procurementVersion==q.version,"record context");
        require(r.schoolReceiptHash!=0 && r.schoolReceiptHash==receiptHashes[r.distributionId],"receipt reference");
        require(r.sppgApprovalId!=0 && r.sppgApprovalId==registry.registrationRequests(q.sppg)
            && r.vendorApprovalId!=0 && r.vendorApprovalId==registry.registrationRequests(q.vendor)
            && r.schoolApprovalId!=0 && r.schoolApprovalId==registry.registrationRequests(d.schoolId)
            && r.procurementApprovalId!=0 && r.procurementApprovalId==procurementApprovalRequests[r.procurementId],"approval references");
        require(r.observedAt>0 && r.observedAt<=receiptConfirmedAt[r.distributionId]
            && r.signedAt>=receiptConfirmedAt[r.distributionId] && r.signedAt<=block.timestamp
            && r.expiry>=r.signedAt && uint256(r.expiry)<=uint256(r.signedAt)+30 days,"timestamp context");
        require(ECDSA.recover(_hashTypedDataV4(canonicalStructHash(r)),signature)==r.signer,"evidence signature");
        return canonicalLeaf(r);
    }
    // Identical per-record production path for both methods, including the global nonce/ID store.
    function _accept(EvidenceRecordV2 calldata r, bytes calldata signature) private returns(bytes32 leaf) {
        registry.requireRole(msg.sender,Policy.RELAYER,0);
        leaf=validateEvidenceV2(r,signature);
        _consumeValidated(_legacyState(r),leaf);
    }
    function anchorIndividual(EvidenceRecordV2 calldata r, bytes calldata signature) external nonReentrant {
        bytes32 leaf=_accept(r,signature);
        anchoredRecords[r.evidenceId]=Anchor(leaf,0,0,1);
        emit IndividualAnchored(r.evidenceId,r.distributionId,leaf,SCHEMA_VERSION);
    }
    function nextBatchId(address submitter) public view returns(bytes32) {
        return keccak256(abi.encode(BATCH_DOMAIN,block.chainid,address(this),submitter,batchNonces[submitter],SCHEMA_VERSION));
    }
    function anchorBatch(bytes32 batchId, EvidenceRecordV2[] calldata records, bytes[] calldata signatures) external nonReentrant {
        registry.requireRole(msg.sender,Policy.RELAYER,0);
        uint256 count=records.length;
        require(count>0 && count<=MAX_BATCH_SIZE && signatures.length==count,"batch size");
        require(batchId!=0 && batchId==nextBatchId(msg.sender) && batches[batchId].count==0,"batch identifier");
        batchNonces[msg.sender]++;
        bytes32[] memory leaves=new bytes32[](count);
        for(uint256 i;i<count;i++) {
            leaves[i]=_accept(records[i],signatures[i]);
            anchoredRecords[records[i].evidenceId]=Anchor(leaves[i],batchId,uint32(i),2);
            emit BatchRecordAnchored(batchId,records[i].evidenceId,records[i].distributionId,leaves[i],uint32(i));
        }
        bytes32 root=_boundRoot(batchId,count,_treeRoot(leaves));
        batches[batchId]=Batch(root,uint32(count),SCHEMA_VERSION,msg.sender,uint64(block.timestamp));
        emit BatchAnchored(batchId,root,uint32(count),SCHEMA_VERSION,msg.sender);
    }
    function _parent(bytes32 left,bytes32 right) private pure returns(bytes32) {
        return keccak256(abi.encode(NODE_DOMAIN,left,right));
    }
    function _treeRoot(bytes32[] memory layer) private pure returns(bytes32) {
        uint256 count=layer.length;
        while(count>1) {
            for(uint256 i;i<count;i+=2)layer[i/2]=_parent(layer[i],i+1<count?layer[i+1]:layer[i]);
            count=(count+1)/2;
        }
        return layer[0];
    }
    function _boundRoot(bytes32 batchId,uint256 count,bytes32 tree) private view returns(bytes32) {
        return keccak256(abi.encode(ROOT_DOMAIN,block.chainid,address(this),batchId,count,tree));
    }
    function verifyBatchProof(bytes32 evidenceId,bytes32 leaf,bytes32 batchId,uint256 index,bytes32[] calldata proof) external view returns(bool) {
        Batch memory b=batches[batchId];Anchor memory a=anchoredRecords[evidenceId];
        if(b.count==0 || index>=b.count || a.method!=2 || a.batchId!=batchId || a.index!=index || a.leaf!=leaf)return false;
        bytes32 node=leaf;uint256 width=b.count;uint256 cursor=index;uint256 level;
        while(width>1) {
            if(level>=proof.length)return false;
            bytes32 sibling=proof[level++];
            if(cursor%2==0) {
                if(cursor+1>=width && sibling!=node)return false;
                node=_parent(node,sibling);
            } else node=_parent(sibling,node);
            cursor/=2;width=(width+1)/2;
        }
        return level==proof.length && _boundRoot(batchId,b.count,node)==b.root;
    }
    function isAnchored(address coreAddress,bytes32 evidenceId,bytes32 leaf) external view returns(bool) {
        Anchor memory a=anchoredRecords[evidenceId];
        return coreAddress==address(this) && leaf!=0 && a.leaf==leaf && (a.method==1 || (a.method==2 && batches[a.batchId].count>a.index));
    }
}
