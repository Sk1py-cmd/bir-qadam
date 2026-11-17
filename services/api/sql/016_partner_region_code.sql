-- 015: An explicit first-level Uzbekistan region for partner discovery.
-- Legacy partners remain unassigned (NULL): never infer a region from free-form city text.
ALTER TABLE partners ADD COLUMN IF NOT EXISTS region_code text;

DO $$
BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_constraint WHERE conname = 'partners_region_code_valid'
     AND conrelid = 'partners'::regclass
 ) THEN
  ALTER TABLE partners ADD CONSTRAINT partners_region_code_valid
    CHECK (region_code IS NULL OR region_code ~ '^UZB(00[1-9]|01[0-4])$');
 END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_partners_active_region
  ON partners(region_code,kind,created_at DESC)
  WHERE is_active=true AND region_code IS NOT NULL;

-- Existing rows should be reviewed and assigned regions by authorized administrators.
-- Avoid automated backfills based on city names.
