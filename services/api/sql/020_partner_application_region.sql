ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS region_code text;
ALTER TABLE partner_applications ADD CONSTRAINT partner_applications_region_code_valid
 CHECK (region_code IS NULL OR region_code ~ '^UZB(00[1-9]|01[0-4])$');
CREATE INDEX IF NOT EXISTS idx_partner_applications_region_queue
 ON partner_applications (region_code, status, created_at DESC);
