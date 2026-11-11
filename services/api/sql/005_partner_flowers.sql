-- Extend real shops taxonomy with florists while preserving existing category assignments.
-- Migration 004 stays immutable because it may already have been applied.
ALTER TABLE partners DROP CONSTRAINT IF EXISTS partners_store_categories_valid;
ALTER TABLE partners ADD CONSTRAINT partners_store_categories_valid CHECK (
  store_categories <@ ARRAY[
    'clothing','electronics','furniture','home','groceries',
    'beauty','kids','auto','flowers','other'
  ]::text[]
  AND (kind='store' OR cardinality(store_categories)=0)
);
