-- 030: One private administrator-reviewed vehicle photo per driver.
-- Creating this table does not alter existing drivers or public/driver login.
CREATE TABLE IF NOT EXISTS driver_vehicle_media (
 driver_id uuid PRIMARY KEY REFERENCES drivers(id) ON DELETE CASCADE,
 content_type text NOT NULL CHECK (content_type IN ('image/jpeg','image/png','image/webp')),
 body bytea NOT NULL CHECK (octet_length(body) BETWEEN 32 AND 1048576),
 updated_at timestamptz NOT NULL DEFAULT now()
);
-- Driver metadata and photo changes use the existing 'updated' audit action.
