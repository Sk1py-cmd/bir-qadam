-- 012: One private image per application and one image per published partner.
CREATE TABLE IF NOT EXISTS partner_application_photos (
 application_id uuid PRIMARY KEY REFERENCES partner_applications(id),
 content_type text NOT NULL CHECK(content_type IN ('image/jpeg','image/png','image/webp')),
 body bytea NOT NULL CHECK(octet_length(body)>0 AND octet_length(body)<=1048576),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS partner_profile_photos (
 partner_id uuid PRIMARY KEY REFERENCES partners(id),
 content_type text NOT NULL CHECK(content_type IN ('image/jpeg','image/png','image/webp')),
 body bytea NOT NULL CHECK(octet_length(body)>0 AND octet_length(body)<=1048576),
 created_at timestamptz NOT NULL DEFAULT now()
);
