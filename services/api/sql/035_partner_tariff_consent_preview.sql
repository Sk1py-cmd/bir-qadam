-- QA-only: partner consent audit, never a payment authorization.
CREATE TABLE IF NOT EXISTS partner_tariff_consents(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 partner_id uuid NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
 owner_id uuid NOT NULL REFERENCES users(id),
 commission_bps integer NOT NULL,
 monthly_fee_uzs bigint NOT NULL,
 connection_fee_uzs bigint NOT NULL,
 trial_days integer NOT NULL,
 contract_months integer NOT NULL,
 trial_ends_at timestamptz,
 contract_ends_at timestamptz,
 confirmed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS partner_tariff_consents_partner_idx ON partner_tariff_consents(partner_id,confirmed_at DESC);
