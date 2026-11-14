-- Administrator-managed driver registry. This schema does NOT enable public registration,
-- login or unauthenticated CRUD. The server must enforce admin role for all writes.
-- Phone login, if added later, must require verified SMS OTP before linking users.
CREATE TABLE IF NOT EXISTS drivers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 first_name text NOT NULL CHECK (char_length(trim(first_name)) BETWEEN 2 AND 70),
 last_name text NOT NULL CHECK (char_length(trim(last_name)) BETWEEN 2 AND 70),
 phone_e164 text NOT NULL CHECK (phone_e164 ~ '^\+998[0-9]{9}$'),
 region_code text NOT NULL CHECK (char_length(region_code) BETWEEN 3 AND 20),
 vehicle_make text NOT NULL CHECK (char_length(trim(vehicle_make)) BETWEEN 2 AND 50),
 vehicle_model text NOT NULL CHECK (char_length(trim(vehicle_model)) BETWEEN 1 AND 50),
 license_plate text NOT NULL CHECK (char_length(trim(license_plate)) BETWEEN 6 AND 20),
 city_rides boolean NOT NULL DEFAULT true,
 intercity_rides boolean NOT NULL DEFAULT false,
 status text NOT NULL DEFAULT 'disabled' CHECK (status IN ('active','disabled','deleted')),
 deleted_at timestamptz,
 CHECK ((status='deleted')=(deleted_at IS NOT NULL)),
 -- Link only after OTP verification and server-side matching.
 user_id uuid UNIQUE REFERENCES users(id) ON DELETE SET NULL,
 -- An authenticated, authorized administrator must populate created_by.
 created_by uuid NOT NULL REFERENCES users(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK (city_rides OR intercity_rides)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_drivers_live_phone ON drivers(phone_e164) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_drivers_status_region ON drivers(status,region_code);
CREATE INDEX IF NOT EXISTS idx_drivers_plate ON drivers(license_plate);

-- Store admin changes for audit when the authenticated CRUD API is implemented.
CREATE TABLE IF NOT EXISTS driver_audit_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 driver_id uuid NOT NULL REFERENCES drivers(id) ON DELETE RESTRICT,
 actor_id uuid NOT NULL REFERENCES users(id),
 action text NOT NULL CHECK (action IN ('created','updated','activated','disabled','deleted')),
 happened_at timestamptz NOT NULL DEFAULT now(),
 details jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_driver_audit_events_driver ON driver_audit_events(driver_id,happened_at DESC);

-- For delete, use a soft-delete: set status='deleted' and deleted_at=now() in
-- the same transaction, and write an audit event. Keep historical audit records.
-- Future operational queries must filter drivers.status='active' and check role
-- authorization on the server. Never trust driver activation state from the client.
