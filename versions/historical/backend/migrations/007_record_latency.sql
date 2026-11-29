BEGIN;
CREATE UNIQUE INDEX observations_record_anchor_once
 ON observations((metrics->>'evidenceId'),(metrics->>'anchorTransactionHash'))
 WHERE metrics->>'kind'='record-anchor-latency';
INSERT INTO schema_migrations VALUES(7);
COMMIT;
