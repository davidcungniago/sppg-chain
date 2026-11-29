export type ContractName='InstitutionRegistry'|'ApprovalWorkflow'|'EvidenceAnchoring'|'PaymentAuthorization';
export type TransactionStatus='pending'|'confirmed'|'reverted';
export interface PrepareRequest {contract:ContractName;method:string;args:unknown[];sender:string;}
export interface SubmitRequest {rawTransaction:string;}
export interface WalletTransaction {chainId:number;to:string;data:string;value:string;nonce:number;gasLimit:string;gasPrice:string;type:0;}
export interface ApiError {error:{code:string;requestId?:string};}
export interface ProofPackage {schemaVersion:2;chainId:string;coreAddress:string;transactionHash:string;record:Record<string,string>;signature:string;method:'individual'|'batch';leaf:string;batchId:string;leafIndex:number;recordCount:number;proof:string[];expectedRoot:string;}

/** Rotating opaque application session;never a blockchain signing credential. */
export interface SessionResponse {accessToken:string;expiresIn:number;absoluteExpiresAt:string;}
