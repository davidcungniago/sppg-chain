BEGIN;
ALTER TABLE evidence DROP CONSTRAINT IF EXISTS evidence_distribution_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS evidence_distribution_revision ON evidence(distribution_id,(record->>'distributionRevision'));
INSERT INTO schema_migrations VALUES(4) ON CONFLICT DO NOTHING;
COMMIT;
