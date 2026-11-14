-- Admin-only password authentication and revocable server-side sessions.
-- Do not create public signup/authentication endpoints for driver creation.
CREATE TABLE IF NOT EXISTS admin_credentials (
 user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 password_hash text NOT NULL,
 password_changed_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS admin_sessions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 admin_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 token_hash char(64) NOT NULL UNIQUE,
 expires_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 revoked_at timestamptz,
 CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin_expiry ON admin_sessions(admin_id,expires_at);
CREATE TABLE IF NOT EXISTS admin_login_failures (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 phone_e164 text NOT NULL,
 attempted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_login_failures_phone_time ON admin_login_failures(phone_e164,attempted_at DESC);
-- Run periodic cleanup of expired sessions and old failure logs.
