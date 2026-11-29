"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PilotRecorder = void 0;
/** Instrumentation only. Does not generate signatures,submit transactions,or bypass validation. */
const node_fs_1 = require("node:fs");
class PilotRecorder {
    metadata;
    records = new Map();
    times = [];
    start = process.hrtime.bigint();
    constructor(metadata) {
        this.metadata = metadata;
        for (const key of ['runId', 'experimentId', 'datasetId', 'seed', 'cacheCondition', 'ordering'])
            if (!metadata[key])
                throw Error('Missing run metadata ' + key);
    }
    admit(recordId) { if (this.records.has(recordId))
        throw Error('Duplicate admission'); this.records.set(recordId, { recordId, admitted: process.hrtime.bigint() }); }
    submitted(recordIds, transactionHash) { const now = process.hrtime.bigint(); for (const id of recordIds) {
        const r = this.records.get(id);
        if (!r || r.submitted)
            throw Error('Invalid submission boundary');
        r.submitted = now;
        r.transactionHash = transactionHash;
    } }
    observed(recordIds, result) { if (!Number.isInteger(result.actualBatchSize) || result.actualBatchSize < 1 || result.gasUsed < 0n)
        throw Error('Invalid receipt metrics'); const now = process.hrtime.bigint(); for (const id of recordIds) {
        const r = this.records.get(id);
        if (!r?.submitted || r.observed || r.transactionHash !== result.transactionHash)
            throw Error('Invalid confirmation boundary');
        r.observed = now;
        r.accepted = result.accepted;
        r.gasUsed = String(result.gasUsed);
        r.actualBatchSize = result.actualBatchSize;
    } }
    async measure(name, fn) { const begin = process.hrtime.bigint(); try {
        return await fn();
    }
    finally {
        this.times.push({ name, durationNs: String(process.hrtime.bigint() - begin) });
    } }
    snapshot() { const end = process.hrtime.bigint(), rows = [...this.records.values()].map(r => ({ recordId: r.recordId, status: r.observed ? r.accepted ? 'accepted' : 'rejected' : r.submitted ? 'pending' : 'admitted', transactionHash: r.transactionHash || null, gasUsed: r.gasUsed || null, actualBatchSize: r.actualBatchSize || null, batchWaitingNs: r.submitted ? String(r.submitted - r.admitted) : null, confirmationLatencyNs: r.observed && r.submitted ? String(r.observed - r.submitted) : null, endToEndLatencyNs: r.observed ? String(r.observed - r.admitted) : null })), transactions = [...new Set(rows.map(r => r.transactionHash).filter(Boolean))], accepted = rows.filter(r => r.status === 'accepted').length, rejected = rows.filter(r => r.status === 'rejected').length; return { metadata: this.metadata, processId: process.pid, clock: 'same-process-monotonic', elapsedNs: String(end - this.start), accepted, rejected, pending: rows.filter(r => r.status === 'pending').length, transactionCount: transactions.length, throughputDefinition: 'accepted records / elapsed admission-to-snapshot wall duration', recordsPerSecond: accepted / (Number(end - this.start) / 1e9), records: rows, spans: this.times, scopeWarning: 'Only comparable with identical run boundaries;not restart-safe monotonic clock;no timestamp inference from blocks' }; }
    export(jsonPath, csvPath) { const s = this.snapshot(); (0, node_fs_1.writeFileSync)(jsonPath, JSON.stringify(s, null, 2)); const keys = ['recordId', 'status', 'transactionHash', 'gasUsed', 'actualBatchSize', 'batchWaitingNs', 'confirmationLatencyNs', 'endToEndLatencyNs'], cell = (x) => '"' + String(x ?? '').replace(/"/g, '""') + '"'; (0, node_fs_1.writeFileSync)(csvPath, keys.join(',') + '\n' + s.records.map(r => keys.map(k => cell(r[k])).join(',')).join('\n')); return s; }
}
exports.PilotRecorder = PilotRecorder;
