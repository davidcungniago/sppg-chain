// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

library Policy {
    uint256 internal constant APPROVER = 1;
    uint256 internal constant MANAGER = 2;
    uint256 internal constant SPPG = 4;
    uint256 internal constant VENDOR = 8;
    uint256 internal constant SCHOOL = 16;
    uint256 internal constant AUDITOR = 32;
    uint256 internal constant RELAYER = 64;
    uint256 internal constant INVESTIGATOR = 128;
    bytes32 internal constant PROPOSAL = keccak256("PROJECT_PROPOSAL");
    bytes32 internal constant REGISTER = keccak256("REGISTER");
    bytes32 internal constant GOVERN = keccak256("GOVERN");
    bytes32 internal constant PROCUREMENT = keccak256("PROCUREMENT");
    bytes32 internal constant PAYMENT = keccak256("PAYMENT");
    bytes32 internal constant BUDGET = keccak256("BUDGET");
    bytes32 internal constant CORRECTION = keccak256("CORRECTION");
}

interface IRegistry {
    function registrationRequests(bytes32 id) external view returns (bytes32);
    function account(address who) external view returns (uint8 institution, bytes32 scope, uint256 roles, bool active, uint64 epoch);
    function requireRole(address who, uint256 role, bytes32 scope) external view;
    function requireEntity(bytes32 id, uint8 kind) external view;
}
interface IWorkflow {
    function registry() external view returns (IRegistry);
    function policyVersion() external view returns (uint64);
    function consume(bytes32 id, bytes32 action, bytes32 subject, bytes32 payload) external;
}
interface IAnchoring {
    function isAnchored(address core, bytes32 evidenceId, bytes32 leaf) external view returns (bool);
}
