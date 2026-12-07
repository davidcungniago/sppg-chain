// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "./Policy.sol";

contract ApprovalWorkflow is EIP712,IWorkflow {
    struct Request { address target; address proposer; bytes32 action; bytes32 subject; bytes32 payload; uint64 version; uint64 expiry; uint8 required; uint8 voted; uint8 state; uint64 proposerEpoch; }
    struct Vote { address signer; uint64 epoch; }
    IRegistry public immutable registry;
    uint64 public policyVersion=1;
    uint8 private constant ALL_INSTITUTIONS = 15;
    uint8 public constant minimumApprovals = 3;
    uint8 public constant paymentMask = ALL_INSTITUTIONS;
    uint8 public constant governanceMask = ALL_INSTITUTIONS;
    mapping(bytes32=>uint8) public rejectedVotes;
    mapping(bytes32=>Request) public requests;
    mapping(bytes32=>mapping(uint8=>Vote)) public votes;
    mapping(address=>uint256) public requestNonces;
    mapping(address=>uint256) public approvalNonces;
    bytes32 private constant REQUEST_TYPE=keccak256("Request(address target,address proposer,bytes32 action,bytes32 subject,bytes32 payload,uint64 version,uint256 nonce,uint64 expiry)");
    bytes32 private constant VOTE_TYPE=keccak256("Approval(bytes32 requestId,uint8 institution,bytes32 payload,uint256 nonce,uint64 expiry,uint64 accountEpoch)");
    event Requested(bytes32 indexed id,address indexed proposer,address indexed target,bytes32 action,bytes32 subject,bytes32 payload,uint64 version,uint64 expiry,uint8 required);
    event Approved(bytes32 indexed id,uint8 indexed institution,address indexed signer,uint64 epoch);
    event RejectionRecorded(bytes32 indexed id,uint8 indexed institution,address indexed signer,bytes32 reason);
    event RequestClosed(bytes32 indexed id,uint8 state,bytes32 reason);
    event PolicyChanged(uint64 version,uint8 paymentMask);
    event GovernancePolicyChanged(uint64 version,uint8 governanceMask);
    constructor(IRegistry r) EIP712("SPPG Approval","1") {registry=r;}
    function createRequest(address target,bytes32 action,bytes32 subject,bytes32 payload,uint256 nonce,uint64 expiry) external returns(bytes32 id) {
        registry.requireRole(msg.sender,Policy.MANAGER|Policy.RELAYER,0);
        require(target.code.length>0&&subject!=0&&payload!=0,"bad request");
        require(expiry>block.timestamp&&expiry<=block.timestamp+30 days,"bad expiry");
        require(nonce==requestNonces[msg.sender]++,"request nonce");
        if(action==Policy.PROPOSAL){
            (bool ok,bytes memory data)=target.staticcall(abi.encodeWithSignature("proposalScope(bytes32)",subject));
            require(ok&&data.length==32,"proposal target");
            registry.requireRole(msg.sender,Policy.SPPG,abi.decode(data,(bytes32)));
        }
        require(action==Policy.PAYMENT||action==Policy.PROPOSAL||action==Policy.REGISTER||action==Policy.GOVERN||action==Policy.PROCUREMENT||action==Policy.BUDGET||action==Policy.CORRECTION,"unknown action");
        uint8 mask=ALL_INSTITUTIONS;
        id=_hashTypedDataV4(keccak256(abi.encode(REQUEST_TYPE,target,msg.sender,action,subject,payload,policyVersion,nonce,expiry)));
        require(requests[id].target==address(0),"duplicate request");
        (,,,,uint64 proposerEpoch)=registry.account(msg.sender);
        requests[id]=Request(target,msg.sender,action,subject,payload,policyVersion,expiry,mask,0,0,proposerEpoch);
        emit Requested(id,msg.sender,target,action,subject,payload,policyVersion,expiry,mask);
    }
    function approve(bytes32 id,uint8 institution,uint256 nonce,uint64 expiry,uint64 epoch,bytes calldata signature) external {
        Request storage r=requests[id];_pending(r);require(institution>0&&institution<=4,"institution");
        require(expiry>=block.timestamp&&expiry<=r.expiry,"vote expired");
        address signer=ECDSA.recover(_hashTypedDataV4(keccak256(abi.encode(VOTE_TYPE,id,institution,r.payload,nonce,expiry,epoch))),signature);
        (uint8 inst,,uint256 roles,bool active,uint64 currentEpoch)=registry.account(signer);
        require(active&&(roles&Policy.APPROVER)!=0&&inst==institution&&epoch==currentEpoch,"invalid approver");
        (uint8 proposerInst,,,,)=registry.account(r.proposer);
        require(signer!=r.proposer&&(proposerInst==0||proposerInst!=institution),"self approval");
        uint8 bit=uint8(1<<(institution-1));require((r.required&bit)!=0,"institution not required");
        require(((r.voted|rejectedVotes[id])&bit)==0,"duplicate institution");
        require(nonce==approvalNonces[signer]++,"approval replay");
        r.voted|=bit;votes[id][institution]=Vote(signer,epoch);
        emit Approved(id,institution,signer,epoch);
    }
    function isApproved(bytes32 id) public view returns(bool) {
        Request memory r=requests[id];
        (,,,bool proposerActive,uint64 proposerEpoch)=registry.account(r.proposer);
        if(!proposerActive||proposerEpoch!=r.proposerEpoch)return false;
        if(r.target==address(0)||r.state!=0||r.expiry<block.timestamp||r.version!=policyVersion)return false;
        uint8 validVotes;
        uint8 castVotes = r.voted & r.required;
        for (uint8 institution = 1; institution <= 4; institution++) {
            if ((castVotes & uint8(1 << (institution - 1))) == 0) continue;
            Vote memory vote = votes[id][institution];
            (uint8 registeredInstitution,,uint256 roles,bool active,uint64 epoch) = registry.account(vote.signer);
            if (active && registeredInstitution == institution && (roles & Policy.APPROVER) != 0 && epoch == vote.epoch) validVotes++;
        }
        return validVotes >= minimumApprovals;
    }
    function consume(bytes32 id,bytes32 action,bytes32 subject,bytes32 payload) external {
        Request storage r=requests[id];require(msg.sender==r.target,"wrong target");
        require(r.action==action&&r.subject==subject&&r.payload==payload,"payload mismatch");
        require(isApproved(id),"approvals incomplete");r.state=1;emit RequestClosed(id,1,0);
    }
    function reject(bytes32 id,bytes32 reason) external {
        Request storage r=requests[id];_pending(r);registry.requireRole(msg.sender,Policy.APPROVER,0);
        require(reason!=0,"missing reason");
        (uint8 inst,,,,)=registry.account(msg.sender);
        require(inst>0&&inst<=4,"institution");
        (uint8 proposerInst,,,,)=registry.account(r.proposer);
        require(msg.sender!=r.proposer&&(proposerInst==0||proposerInst!=inst),"self rejection");
        uint8 bit=uint8(1<<(inst-1));
        require((r.required&bit)!=0,"institution not required");
        require(((r.voted|rejectedVotes[id])&bit)==0,"duplicate institution");
        rejectedVotes[id]|=bit;
        emit RejectionRecorded(id,inst,msg.sender,reason);
        if (_count(r.required & ~rejectedVotes[id]) < minimumApprovals) {
            r.state=2;
            emit RequestClosed(id,2,reason);
        }
    }
    function expire(bytes32 id) external {Request storage r=requests[id];require(r.target!=address(0)&&r.state==0&&block.timestamp>r.expiry,"not expired");r.state=3;emit RequestClosed(id,3,0);}
    function configurePaymentPolicy(uint8 mask,bytes32 requestId) external {
        registry.requireRole(msg.sender,Policy.RELAYER|Policy.MANAGER,0);
        require(mask==ALL_INSTITUTIONS,"equal institutions required");
        this.consume(requestId,Policy.GOVERN,keccak256("PAYMENT_POLICY"),keccak256(abi.encode(mask,policyVersion+1)));
        policyVersion++;emit PolicyChanged(policyVersion,mask);
    }
    function configureGovernancePolicy(uint8 mask,bytes32 requestId) external {
        registry.requireRole(msg.sender,Policy.RELAYER|Policy.MANAGER,0);
        require(mask==ALL_INSTITUTIONS,"equal institutions required");
        this.consume(requestId,Policy.GOVERN,keccak256("GOVERNANCE_POLICY"),keccak256(abi.encode(mask,policyVersion+1)));
        policyVersion++;emit GovernancePolicyChanged(policyVersion,mask);
    }
    function _pending(Request storage r) private view {require(r.target!=address(0)&&r.state==0&&r.expiry>=block.timestamp&&r.version==policyVersion,"request not pending");}
    function _count(uint8 n) private pure returns(uint8 c){for(;n!=0;n>>=1)c+=n&1;}
}
