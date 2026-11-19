-- 029: More complete partner business profile and optional verified district.
-- The location is always reviewed before publication; no partner becomes active.
-- Empty fields remain NULL, and existing rows are preserved.
ALTER TABLE partners ADD COLUMN IF NOT EXISTS contact_name text;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS working_hours text;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS landmark text;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS website_url text;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS telegram_url text;
DO $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.partners'::regclass
  AND conname='partners_contact_details_valid') THEN
 ALTER TABLE partners ADD CONSTRAINT partners_contact_details_valid CHECK (
  (contact_name IS NULL OR char_length(contact_name)<=120)
  AND (working_hours IS NULL OR char_length(working_hours)<=120)
  AND (landmark IS NULL OR char_length(landmark)<=160)
  AND (website_url IS NULL OR (char_length(website_url)<=2048 AND website_url LIKE 'https://%'))
  AND (telegram_url IS NULL OR telegram_url ~ '^https://t[.]me/[A-Za-z0-9_]{5,32}/?$')
 );
 END IF;
END $$;
