-- 018: prepare secure customer order lifecycle; intentionally no live OTP issuance.
-- Apply only to a reviewed staging database first. No production migration from preview.
-- Preserve all historical product-based orders.
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS offer_id uuid REFERENCES partner_offers(id);
ALTER TABLE order_items ALTER COLUMN product_id DROP NOT NULL;
DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='chk_order_item_source_exactly_one') THEN
  ALTER TABLE order_items ADD CONSTRAINT chk_order_item_source_exactly_one
   CHECK ((product_id IS NOT NULL) <> (offer_id IS NOT NULL));
 END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_order_items_offer ON order_items(offer_id) WHERE offer_id IS NOT NULL;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS client_request_id uuid;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS request_payload_hash char(64);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS recipient_name text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS recipient_phone text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_note text NOT NULL DEFAULT '';
ALTER TABLE orders ADD CONSTRAINT chk_order_recipient_name_length CHECK (recipient_name IS NULL OR char_length(recipient_name) BETWEEN 2 AND 80);
ALTER TABLE orders ADD CONSTRAINT chk_order_recipient_phone CHECK (recipient_phone IS NULL OR recipient_phone ~ '^[+]998[0-9]{9}$');
ALTER TABLE orders ADD CONSTRAINT chk_order_delivery_note CHECK (char_length(delivery_note) <= 400);
CREATE UNIQUE INDEX IF NOT EXISTS uq_order_customer_request ON orders(customer_id,client_request_id)
 WHERE client_request_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_partner_status ON orders(partner_id,status,created_at DESC);

-- No public session creation is provided. These rows MUST be issued only
-- after a trusted OTP provider verifies the ownership of the customer's phone.
CREATE TABLE IF NOT EXISTS customer_sessions(
 token_hash char(64) PRIMARY KEY,
 customer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 phone_verified_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 revoked_at timestamptz,
 CHECK(expires_at>created_at)
);
CREATE INDEX IF NOT EXISTS idx_customer_sessions_customer_expiry ON customer_sessions(customer_id,expires_at);
-- Do not infer OTP verification from a phone number supplied in request data.
