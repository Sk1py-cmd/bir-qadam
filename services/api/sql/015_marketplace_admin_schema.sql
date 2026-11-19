-- Missing shared marketplace/admin structures used by Next.js.
-- Additive migration only; never resets data or public listing statuses.
ALTER TABLE partners ADD COLUMN IF NOT EXISTS service_category text NOT NULL DEFAULT 'other';

CREATE TABLE IF NOT EXISTS partner_admin_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 partner_id uuid NOT NULL REFERENCES partners(id),
 actor_id uuid NOT NULL REFERENCES users(id),
 action text NOT NULL CHECK(action IN ('created','updated','approved','suspended')),
 happened_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_partner_admin_events_partner
 ON partner_admin_events(partner_id,happened_at DESC);

CREATE TABLE IF NOT EXISTS classified_ads (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 5 AND 120),
 description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 10 AND 2500),
 category text NOT NULL CHECK (category IN ('items','services','jobs','property','vehicles','other')),
 city text NOT NULL CHECK (char_length(trim(city)) BETWEEN 2 AND 100),
 contact_phone text NOT NULL CHECK (contact_phone ~ '^\+998[0-9]{9}$'),
 price_uzs bigint CHECK(price_uzs IS NULL OR price_uzs>=0),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 created_by uuid NOT NULL REFERENCES users(id),
 moderated_by uuid REFERENCES users(id),
 moderated_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_classified_ads_public
 ON classified_ads(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_classified_ads_city
 ON classified_ads(city,category) WHERE status='approved';

CREATE TABLE IF NOT EXISTS classified_admin_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 ad_id uuid NOT NULL REFERENCES classified_ads(id),
 actor_id uuid NOT NULL REFERENCES users(id),
 action text NOT NULL CHECK(action IN ('created','approved','rejected','returned_to_review')),
 happened_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_classified_admin_events_ad
 ON classified_admin_events(ad_id,happened_at DESC);

-- This migration deliberately does not grant any admin rights or publish ads.
