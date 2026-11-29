-- Distinguish local admission failure from a mined EVM revert.
ALTER TABLE transactions DROP CONSTRAINT transactions_status_check;
ALTER TABLE transactions ADD CONSTRAINT transactions_status_check CHECK(status IN ('prepared','pending','confirmed','reverted','rejected'));
INSERT INTO schema_migrations(version) VALUES(10);
