ALTER TABLE resource_names DROP CONSTRAINT resource_names_kind_check;
ALTER TABLE resource_names ADD CONSTRAINT resource_names_kind_check
  CHECK (kind IN ('procurement', 'distribution', 'school', 'sppg', 'budget-request'));
