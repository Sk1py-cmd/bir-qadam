-- QA-only renewal proposals. Changes are accepted by the verified partner owner.
CREATE TABLE IF NOT EXISTS partner_tariff_renewal_proposals(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 partner_id uuid NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
 proposed_by uuid NOT NULL REFERENCES users(id),
 commission_bps integer NOT NULL CHECK(commission_bps BETWEEN 0 AND 10000),
 monthly_fee_uzs bigint NOT NULL CHECK(monthly_fee_uzs>=0),
 connection_fee_uzs bigint NOT NULL CHECK(connection_fee_uzs>=0),
 contract_months integer NOT NULL CHECK(contract_months BETWEEN 1 AND 60),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','superseded')),
 created_at timestamptz NOT NULL DEFAULT now(),
 responded_at timestamptz,
 responded_by uuid REFERENCES users(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS partner_tariff_one_pending_renewal ON partner_tariff_renewal_proposals(partner_id) WHERE status='pending';
CREATE INDEX IF NOT EXISTS partner_tariff_renewal_partner_idx ON partner_tariff_renewal_proposals(partner_id,created_at DESC);
