-- 017: Deny-by-default region-scoped administrative assignments.
-- The existing regional-admin development database already has this table.
-- No admin is assigned, promoted or granted permission by this migration.
CREATE TABLE IF NOT EXISTS admin_territory_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  region_code text NOT NULL CHECK(region_code ~ '^UZB[0-9]{3}$'),
  district_code text CHECK(
   district_code IS NULL OR (district_code ~ '^UZB[0-9]{3}D[0-9]{3}$'
     AND left(district_code,6)=region_code)
  ),
  can_review_applications boolean NOT NULL DEFAULT false,
  can_manage_partners boolean NOT NULL DEFAULT false,
  can_manage_local_prices boolean NOT NULL DEFAULT false,
  assigned_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_admin_territory_active
 ON admin_territory_assignments(admin_id,region_code,district_code)
 WHERE revoked_at IS NULL;

-- No auto-assignments, no inserts and no privilege escalations.
