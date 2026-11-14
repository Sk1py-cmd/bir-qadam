-- Separate Super Admin identity: username + password, no phone number.
-- Existing phone-based administrator accounts remain unchanged.
ALTER TABLE users ALTER COLUMN phone DROP NOT NULL;
ALTER TABLE users DROP CONSTRAINT users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
 CHECK (role IN ('customer','partner','courier','admin','super_admin'));
ALTER TABLE users ADD COLUMN username text;
ALTER TABLE users ADD CONSTRAINT users_super_admin_identity_check
 CHECK (
   (role='super_admin' AND phone IS NULL AND username IS NOT NULL
    AND username ~ '^[a-z][a-z0-9_.-]{3,31}$')
   OR
   (role<>'super_admin' AND phone IS NOT NULL AND username IS NULL)
 );
CREATE UNIQUE INDEX users_super_admin_login_unique ON users (lower(username))
 WHERE role='super_admin';
-- The first stage has one platform owner.
CREATE UNIQUE INDEX users_one_super_admin ON users(role)
 WHERE role='super_admin';

CREATE TABLE super_admin_login_failures (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 username text NOT NULL,
 attempted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX super_admin_login_failures_lookup
 ON super_admin_login_failures(username,attempted_at DESC);
