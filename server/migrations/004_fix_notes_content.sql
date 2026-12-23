-- Migration 003 checked IS NOT NULL instead of IS NULL, so old notes were never copied.
UPDATE notes SET content = body WHERE content IS NULL;