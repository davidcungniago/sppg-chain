"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.summarizeDiagnostic = summarizeDiagnostic;
function summarizeDiagnostic(row) {
    return { gasPerTransaction: row.gasUsed, gasPerAcceptedRecord: row.acceptedRecords ? Number(row.gasUsed) / row.acceptedRecords : null,
        observationLatencyNs: (BigInt(row.receiptObservedMonotonicNs) - BigInt(row.submittedMonotonicNs)).toString(),
        warning: 'Diagnostic only: receipt polling latency is not consensus commit latency; disk deltas require controlled snapshots.' };
}
