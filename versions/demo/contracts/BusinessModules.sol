// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "./Policy.sol";

abstract contract ProcurementRegistry {
    struct Procurement { bytes32 sppg; bytes32 vendor; uint256 quantity; uint256 unitPrice; uint256 allocated; uint64 version; bytes32 documentDigest; }
    struct Budget { uint256 allocated; uint256 reserved; uint256 spent; }
    IRegistry public immutable registry;
    IWorkflow public immutable workflow;
    mapping(bytes32=>Procurement) public procurements;
    mapping(bytes32=>mapping(uint64=>bytes32)) public procurementVersions;
    mapping(bytes32=>Budget) public budgets;
    mapping(bytes32=>bytes32) public procurementApprovalRequests;
    event BudgetAllocated(bytes32 indexed sppg,uint256 amount,bytes32 requestId);
    event ProcurementRecorded(bytes32 indexed id,bytes32 indexed sppg,bytes32 indexed vendor,uint256 quantity,uint256 unitPrice,bytes32 documentDigest,uint64 version,bytes32 requestId);
    constructor(IRegistry r,IWorkflow w){require(address(w.registry())==address(r),"registry mismatch");registry=r;workflow=w;}
    function allocateBudget(bytes32 sppg,uint256 amount,bytes32 requestId) external {
        registry.requireRole(msg.sender,Policy.RELAYER|Policy.MANAGER,0);registry.requireEntity(sppg,1);require(amount>0,"zero budget");
        workflow.consume(requestId,Policy.BUDGET,sppg,keccak256(abi.encode(sppg,amount)));
        budgets[sppg].allocated+=amount;emit BudgetAllocated(sppg,amount,requestId);
    }
    function createProcurement(bytes32 id,bytes32 sppg,bytes32 vendor,uint256 quantity,uint256 unitPrice,bytes32 digest,bytes32 requestId) external {
        registry.requireRole(msg.sender,Policy.SPPG,sppg);registry.requireEntity(sppg,1);registry.requireEntity(vendor,2);
        require(id!=0&&procurements[id].version==0,"duplicate procurement");require(quantity>0&&unitPrice>0&&digest!=0,"invalid procurement");
        bytes32 payload=keccak256(abi.encode(id,sppg,vendor,quantity,unitPrice,digest,uint64(1)));
        workflow.consume(requestId,Policy.PROCUREMENT,id,payload);_reserve(sppg,0,quantity*unitPrice);
        procurements[id]=Procurement(sppg,vendor,quantity,unitPrice,0,1,digest);procurementVersions[id][1]=payload;procurementApprovalRequests[id]=requestId;
        emit ProcurementRecorded(id,sppg,vendor,quantity,unitPrice,digest,1,requestId);
    }
    function correctProcurement(bytes32 id,uint256 quantity,uint256 unitPrice,bytes32 digest,bytes32 requestId) external {
        Procurement storage q=procurements[id];registry.requireRole(msg.sender,Policy.SPPG,q.sppg);_activeProcurement(id);
        require(q.allocated==0,"already distributed");require(quantity>0&&unitPrice>0&&digest!=0,"invalid procurement");
        uint64 version=q.version+1;bytes32 payload=keccak256(abi.encode(id,q.sppg,q.vendor,quantity,unitPrice,digest,version));
        workflow.consume(requestId,Policy.CORRECTION,id,payload);_reserve(q.sppg,q.quantity*q.unitPrice,quantity*unitPrice);
        q.quantity=quantity;q.unitPrice=unitPrice;q.documentDigest=digest;q.version=version;procurementVersions[id][version]=payload;procurementApprovalRequests[id]=requestId;
        emit ProcurementRecorded(id,q.sppg,q.vendor,quantity,unitPrice,digest,version,requestId);
    }
    function _reserve(bytes32 sppg,uint256 oldAmount,uint256 newAmount) private {
        Budget storage b=budgets[sppg];require(b.allocated-b.spent-b.reserved+oldAmount>=newAmount,"insufficient budget");
        b.reserved=b.reserved-oldAmount+newAmount;
    }
    function _activeProcurement(bytes32 id) internal view {Procurement memory q=procurements[id];require(q.version>0,"unknown procurement");registry.requireEntity(q.sppg,1);registry.requireEntity(q.vendor,2);}
}

