-- 026: Regional admins can sign in with a username + password; phone is optional.
-- Existing phone-only regional admins and the sole platform owner remain valid.
-- No users, permissions, sessions, or financial records are created.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_super_admin_identity_check;
ALTER TABLE users ADD CONSTRAINT users_admin_identity_check
 CHECK (
  (role='super_admin' AND phone IS NULL AND username IS NOT NULL
   AND username ~ '^[a-z][a-z0-9_.-]{3,31}$')
  OR (role='admin' AND (
   (phone IS NULL AND username IS NOT NULL AND username ~ '^[a-z][a-z0-9_.-]{3,31}$')
   OR (phone IS NOT NULL AND username IS NULL)
  ))
  OR (role NOT IN ('admin','super_admin') AND phone IS NOT NULL AND username IS NULL)
 );
CREATE UNIQUE INDEX IF NOT EXISTS users_admin_username_unique
 ON users(lower(username)) WHERE username IS NOT NULL;
