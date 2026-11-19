-- 024: Private customer classifieds photos, manually moderated with each listing.
-- Deliberately staging only. No publicly visible image until owner text + images
-- are reviewed and classified_ads.status becomes 'approved'.
CREATE TABLE IF NOT EXISTS classified_ad_media (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 ad_id uuid NOT NULL REFERENCES classified_ads(id) ON DELETE CASCADE,
 position smallint NOT NULL CHECK(position BETWEEN 0 AND 2),
 content_type text NOT NULL CHECK(content_type IN ('image/jpeg','image/png','image/webp')),
 body bytea NOT NULL CHECK(octet_length(body) BETWEEN 32 AND 1048576),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(ad_id,position)
);
CREATE INDEX IF NOT EXISTS idx_classified_ad_media_ad ON classified_ad_media(ad_id,position);
