-- QA-only: in-app subscription expiry events, deduplicated by partner, deadline and type.
-- No external SMS/Telegram transport and no billing.
CREATE TABLE IF NOT EXISTS partner_term_notifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 partner_id uuid NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
 recipient_type text NOT NULL CHECK(recipient_type IN ('partner','admin')),
 event_type text NOT NULL CHECK(event_type IN ('trial_7d','trial_3d','trial_1d','trial_expired','contract_7d','contract_3d','contract_1d','contract_expired')),
 deadline_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 viewed_at timestamptz,
 UNIQUE(partner_id,recipient_type,event_type,deadline_at)
);
CREATE INDEX IF NOT EXISTS partner_term_notifications_partner_idx ON partner_term_notifications(partner_id,created_at DESC);
