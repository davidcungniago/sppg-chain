ALTER TABLE qr_tokens ADD COLUMN pending_transaction_hash text;
ALTER TABLE qr_tokens ADD COLUMN revoked_at timestamptz;
CREATE UNIQUE INDEX qr_pending_transaction ON qr_tokens(pending_transaction_hash) WHERE pending_transaction_hash IS NOT NULL;
ALTER TABLE qr_tokens ADD COLUMN confirmed_transaction_hash text;
ALTER TABLE qr_tokens ADD COLUMN lifetime_seconds integer NOT NULL DEFAULT 300;
