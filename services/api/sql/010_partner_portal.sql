-- Invitation-only partner portal. There is no public phone-only account claim.
-- Apply after the regional administration migration in a staging database first.
CREATE TABLE IF NOT EXISTS partner_portal_credentials (
 user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 password_hash text NOT NULL,
 password_changed_at timestamptz NOT NULL DEFAULT now(),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS partner_portal_sessions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 token_hash char(64) NOT NULL UNIQUE,
 expires_at timestamptz NOT NULL,
 revoked_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS idx_partner_portal_sessions_user ON partner_portal_sessions(user_id,expires_at);
CREATE TABLE IF NOT EXISTS partner_portal_invites (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 partner_id uuid NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 token_hash char(64) NOT NULL UNIQUE,
 created_by uuid NOT NULL REFERENCES users(id),
 expires_at timestamptz NOT NULL,
 used_at timestamptz,
 revoked_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (expires_at > created_at),
 CHECK (used_at IS NULL OR revoked_at IS NULL)
);
CREATE INDEX IF NOT EXISTS idx_partner_invites_by_owner ON partner_portal_invites(user_id,partner_id,expires_at DESC);
CREATE TABLE IF NOT EXISTS partner_portal_login_failures (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 phone_e164 text NOT NULL,
 attempted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_partner_portal_failures_lookup
 ON partner_portal_login_failures(phone_e164,attempted_at DESC);
CREATE TABLE IF NOT EXISTS partner_offer_owner_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 offer_id uuid NOT NULL REFERENCES partner_offers(id) ON DELETE CASCADE,
 actor_id uuid NOT NULL REFERENCES users(id),
 action text NOT NULL CHECK(action IN ('created','updated','photos_updated')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_partner_offer_owner_events_offer ON partner_offer_owner_events(offer_id,created_at DESC);

-- Invitation issue, redemption, password reset, and offer writes are guarded by API code.
-- Do not seed accounts, sessions, invitations or payments.
