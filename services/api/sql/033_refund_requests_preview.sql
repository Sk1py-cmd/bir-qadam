-- QA-only refund case intake and review. Not yet in the canonical migration manifest.
-- Production migration must be reviewed together with payment-provider settlement integration.
CREATE TABLE IF NOT EXISTS refund_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
 requested_amount_uzs bigint NOT NULL CHECK (requested_amount_uzs>0),
 reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 10 AND 1000),
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_review','approved','rejected')),
 created_by uuid NOT NULL REFERENCES users(id),
 reviewed_by uuid REFERENCES users(id),
 review_note text CHECK (review_note IS NULL OR length(review_note)<=2000),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 reviewed_at timestamptz,
 CONSTRAINT refund_request_review_consistency CHECK (
  (status IN ('pending','in_review') AND reviewed_at IS NULL)
  OR (status IN ('approved','rejected') AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL AND length(trim(coalesce(review_note,'')))>=3)
 )
);
CREATE INDEX IF NOT EXISTS refund_requests_created_idx ON refund_requests(created_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS refund_requests_order_idx ON refund_requests(order_id);
CREATE UNIQUE INDEX IF NOT EXISTS refund_requests_one_open_per_order_idx ON refund_requests(order_id) WHERE status IN ('pending','in_review','approved');

CREATE TABLE IF NOT EXISTS refund_request_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 refund_request_id uuid NOT NULL REFERENCES refund_requests(id) ON DELETE RESTRICT,
 actor_id uuid NOT NULL REFERENCES users(id),
 from_status text,
 to_status text NOT NULL,
 note text,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS refund_request_events_case_idx ON refund_request_events(refund_request_id,created_at);
