-- Telegram OIDC (2026) is opt-in; no user/session is created by this migration.
-- Phone is mandatory for non-staff user accounts in the canonical users schema.
-- Telegram must return a verified +998 phone with explicit user consent.
-- Existing historical OTP sessions retain phone_otp (the default).
ALTER TABLE auth_identities DROP CONSTRAINT IF EXISTS auth_identities_provider_check;
ALTER TABLE auth_identities ADD CONSTRAINT auth_identities_provider_check
 CHECK(provider IN ('phone_otp','telegram_oidc'));

ALTER TABLE customer_sessions ADD COLUMN IF NOT EXISTS auth_provider text NOT NULL DEFAULT 'phone_otp';
ALTER TABLE partner_sessions ADD COLUMN IF NOT EXISTS auth_provider text NOT NULL DEFAULT 'phone_otp';
ALTER TABLE courier_sessions ADD COLUMN IF NOT EXISTS auth_provider text NOT NULL DEFAULT 'phone_otp';

ALTER TABLE customer_sessions ADD CONSTRAINT customer_sessions_auth_provider_check
 CHECK(auth_provider IN ('phone_otp','telegram_oidc'));
ALTER TABLE partner_sessions ADD CONSTRAINT partner_sessions_auth_provider_check
 CHECK(auth_provider IN ('phone_otp','telegram_oidc'));
ALTER TABLE courier_sessions ADD CONSTRAINT courier_sessions_auth_provider_check
 CHECK(auth_provider IN ('phone_otp','telegram_oidc'));

-- Existing phone_verified_at remains the field for the trusted authentication
-- event timestamp, even for sessions verified by Telegram OIDC. The provider
-- discriminator prevents treating a Telegram token as an SMS-verified identity.
-- Telegram identities cannot be attached to another user: UNIQUE(provider,provider_subject).
