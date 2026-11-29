// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
import "./BusinessModules.sol";

interface IPaymentCoreBinding {function core() external view returns(address);function anchor() external view returns(IAnchoring);}

contract SPPGCore is EvidenceEligibility {
    address public payment;
    mapping(bytes32=>uint256) public vendorCredits;
    event PaymentBound(address indexed payment,bytes32 requestId);
    event SimulatedSettlement(bytes32 indexed distributionId,bytes32 indexed vendor,uint256 amount);
    constructor(IRegistry r,IWorkflow w) ProcurementRegistry(r,w) EIP712("SPPG Evidence","1") {}
    function bindPayment(address target,bytes32 requestId) external {
        registry.requireRole(msg.sender,Policy.RELAYER|Policy.MANAGER,0);require(payment==address(0)&&target.code.length>0,"payment already bound");
        require(IPaymentCoreBinding(target).core()==address(this),"wrong payment core");
        workflow.consume(requestId,Policy.GOVERN,keccak256("PAYMENT_BINDING"),keccak256(abi.encode(target)));
        payment=target;emit PaymentBound(target,requestId);
    }
    function settle(bytes32 distributionId,bytes32 evidenceId) external returns(uint256 amount) {
        require(msg.sender==payment,"payment only");bytes32 leaf=paymentEvidence(distributionId,evidenceId);
        require(IPaymentCoreBinding(payment).anchor().isAnchored(address(this),evidenceId,leaf),"anchor missing");
        Distribution storage d=distributions[distributionId];Procurement memory q=procurements[d.procurementId];amount=d.quantity*q.unitPrice;
        Budget storage b=budgets[q.sppg];require(b.reserved>=amount&&b.spent+amount<=b.allocated,"budget overdraft");
        d.state=DistributionState.Settled;b.reserved-=amount;b.spent+=amount;vendorCredits[q.vendor]+=amount;
        emit SimulatedSettlement(distributionId,q.vendor,amount);
    }
}
