-- Demonstration metadata only. Existing on-chain proposals remain unchanged.
CREATE TABLE proposal_content (
 proposal_id text PRIMARY KEY CHECK(proposal_id ~ '^0x[0-9a-fA-F]{64}$'),
 author_id uuid NOT NULL REFERENCES users(id),
 client_key uuid NOT NULL,
 scope text NOT NULL,
 content jsonb NOT NULL,
 content_digest text NOT NULL CHECK(content_digest ~ '^0x[0-9a-fA-F]{64}$'),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(author_id,client_key)
);
CREATE INDEX proposal_content_scope ON proposal_content(scope);
