-- Demonstration schema only. Never apply to historical schemas.
CREATE TABLE project_proposals(id text PRIMARY KEY,scope text NOT NULL,onchain_projection jsonb NOT NULL,updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX project_proposals_scope ON project_proposals(scope);
ALTER TABLE users DROP CONSTRAINT users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK(role IN ('BGN','PEMDA','INSPEKTORAT','KEMENDIKDASMEN','SPPG','VENDOR','SCHOOL','AUDITOR','PUBLIC','RESEARCH','INVESTIGATOR'));
