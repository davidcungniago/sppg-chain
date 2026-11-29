// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
import "../PaymentAuthorization.sol";

contract CoreHarness is SPPGCore {
    constructor(IRegistry r,IWorkflow w) SPPGCore(r,w){require(block.chainid==31337,"test chain only");}
    function consumeForTest(EvidenceRecord calldata r,bytes calldata signature) external returns(bytes32){return _validateAndConsume(r,signature);}
    function consumeManyForTest(EvidenceRecord[] calldata records,bytes[] calldata signatures) external {
        require(records.length==signatures.length,"length mismatch");
        for(uint256 i;i<records.length;i++)_validateAndConsume(records[i],signatures[i]);
    }
}
contract TestAnchoring is IAnchoring {
    mapping(bytes32=>bool) private anchored;
    address public immutable tester;
    constructor(){require(block.chainid==31337,"test chain only");tester=msg.sender;}
    function markForTest(address c,bytes32 id,bytes32 leaf) external {require(msg.sender==tester,"test controller only");anchored[keccak256(abi.encode(c,id,leaf))]=true;}
    function isAnchored(address c,bytes32 id,bytes32 leaf) external view returns(bool){return anchored[keccak256(abi.encode(c,id,leaf))];}
}
