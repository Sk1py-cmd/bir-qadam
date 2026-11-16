-- 014: Track failed security settings attempts; no plaintext credentials are stored.
CREATE TABLE IF NOT EXISTS admin_password_failures (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 admin_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 attempted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_password_failures ON admin_password_failures(admin_id, attempted_at DESC);
