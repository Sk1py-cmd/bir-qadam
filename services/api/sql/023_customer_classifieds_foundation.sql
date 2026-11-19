-- 023: staged customer-managed classifieds; intentionally requires verified OTP sessions.
-- Existing public classified_ads rows and manual admin review remain unchanged.
-- Preserve rejected/approved/pending statuses; a customer may permanently close their own ad.
ALTER TABLE classified_ads DROP CONSTRAINT IF EXISTS classified_ads_status_check;
ALTER TABLE classified_ads ADD CONSTRAINT classified_ads_status_check
 CHECK(status IN ('pending','approved','rejected','closed'));
ALTER TABLE classified_admin_events DROP CONSTRAINT IF EXISTS classified_admin_events_action_check;
ALTER TABLE classified_admin_events ADD CONSTRAINT classified_admin_events_action_check
 CHECK(action IN ('created','approved','rejected','returned_to_review','edited','closed'));

CREATE INDEX IF NOT EXISTS idx_classified_ads_owner_date
 ON classified_ads(created_by,created_at DESC,id DESC);

-- Photo storage and scanning are not configured. Photo upload is intentionally
-- excluded until an approved storage bucket, content moderation and size limits exist.