abstract contract DistributionRegistry is ProcurementRegistry {
    enum DistributionState { None, Recorded, Confirmed, Rejected, Disputed, Settled }
    struct Distribution { bytes32 procurementId; bytes32 schoolId; uint256 quantity; bytes32 evidenceDigest; uint64 revision; DistributionState state; }
    mapping(bytes32=>Distribution) public distributions;
    event DistributionRecorded(bytes32 indexed id,bytes32 indexed procurementId,bytes32 indexed schoolId,uint256 quantity,bytes32 evidenceDigest,uint64 revision);
    event DistributionDisputed(bytes32 indexed id,address indexed actor,bytes32 reason);
    event DistributionReopened(bytes32 indexed id,uint64 revision,bytes32 evidenceDigest,bytes32 requestId);
    function createDistribution(bytes32 id,bytes32 procurementId,bytes32 schoolId,uint256 quantity,bytes32 digest) external {
        _activeProcurement(procurementId);Procurement storage q=procurements[procurementId];registry.requireRole(msg.sender,Policy.SPPG,q.sppg);registry.requireEntity(schoolId,3);
        require(id!=0&&distributions[id].state==DistributionState.None,"duplicate distribution");
        require(quantity>0&&quantity<=q.quantity-q.allocated&&digest!=0,"invalid distribution");
        q.allocated+=quantity;distributions[id]=Distribution(procurementId,schoolId,quantity,digest,1,DistributionState.Recorded);
        emit DistributionRecorded(id,procurementId,schoolId,quantity,digest,1);
    }
    function dispute(bytes32 id,bytes32 reason) external {
        Distribution storage d=distributions[id];require(d.state!=DistributionState.None&&d.state!=DistributionState.Settled,"invalid dispute");
        (,,uint256 roles,bool active,)=registry.account(msg.sender);require(active,"role inactive");
        require((roles&Policy.AUDITOR)==0,"observer read only");
        if((roles&Policy.INVESTIGATOR)==0){if((roles&Policy.SCHOOL)!=0)registry.requireRole(msg.sender,Policy.SCHOOL,d.schoolId);else registry.requireRole(msg.sender,Policy.SPPG,procurements[d.procurementId].sppg);}
        d.state=DistributionState.Disputed;emit DistributionDisputed(id,msg.sender,reason);
    }
    function reopenDistribution(bytes32 id,bytes32 digest,bytes32 requestId) external {
        registry.requireRole(msg.sender,Policy.RELAYER|Policy.MANAGER,0);Distribution storage d=distributions[id];
        require(d.state==DistributionState.Disputed||d.state==DistributionState.Rejected,"not held");require(digest!=0,"missing digest");
        workflow.consume(requestId,Policy.CORRECTION,id,keccak256(abi.encode(id,digest,d.revision+1)));
        d.revision++;d.evidenceDigest=digest;d.state=DistributionState.Recorded;
        _onReopen(id);
        emit DistributionReopened(id,d.revision,digest,requestId);
    }
    function _onReopen(bytes32) internal virtual {}
}

