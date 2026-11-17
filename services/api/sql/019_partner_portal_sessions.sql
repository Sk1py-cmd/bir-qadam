-- 019: Trusted partner portal sessions; do not create or expose session tokens in public API.
-- Apply only after reviewed staging migration 018. This file never creates users or sessions.
CREATE TABLE IF NOT EXISTS partner_sessions (
 token_hash char(64) PRIMARY KEY CHECK(token_hash ~ '^[0-9a-f]{64}$'),
 owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 phone_verified_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 revoked_at timestamptz,
 CHECK(expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS idx_partner_sessions_owner
 ON partner_sessions(owner_id,expires_at) WHERE revoked_at IS NULL;
-- Partner sessions can be created only by a trusted, rate-limited OTP verifier
-- after checking approved owner identity and registered phone.
