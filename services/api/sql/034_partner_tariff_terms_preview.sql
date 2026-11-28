-- Preview-only onboarding terms for BIR QADAM partners.
-- Must be reviewed and added to production migration manifest before release.
CREATE TABLE IF NOT EXISTS partner_tariff_terms (
 partner_id uuid PRIMARY KEY REFERENCES partners(id) ON DELETE CASCADE,
 trial_days integer NOT NULL DEFAULT 30 CHECK (trial_days BETWEEN 0 AND 90),
 commission_bps integer NOT NULL DEFAULT 0 CHECK (commission_bps BETWEEN 0 AND 10000),
 monthly_fee_uzs bigint NOT NULL DEFAULT 0 CHECK (monthly_fee_uzs >= 0),
 connection_fee_uzs bigint NOT NULL DEFAULT 0 CHECK (connection_fee_uzs >= 0),
 contract_months integer NOT NULL DEFAULT 1 CHECK (contract_months BETWEEN 1 AND 60),
 activated_at timestamptz,
 trial_ends_at timestamptz,
 contract_ends_at timestamptz,
 consent_confirmed_at timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now(),
 updated_by uuid REFERENCES users(id),
 CONSTRAINT trial_dates_consistent CHECK (activated_at IS NULL OR (trial_ends_at IS NOT NULL AND contract_ends_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS partner_tariff_terms_expiring_idx ON partner_tariff_terms(trial_ends_at);