abstract contract SchoolReceipt is DistributionRegistry,EIP712 {
    struct Receipt { bytes32 distributionId; bytes32 schoolId; uint256 quantity; bytes32 evidenceDigest; uint64 revision; bool accepted; address signer; uint64 accountEpoch; uint256 nonce; uint64 expiry; }
    mapping(address=>uint256) public receiptNonces;
    mapping(bytes32=>bytes32) public receiptHashes;
    mapping(bytes32=>address) public receiptSigners;
    mapping(bytes32=>uint64) public receiptEpochs;
    mapping(bytes32=>uint64) public receiptConfirmedAt;
    bytes32 private constant RECEIPT_TYPE=keccak256("Receipt(bytes32 distributionId,bytes32 schoolId,uint256 quantity,bytes32 evidenceDigest,uint64 revision,bool accepted,address signer,uint64 accountEpoch,uint256 nonce,uint64 expiry)");
    event ReceiptSubmitted(bytes32 indexed distributionId,bytes32 indexed schoolId,address indexed signer,uint256 quantity,bytes32 evidenceDigest,uint64 revision,bool accepted,DistributionState resultingState,bytes32 receiptHash);
    function receiptStructHash(Receipt calldata r) public pure returns(bytes32){return keccak256(abi.encode(RECEIPT_TYPE,r));}
    function submitReceipt(Receipt calldata r,bytes calldata signature) external {
        registry.requireRole(msg.sender,Policy.RELAYER|Policy.SCHOOL,0);
        Distribution storage d=distributions[r.distributionId];require(d.state==DistributionState.Recorded,"receipt state");
        _activeProcurement(d.procurementId);registry.requireEntity(d.schoolId,3);registry.requireRole(r.signer,Policy.SCHOOL,d.schoolId);
        (,,,,uint64 epoch)=registry.account(r.signer);require(r.schoolId==d.schoolId&&r.revision==d.revision&&epoch==r.accountEpoch,"receipt binding");
        require(r.expiry>=block.timestamp&&r.evidenceDigest!=0,"receipt expired/digest");require(r.nonce==receiptNonces[r.signer]++,"receipt replay");
        bytes32 h=_hashTypedDataV4(receiptStructHash(r));require(ECDSA.recover(h,signature)==r.signer,"receipt signature");
        if(!r.accepted)d.state=DistributionState.Rejected;
        else if(r.quantity!=d.quantity||r.evidenceDigest!=d.evidenceDigest)d.state=DistributionState.Disputed;
        else d.state=DistributionState.Confirmed;
        receiptHashes[r.distributionId]=h;
        receiptSigners[r.distributionId]=r.signer;receiptEpochs[r.distributionId]=r.accountEpoch;receiptConfirmedAt[r.distributionId]=uint64(block.timestamp);
        emit ReceiptSubmitted(r.distributionId,r.schoolId,r.signer,r.quantity,r.evidenceDigest,r.revision,r.accepted,d.state,h);
    }
}

