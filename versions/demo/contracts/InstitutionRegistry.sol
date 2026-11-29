// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
import "./Policy.sol";

contract InstitutionRegistry is IRegistry {
    struct Account { uint8 institution; bytes32 scope; uint256 roles; bool active; uint64 epoch; }
    struct Entity { uint8 kind; bool active; }
    struct BootstrapAccount { address who; uint8 institution; bytes32 scope; uint256 roles; }
    mapping(address => Account) private accounts;
    mapping(bytes32 => Entity) public entities;
    mapping(uint8 => bytes32) public institutionNames;
    mapping(bytes32 => bytes32) public registrationRequests;
    IWorkflow public workflow;
    address private immutable bootstrap;
    event AccountChanged(address indexed who,uint8 indexed institution,bytes32 indexed scope,uint256 roles,bool active,uint64 epoch);
    event EntityChanged(bytes32 indexed id,uint8 kind,bool active,bytes32 requestId);
    event WorkflowBound(address indexed workflow);
    event InstitutionRegistered(uint8 indexed id,bytes32 name);

    constructor(BootstrapAccount[] memory initial) {
        bootstrap=msg.sender;
        institutionNames[1]=keccak256("BGN"); institutionNames[2]=keccak256("PEMDA");
        institutionNames[3]=keccak256("INSPEKTORAT"); institutionNames[4]=keccak256("KEMENDIKDASMEN");
        for(uint8 i=1;i<=4;i++)emit InstitutionRegistered(i,institutionNames[i]);
        for(uint256 i;i<initial.length;i++) {
            BootstrapAccount memory a=initial[i];
            require(accounts[a.who].epoch==0,"duplicate bootstrap");
            _setAccount(a.who,a.institution,a.scope,a.roles,true);
        }
    }
    function account(address who) external view returns(uint8,bytes32,uint256,bool,uint64) {
        Account memory a=accounts[who];return(a.institution,a.scope,a.roles,a.active,a.epoch);
    }
    function requireRole(address who,uint256 role,bytes32 scope) public view {
        Account memory a=accounts[who];require(a.active && (a.roles&role)!=0,"role inactive");
        require(scope==bytes32(0)||a.scope==scope,"wrong scope");
    }
    function requireEntity(bytes32 id,uint8 kind) public view {require(entities[id].active&&entities[id].kind==kind,"entity inactive");}
    function bindWorkflow(address target) external {
        require(msg.sender==bootstrap&&address(workflow)==address(0),"bootstrap sealed");
        require(target.code.length>0&&address(IWorkflow(target).registry())==address(this),"bad workflow");
        workflow=IWorkflow(target);emit WorkflowBound(target);
    }
    function activateEntity(bytes32 id,uint8 kind,bytes32 requestId) external {
        requireRole(msg.sender,Policy.RELAYER|Policy.MANAGER,0);
        require(id!=0&&kind>=1&&kind<=3&&entities[id].kind==0,"invalid entity");
        workflow.consume(requestId,Policy.REGISTER,id,keccak256(abi.encode(id,kind)));
        entities[id]=Entity(kind,true);registrationRequests[id]=requestId;emit EntityChanged(id,kind,true,requestId);
    }
    function setEntityActive(bytes32 id,bool active,bytes32 requestId) external {
        requireRole(msg.sender,Policy.RELAYER|Policy.MANAGER,0);require(entities[id].kind!=0,"unknown entity");
        workflow.consume(requestId,Policy.GOVERN,id,keccak256(abi.encode(id,active)));
        entities[id].active=active;emit EntityChanged(id,entities[id].kind,active,requestId);
    }
    function configureAccount(address who,uint8 institution,bytes32 scope,uint256 roles,bool active,bytes32 requestId) external {
        requireRole(msg.sender,Policy.RELAYER|Policy.MANAGER,0);
        workflow.consume(requestId,Policy.GOVERN,bytes32(uint256(uint160(who))),keccak256(abi.encode(who,institution,scope,roles,active)));
        _setAccount(who,institution,scope,roles,active);
    }
    function _setAccount(address who,uint8 institution,bytes32 scope,uint256 roles,bool active) private {
        require(who!=address(0)&&institution<=4&&roles<=255,"bad account");
        require((roles&Policy.AUDITOR)==0||roles==Policy.AUDITOR,"observer read only");
        require((roles&Policy.APPROVER)==0||(institution>0&&scope==0),"bad institution approver");
        require((roles&(Policy.SPPG|Policy.VENDOR|Policy.SCHOOL))==0||scope!=0,"missing resource scope");
        uint64 epoch=accounts[who].epoch+1;
        accounts[who]=Account(institution,scope,roles,active,epoch);
        emit AccountChanged(who,institution,scope,roles,active,epoch);
    }
}
