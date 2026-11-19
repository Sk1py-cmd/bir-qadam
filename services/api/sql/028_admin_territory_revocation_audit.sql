-- 028: Preserve who revoked a regional administrator's grant.
-- All financial and billing tables remain untouched.
ALTER TABLE admin_territory_assignments
 ADD COLUMN IF NOT EXISTS revoked_by uuid REFERENCES users(id);
