BEGIN;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS contract_name text;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS method text;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
CREATE UNIQUE INDEX IF NOT EXISTS wallet_nonce_unique ON transactions((receipt->>'sender'),(receipt->>'nonce')) WHERE status IN ('prepared','pending');
CREATE TABLE IF NOT EXISTS wallet_nonces(address text PRIMARY KEY,nonce bigint NOT NULL);
CREATE TABLE IF NOT EXISTS batch_queue(evidence_id text PRIMARY KEY REFERENCES evidence,owner_id uuid NOT NULL REFERENCES users,queued_at timestamptz NOT NULL DEFAULT now(),status text NOT NULL DEFAULT 'waiting',flush_reason text,transaction_hash text);
CREATE TABLE IF NOT EXISTS action_nonces(user_id uuid NOT NULL REFERENCES users,nonce text NOT NULL,PRIMARY KEY(user_id,nonce));
ALTER TABLE qr_tokens ADD COLUMN IF NOT EXISTS consumed_by uuid REFERENCES users;
INSERT INTO schema_migrations VALUES(2) ON CONFLICT DO NOTHING;
COMMIT;