abstract contract EvidenceEligibility is SchoolReceipt {
    function _onReopen(bytes32 id) internal override {delete distributionEvidence[id];}
    struct EvidenceRecord { uint32 schemaVersion; bytes32 evidenceId; bytes32 procurementId; bytes32 distributionId; bytes32 schoolId; bytes32 documentDigest; bytes32 dossierDigest; uint64 distributionRevision; uint64 policyVersion; address signer; uint64 accountEpoch; uint256 nonce; uint64 expiry; }
    struct Consumed { bytes32 leaf; bytes32 distributionId; uint64 revision; address signer; uint64 epoch; }
    mapping(address=>uint256) public evidenceNonces;
    mapping(bytes32=>Consumed) public consumedEvidence;
    mapping(bytes32=>bytes32) public distributionEvidence;
    bytes32 private constant EVIDENCE_TYPE=keccak256("EvidenceRecord(uint32 schemaVersion,bytes32 evidenceId,bytes32 procurementId,bytes32 distributionId,bytes32 schoolId,bytes32 documentDigest,bytes32 dossierDigest,uint64 distributionRevision,uint64 policyVersion,address signer,uint64 accountEpoch,uint256 nonce,uint64 expiry)");
    event EvidenceConsumed(bytes32 indexed evidenceId,bytes32 indexed distributionId,bytes32 leaf,address signer,uint64 revision);
    function evidenceStructHash(EvidenceRecord calldata r) public pure returns(bytes32){return keccak256(abi.encode(EVIDENCE_TYPE,r));}
    function evidenceLeaf(EvidenceRecord calldata r) public view returns(bytes32){return keccak256(abi.encodePacked(keccak256(abi.encode(block.chainid,address(this),evidenceStructHash(r)))));}
    function validateEvidence(EvidenceRecord calldata r,bytes calldata signature) public view returns(bytes32) {
        _validateEvidenceState(r);
        require(ECDSA.recover(_hashTypedDataV4(evidenceStructHash(r)),signature)==r.signer,"evidence signature");
        return evidenceLeaf(r);
    }
    function _validateEvidenceState(EvidenceRecord memory r) internal view {
        require(r.schemaVersion==1&&r.evidenceId!=0&&r.documentDigest!=0&&r.dossierDigest!=0,"missing evidence");
        require(consumedEvidence[r.evidenceId].leaf==0,"duplicate evidence");
        Distribution memory d=distributions[r.distributionId];require(d.state==DistributionState.Confirmed,"unconfirmed distribution");
        _activeProcurement(r.procurementId);Procurement memory q=procurements[r.procurementId];registry.requireEntity(d.schoolId,3);registry.requireRole(r.signer,Policy.SPPG,q.sppg);
        require(d.procurementId==r.procurementId&&d.schoolId==r.schoolId&&d.evidenceDigest==r.documentDigest&&d.revision==r.distributionRevision,"evidence binding");
        require(r.policyVersion==workflow.policyVersion()&&r.expiry>=block.timestamp,"evidence stale");
        (,,,,uint64 epoch)=registry.account(r.signer);require(epoch==r.accountEpoch&&evidenceNonces[r.signer]==r.nonce,"evidence nonce/epoch");
        _validateReceiver(r.distributionId,d.schoolId);
    }
    function _validateReceiver(bytes32 distributionId,bytes32 schoolId) internal view {
        address signer=receiptSigners[distributionId];registry.requireRole(signer,Policy.SCHOOL,schoolId);
        (,,,,uint64 epoch)=registry.account(signer);require(epoch==receiptEpochs[distributionId],"receipt signer rotated");
    }
    // Phase 4 individual and batch entry points must use this identical function for every leaf.
    function _validateAndConsume(EvidenceRecord calldata r,bytes calldata signature) internal returns(bytes32 leaf) {
        registry.requireRole(msg.sender,Policy.RELAYER,0);leaf=validateEvidence(r,signature);
        _consumeValidated(r,leaf);
    }
    function _consumeValidated(EvidenceRecord memory r,bytes32 leaf) internal {
        require(distributionEvidence[r.distributionId]==0,"distribution evidence exists");
        evidenceNonces[r.signer]++;consumedEvidence[r.evidenceId]=Consumed(leaf,r.distributionId,r.distributionRevision,r.signer,r.accountEpoch);
        distributionEvidence[r.distributionId]=r.evidenceId;emit EvidenceConsumed(r.evidenceId,r.distributionId,leaf,r.signer,r.distributionRevision);
    }
    function paymentEvidence(bytes32 distributionId,bytes32 evidenceId) public view returns(bytes32) {
        Distribution memory d=distributions[distributionId];require(d.state==DistributionState.Confirmed,"payment held");_activeProcurement(d.procurementId);registry.requireEntity(d.schoolId,3);
        _validateReceiver(distributionId,d.schoolId);
        Consumed memory c=consumedEvidence[evidenceId];require(c.leaf!=0&&c.distributionId==distributionId&&c.revision==d.revision&&distributionEvidence[distributionId]==evidenceId,"evidence not consumed");
        (,,,bool active,uint64 epoch)=registry.account(c.signer);require(active&&epoch==c.epoch,"evidence signer revoked");return c.leaf;
    }
}
