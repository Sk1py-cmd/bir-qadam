-- Real SMS verification is opt-in and requires an external trusted verifier.
-- This migration adds abuse protection only; it never creates identities or sessions.
CREATE TABLE IF NOT EXISTS phone_otp_attempts (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 phone_e164 text NOT NULL CHECK(phone_e164 ~ '^\+998[0-9]{9}$'),
 kind text NOT NULL CHECK(kind IN ('send','check')),
 source_hash char(64) NOT NULL CHECK(source_hash ~ '^[a-f0-9]{64}$'),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_phone_otp_attempt_phone ON phone_otp_attempts(phone_e164,kind,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_phone_otp_attempt_source ON phone_otp_attempts(source_hash,kind,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_phone_otp_attempt_expiry ON phone_otp_attempts(created_at);
