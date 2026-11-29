// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./SPPGCore.sol";

contract UnavailableAnchoring is IAnchoring {
    // Production Phase 3 has no writer, owner, setter, or trusted-operator escape hatch.
    function isAnchored(address,bytes32,bytes32) external pure returns(bool){return false;}
}
contract PaymentAuthorization is ReentrancyGuard {
    SPPGCore public immutable core;
    IRegistry public immutable registry;
    IWorkflow public immutable workflow;
    IAnchoring public immutable anchor;
    mapping(bytes32=>bool) public authorized;
    mapping(bytes32=>bytes32) public authorizedEvidence;
    mapping(bytes32=>bool) public settled;
    event PaymentAuthorized(bytes32 indexed distributionId,bytes32 indexed evidenceId,bytes32 requestId);
    event PaymentSettled(bytes32 indexed distributionId,bytes32 indexed evidenceId,uint256 amount);
    event AuthorizationVoided(bytes32 indexed distributionId,bytes32 requestId);
    constructor(SPPGCore c,IAnchoring a){require(address(a).code.length>0,"bad anchor");core=c;registry=c.registry();workflow=c.workflow();anchor=a;}
    function authorize(bytes32 distributionId,bytes32 evidenceId,bytes32 requestId) external nonReentrant {
        registry.requireRole(msg.sender,Policy.RELAYER|Policy.MANAGER,0);require(!authorized[distributionId]&&!settled[distributionId],"duplicate payment");
        bytes32 leaf=core.paymentEvidence(distributionId,evidenceId);require(anchor.isAnchored(address(core),evidenceId,leaf),"anchor missing");
        workflow.consume(requestId,Policy.PAYMENT,distributionId,keccak256(abi.encode(distributionId,evidenceId,leaf)));
        authorized[distributionId]=true;authorizedEvidence[distributionId]=evidenceId;emit PaymentAuthorized(distributionId,evidenceId,requestId);
    }
    function settle(bytes32 distributionId) external nonReentrant {
        registry.requireRole(msg.sender,Policy.RELAYER|Policy.MANAGER,0);require(authorized[distributionId]&&!settled[distributionId],"not payable");
        settled[distributionId]=true;bytes32 eid=authorizedEvidence[distributionId];uint256 amount=core.settle(distributionId,eid);
        emit PaymentSettled(distributionId,eid,amount);
    }
    function voidAuthorization(bytes32 distributionId,bytes32 requestId) external nonReentrant {
        registry.requireRole(msg.sender,Policy.RELAYER|Policy.MANAGER,0);require(authorized[distributionId]&&!settled[distributionId],"not voidable");
        workflow.consume(requestId,Policy.CORRECTION,distributionId,keccak256(abi.encode(distributionId,authorizedEvidence[distributionId],keccak256("VOID_AUTHORIZATION"))));
        authorized[distributionId]=false;delete authorizedEvidence[distributionId];emit AuthorizationVoided(distributionId,requestId);
    }
}
