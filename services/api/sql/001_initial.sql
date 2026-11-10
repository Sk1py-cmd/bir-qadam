CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 phone text NOT NULL UNIQUE,
 display_name text,
 role text NOT NULL DEFAULT 'customer' CHECK(role IN ('customer','partner','courier','admin')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS partners (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES users(id),
 name text NOT NULL,
 kind text NOT NULL CHECK(kind IN ('restaurant','store','hotel','service')),
 city text NOT NULL,
 address text,
 is_active boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS products (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 partner_id uuid NOT NULL REFERENCES partners(id),
 name text NOT NULL,
 description text,
 price_uzs bigint NOT NULL CHECK(price_uzs >= 0),
 is_available boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 customer_id uuid NOT NULL REFERENCES users(id),
 partner_id uuid NOT NULL REFERENCES partners(id),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','preparing','on_the_way','delivered','cancelled')),
 delivery_address text NOT NULL,
 total_uzs bigint NOT NULL CHECK(total_uzs >= 0),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS order_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
 product_id uuid NOT NULL REFERENCES products(id),
 quantity integer NOT NULL CHECK(quantity > 0),
 unit_price_uzs bigint NOT NULL CHECK(unit_price_uzs >= 0)
);
CREATE INDEX IF NOT EXISTS idx_partners_active_city ON partners(city,kind) WHERE is_active;
CREATE INDEX IF NOT EXISTS idx_products_partner ON products(partner_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id,created_at DESC);
