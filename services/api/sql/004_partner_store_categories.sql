-- Stores may sell across multiple categories. No fake or inferred assignments.
-- Existing stores remain discoverable under "All stores" until tagged.
ALTER TABLE partners
 ADD COLUMN IF NOT EXISTS store_categories text[] NOT NULL DEFAULT ARRAY[]::text[];

ALTER TABLE partners
 ADD CONSTRAINT partners_store_categories_valid CHECK (
   store_categories <@ ARRAY[
    'clothing','electronics','furniture','home','groceries',
    'beauty','kids','auto','other'
   ]::text[]
   AND (kind='store' OR cardinality(store_categories)=0)
 );

CREATE INDEX IF NOT EXISTS idx_partners_store_categories
 ON partners USING GIN (store_categories)
 WHERE is_active=true AND kind='store';
