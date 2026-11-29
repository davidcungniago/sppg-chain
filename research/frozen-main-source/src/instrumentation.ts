// Interfaces for later experiments; no dataset or statistical claim is selected here.
export interface AnchoringObservation {
  runId:string; configurationHash:string; scope:'anchoring-only'|'business-workflow';
  strategy:'individual'|'batch'; acceptedRecords:number; transactionHash:string;
  gasUsed:string; calldataBytes:number; eventBytes:number;
  submittedAtUtc:string; submittedMonotonicNs:string; receiptObservedMonotonicNs:string;
  blockTimestampSeconds:number; batchWaitingNsByRecord:string[];
  proofGenerationNs?:string; proofVerificationNs?:string;
  proofSiblingBytes?:number; proofManifestBytes?:number;
  cpuSampleArtifact?:string; ramSampleArtifact?:string;
  ledgerBytesBefore?:string; ledgerBytesAfter?:string;
  stateBytesBefore?:string; stateBytesAfter?:string;
  status:'accepted'|'rejected'|'environment-failure'; rejectionReason?:string;
}
export function summarizeDiagnostic(row:AnchoringObservation) {
  return {gasPerTransaction:row.gasUsed,gasPerAcceptedRecord:row.acceptedRecords?Number(row.gasUsed)/row.acceptedRecords:null,
    observationLatencyNs:(BigInt(row.receiptObservedMonotonicNs)-BigInt(row.submittedMonotonicNs)).toString(),
    warning:'Diagnostic only: receipt polling latency is not consensus commit latency; disk deltas require controlled snapshots.'};
}
