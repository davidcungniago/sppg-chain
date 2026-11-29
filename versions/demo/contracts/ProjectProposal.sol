// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
import "./Policy.sol";

/// @notice Final demonstration extension; never part of the historical benchmark.
contract ProjectProposal {
    struct Proposal { bytes32 sppg; bytes32 digest; bytes32 scope; uint256 budget; uint64 revision; uint64 expiry; uint8 status; bytes32 requestId; }
    IRegistry public immutable registry;
    IWorkflow public immutable workflow;
    mapping(bytes32 => Proposal) public proposals;
    mapping(bytes32 => uint64) public nextRevision;
    event ProposalCreated(bytes32 indexed id, bytes32 indexed sppg, bytes32 digest, bytes32 scope, uint256 budget, uint64 revision, uint64 expiry);
    event ProposalApproved(bytes32 indexed id, bytes32 indexed requestId);
    event ProposalCancelled(bytes32 indexed id, bytes32 reason);
    constructor(IRegistry r,IWorkflow w){require(address(w.registry())==address(r),"registry mismatch");registry=r;workflow=w;}
    function createProposal(bytes32 id,bytes32 sppg,bytes32 digest,bytes32 scope,uint256 budget,uint64 revision,uint64 expiry) external {
        registry.requireRole(msg.sender,Policy.SPPG,sppg);registry.requireEntity(sppg,1);
        require(id!=0&&digest!=0&&scope==sppg&&budget>0,"invalid proposal");
        require(proposals[id].status==0,"duplicate proposal");
        require(expiry>block.timestamp&&expiry<=block.timestamp+30 days,"proposal expiry");
        require(revision==nextRevision[sppg]++,"proposal revision");
        proposals[id]=Proposal(sppg,digest,scope,budget,revision,expiry,1,0);
        emit ProposalCreated(id,sppg,digest,scope,budget,revision,expiry);
    }
    function proposalScope(bytes32 id) external view returns(bytes32){require(proposals[id].status==1,"proposal not pending");return proposals[id].scope;}
    function payload(bytes32 id) public view returns(bytes32){Proposal memory p=proposals[id];return keccak256(abi.encode(id,p.sppg,p.digest,p.scope,p.budget,p.revision,p.expiry));}
    function executeProposal(bytes32 id,bytes32 requestId) external {
        Proposal storage p=proposals[id];registry.requireRole(msg.sender,Policy.SPPG,p.sppg);
        require(p.status==1&&p.expiry>=block.timestamp,"proposal not pending");registry.requireEntity(p.sppg,1);
        workflow.consume(requestId,Policy.PROPOSAL,id,payload(id));
        p.status=2;p.requestId=requestId;emit ProposalApproved(id,requestId);
    }
    function cancelProposal(bytes32 id,bytes32 reason) external {
        Proposal storage p=proposals[id];registry.requireRole(msg.sender,Policy.SPPG,p.sppg);
        require(p.status==1&&reason!=0,"proposal not pending");p.status=3;emit ProposalCancelled(id,reason);
    }
}
