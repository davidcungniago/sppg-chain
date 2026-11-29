BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS observation_transaction_unique ON observations(transaction_hash) WHERE transaction_hash IS NOT NULL;
INSERT INTO schema_migrations VALUES(5) ON CONFLICT DO NOTHING;
COMMIT;
