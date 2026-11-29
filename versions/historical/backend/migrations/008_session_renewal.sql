BEGIN;
ALTER TABLE sessions ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE sessions ADD COLUMN absolute_expires_at timestamptz NOT NULL DEFAULT (now()+interval '8 hours');
CREATE INDEX sessions_absolute_expiry ON sessions(absolute_expires_at);
INSERT INTO schema_migrations(version) VALUES(8);
COMMIT;
