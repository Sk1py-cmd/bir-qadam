-- 010 — public partner profiles and independently approved offers.
-- Additive only: preserves existing partners, orders, commissions and products.
ALTER TABLE partners ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1500);
ALTER TABLE partners ADD COLUMN IF NOT EXISTS photo_url text CHECK (photo_url IS NULL OR (char_length(photo_url) <= 2048 AND photo_url ~ '^https://'));
ALTER TABLE partners ADD COLUMN IF NOT EXISTS public_phone text CHECK (public_phone IS NULL OR public_phone ~ '^[+]998[0-9]{9}$');

CREATE TABLE IF NOT EXISTS partner_offers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 partner_id uuid NOT NULL REFERENCES partners(id),
 title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 120),
 description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
 price_uzs bigint CHECK (price_uzs IS NULL OR price_uzs >= 0),
 photo_url text CHECK (photo_url IS NULL OR (char_length(photo_url) <= 2048 AND photo_url ~ '^https://')),
 is_active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_partner_offers_partner ON partner_offers(partner_id,is_active,created_at DESC);
CREATE TABLE IF NOT EXISTS partner_offer_admin_events(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 offer_id uuid NOT NULL REFERENCES partner_offers(id),
 actor_id uuid NOT NULL REFERENCES users(id),
 action text NOT NULL CHECK(action IN ('created','updated','activated','disabled')),
 happened_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_partner_offer_events ON partner_offer_admin_events(offer_id,happened_at DESC);
