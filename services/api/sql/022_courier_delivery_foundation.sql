-- 022: courier dispatch and buyer-confirmed delivery. This migration never issues sessions or changes real orders.
-- Apply only to a reviewed staging database before any production rollout.
CREATE TABLE IF NOT EXISTS courier_accounts (
 courier_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 region_code text NOT NULL CHECK(region_code ~ '^UZB(00[1-9]|01[0-4])$'),
 approved_by uuid NOT NULL REFERENCES users(id),
 approved_at timestamptz NOT NULL DEFAULT now(),
 suspended_at timestamptz,
 CHECK(suspended_at IS NULL OR suspended_at >= approved_at)
);
CREATE INDEX IF NOT EXISTS idx_courier_accounts_region
 ON courier_accounts(region_code) WHERE suspended_at IS NULL;

-- A licensed external OTP verifier must create these server-side; no public API issues them.
CREATE TABLE IF NOT EXISTS courier_sessions (
 token_hash char(64) PRIMARY KEY CHECK(token_hash ~ '^[0-9a-f]{64}$'),
 courier_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 phone_verified_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 revoked_at timestamptz,
 CHECK(expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS idx_courier_sessions_active
 ON courier_sessions(courier_id,expires_at) WHERE revoked_at IS NULL;

ALTER TABLE delivery_assignments ADD COLUMN IF NOT EXISTS picked_up_at timestamptz;
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_courier
 ON delivery_assignments(courier_id,assigned_at DESC);

-- Only a verified buyer confirming receipt may create this record via the guarded API.
CREATE TABLE IF NOT EXISTS buyer_delivery_confirmations (
 order_id uuid PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE,
 buyer_id uuid NOT NULL REFERENCES users(id),
 courier_id uuid NOT NULL REFERENCES users(id),
 confirmed_at timestamptz NOT NULL DEFAULT now()
);
-- No automatic payment capture, commission accrual or settlements.
