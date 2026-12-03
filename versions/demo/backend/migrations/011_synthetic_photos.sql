-- Final presentation demonstration only; historical schema remains unchanged.
ALTER TABLE documents DROP CONSTRAINT documents_media_type_check;
ALTER TABLE documents ADD CONSTRAINT documents_media_type_check CHECK(media_type IN ('text/plain','image/png','image/jpeg'));
