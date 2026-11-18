-- Staged customer classified image capacity: expand from 3 to 10 positions.
-- Additive migration; do not edit already-recorded migration 024.
ALTER TABLE classified_ad_media
 DROP CONSTRAINT IF EXISTS classified_ad_media_position_check;
ALTER TABLE classified_ad_media
 ADD CONSTRAINT classified_ad_media_position_check CHECK (position BETWEEN 0 AND 9);
