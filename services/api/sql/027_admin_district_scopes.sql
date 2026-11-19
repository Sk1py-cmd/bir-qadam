-- 027: Add optional, verified district identifiers for administrator scope checks.
-- Existing partners and applications stay district-unassigned; no inferred privileges.
ALTER TABLE partners ADD COLUMN IF NOT EXISTS district_code text;
ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS district_code text;
DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='partners_district_code_valid'
   AND conrelid='partners'::regclass) THEN
  ALTER TABLE partners ADD CONSTRAINT partners_district_code_valid
   CHECK (district_code IS NULL OR (region_code IS NOT NULL
     AND district_code ~ '^UZB(00[1-9]|01[0-4])D[0-9]{3}$'
     AND left(district_code,6)=region_code));
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='partner_applications_district_code_valid'
   AND conrelid='partner_applications'::regclass) THEN
  ALTER TABLE partner_applications ADD CONSTRAINT partner_applications_district_code_valid
   CHECK (district_code IS NULL OR (region_code IS NOT NULL
     AND district_code ~ '^UZB(00[1-9]|01[0-4])D[0-9]{3}$'
     AND left(district_code,6)=region_code));
 END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_partners_region_district ON partners(region_code,district_code)
 WHERE region_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_partner_applications_region_district ON partner_applications(region_code,district_code)
 WHERE region_code IS NOT NULL;
