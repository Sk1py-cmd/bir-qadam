-- 011 — partner onboarding applications. No automatic publication.
CREATE TABLE IF NOT EXISTS partner_applications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK(char_length(name) BETWEEN 2 AND 120),
 contact_name text NOT NULL CHECK(char_length(contact_name) BETWEEN 2 AND 120),
 contact_phone text NOT NULL CHECK(contact_phone ~ '^[+]998[0-9]{9}$'),
 kind text NOT NULL CHECK(kind IN ('store','restaurant','hotel','service')),
 service_category text NOT NULL CHECK(char_length(service_category) BETWEEN 2 AND 40),
 city text NOT NULL CHECK(char_length(city) BETWEEN 2 AND 100),
 address text NOT NULL DEFAULT '' CHECK(char_length(address)<=250),
 description text NOT NULL DEFAULT '' CHECK(char_length(description)<=1500),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 reviewed_by uuid REFERENCES users(id),
 reviewed_at timestamptz,
 review_note text CHECK(review_note IS NULL OR char_length(review_note)<=500),
 partner_id uuid UNIQUE REFERENCES partners(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT application_partner_approved CHECK ((status='approved' AND partner_id IS NOT NULL) OR (status<>'approved' AND partner_id IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_partner_applications_queue ON partner_applications(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_partner_applications_phone ON partner_applications(contact_phone,created_at DESC);
CREATE TABLE IF NOT EXISTS partner_application_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 application_id uuid NOT NULL REFERENCES partner_applications(id),
 actor_id uuid NOT NULL REFERENCES users(id),
 action text NOT NULL CHECK(action IN ('approved','rejected','returned')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_partner_application_events ON partner_application_events(application_id,created_at DESC);
CREATE TABLE IF NOT EXISTS partner_application_rate_limits (
 bucket text PRIMARY KEY,
 window_started_at timestamptz NOT NULL DEFAULT now(),
 attempts integer NOT NULL DEFAULT 0
);