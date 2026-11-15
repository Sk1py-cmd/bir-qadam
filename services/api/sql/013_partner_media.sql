-- 013: ordered media for applicant and partner galleries and offers.
CREATE TABLE IF NOT EXISTS partner_application_media (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 application_id uuid NOT NULL REFERENCES partner_applications(id),
 role text NOT NULL CHECK(role IN ('logo','cover','gallery')),
 position smallint NOT NULL CHECK(position BETWEEN 0 AND 9),
 content_type text NOT NULL CHECK(content_type IN ('image/jpeg','image/png','image/webp')),
 body bytea NOT NULL CHECK(octet_length(body)>0 AND octet_length(body)<=1048576),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(application_id,role,position),
 CHECK(role='gallery' OR position=0)
);
CREATE TABLE IF NOT EXISTS partner_media (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 partner_id uuid NOT NULL REFERENCES partners(id),
 role text NOT NULL CHECK(role IN ('logo','cover','gallery')),
 position smallint NOT NULL CHECK(position BETWEEN 0 AND 9),
 content_type text NOT NULL CHECK(content_type IN ('image/jpeg','image/png','image/webp')),
 body bytea NOT NULL CHECK(octet_length(body)>0 AND octet_length(body)<=1048576),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(partner_id,role,position),
 CHECK(role='gallery' OR position=0)
);
CREATE TABLE IF NOT EXISTS partner_offer_media (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 offer_id uuid NOT NULL REFERENCES partner_offers(id),
 position smallint NOT NULL CHECK(position BETWEEN 0 AND 4),
 content_type text NOT NULL CHECK(content_type IN ('image/jpeg','image/png','image/webp')),
 body bytea NOT NULL CHECK(octet_length(body)>0 AND octet_length(body)<=1048576),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(offer_id,position)
);