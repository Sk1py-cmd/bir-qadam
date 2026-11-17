CREATE TABLE city_rides (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 customer_id uuid NOT NULL REFERENCES users(id),
 request_key uuid NOT NULL,
 driver_id uuid REFERENCES drivers(id),
 region_code text NOT NULL,
 area text NOT NULL,
 pickup text NOT NULL,
 destination text NOT NULL,
 seats smallint NOT NULL CHECK (seats BETWEEN 1 AND 4),
 status text NOT NULL DEFAULT 'waiting' CHECK(status IN ('waiting','accepted','started','completed','cancelled')),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(customer_id,request_key)
);
CREATE UNIQUE INDEX city_rides_open_customer ON city_rides(customer_id) WHERE status IN ('waiting','accepted','started');
CREATE UNIQUE INDEX city_rides_busy_driver ON city_rides(driver_id) WHERE status IN ('accepted','started');
CREATE INDEX city_rides_available ON city_rides(region_code,created_at) WHERE status='waiting';
ALTER TABLE drivers ADD COLUMN city_online boolean NOT NULL DEFAULT false;
