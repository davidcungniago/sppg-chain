-- Demonstration wallet transport only; never applied to historical schemas.
CREATE TABLE wallet_intents (
 id uuid PRIMARY KEY, user_id uuid NOT NULL REFERENCES users,
 session_created_at timestamptz NOT NULL, client_key text NOT NULL,
 sender text NOT NULL, nonce bigint NOT NULL CHECK(nonce>=0), transaction jsonb NOT NULL,
 status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','submitted','cancelled')),
 signed_hash text, signed_raw text, expires_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,client_key)
);
CREATE UNIQUE INDEX wallet_intent_open_nonce ON wallet_intents(sender,nonce) WHERE status='open';
