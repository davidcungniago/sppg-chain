BEGIN;
CREATE TABLE document_bindings (
 document_id text NOT NULL REFERENCES documents(id),
 owner_id uuid NOT NULL REFERENCES users(id),
 distribution_id text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(document_id,owner_id,distribution_id)
);
INSERT INTO document_bindings(document_id,owner_id,distribution_id)
 SELECT id,owner_id,distribution_id FROM documents ON CONFLICT DO NOTHING;
CREATE INDEX document_bindings_owner_distribution ON document_bindings(owner_id,distribution_id);
ALTER TABLE evidence ADD COLUMN owner_id uuid REFERENCES users(id);
UPDATE evidence e SET owner_id=d.owner_id FROM documents d WHERE e.document_id=d.id;
ALTER TABLE evidence ALTER COLUMN owner_id SET NOT NULL;
CREATE INDEX evidence_owner ON evidence(owner_id);
INSERT INTO schema_migrations VALUES(6);
COMMIT;
