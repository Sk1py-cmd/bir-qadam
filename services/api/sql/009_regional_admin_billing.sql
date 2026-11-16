-- Regional administration and configurable billing foundation.
-- No admin is automatically granted regional access and no payment is charged.
-- Roles are enforced by API authorization, not by this schema alone.
CREATE TABLE IF NOT EXISTS admin_territory_assignments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 admin_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 region_code text NOT NULL CHECK(region_code ~ '^UZB[0-9]{3}$'),
 district_code text CHECK(district_code IS NULL OR district_code ~ '^UZB[0-9]{3}D[0-9]{3}$'),
 can_review_applications boolean NOT NULL DEFAULT true,
 can_manage_partners boolean NOT NULL DEFAULT true,
 can_manage_local_prices boolean NOT NULL DEFAULT false,
 assigned_by uuid NOT NULL REFERENCES users(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 revoked_at timestamptz,
 CHECK(district_code IS NULL OR left(district_code,6)=region_code)
);
-- PostgreSQL UNIQUE treats NULL as distinct: use two partial indexes to prevent
-- duplicate active assignments for an entire region or a particular district.
CREATE UNIQUE INDEX IF NOT EXISTS uq_admin_active_region
 ON admin_territory_assignments(admin_id,region_code)
 WHERE district_code IS NULL AND revoked_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_admin_active_district
 ON admin_territory_assignments(admin_id,district_code)
 WHERE district_code IS NOT NULL AND revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_admin_territory_lookup
 ON admin_territory_assignments(admin_id,region_code,district_code)
 WHERE revoked_at IS NULL;

-- Regional pricing inherits platform defaults unless a local override exists.
-- The platform owner sets maximum boundaries and may revoke local editing rights.
CREATE TABLE IF NOT EXISTS billing_service_catalog (
 code text PRIMARY KEY CHECK(code ~ '^[a-z][a-z0-9_]{2,49}$'),
 name text NOT NULL CHECK(length(trim(name)) BETWEEN 2 AND 100),
 kind text NOT NULL CHECK(kind IN ('connection','monthly','advertising','classified','other')),
 unit text NOT NULL CHECK(unit IN ('one_time','monthly','per_placement')),
 enabled boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO billing_service_catalog(code,name,kind,unit,enabled)
VALUES
 ('partner_connection','Partner connection','connection','one_time',false),
 ('partner_monthly','Partner monthly fee','monthly','monthly',false),
 ('ad_placement','Advertising placement','advertising','per_placement',false),
 ('classified_placement','Classified listing','classified','per_placement',false)
ON CONFLICT(code) DO NOTHING;

CREATE TABLE IF NOT EXISTS billing_tariffs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 service_code text NOT NULL REFERENCES billing_service_catalog(code),
 region_code text CHECK(region_code IS NULL OR region_code ~ '^UZB[0-9]{3}$'),
 district_code text CHECK(district_code IS NULL OR district_code ~ '^UZB[0-9]{3}D[0-9]{3}$'),
 fixed_price_uzs bigint CHECK(fixed_price_uzs IS NULL OR fixed_price_uzs >= 0),
 percent_bps integer CHECK(percent_bps IS NULL OR percent_bps BETWEEN 0 AND 10000),
 percentage_base text CHECK(percentage_base IS NULL OR percentage_base IN ('order_total','partner_revenue')),
 enabled boolean NOT NULL DEFAULT false,
 changed_by uuid NOT NULL REFERENCES users(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 valid_from timestamptz NOT NULL DEFAULT now(),
 valid_until timestamptz,
 CHECK(fixed_price_uzs IS NOT NULL OR percent_bps IS NOT NULL),
 CHECK((percent_bps IS NULL) = (percentage_base IS NULL)),
 CHECK(district_code IS NULL OR region_code IS NOT NULL),
 CHECK(district_code IS NULL OR left(district_code,6)=region_code),
 CHECK(valid_until IS NULL OR valid_until>valid_from)
);
-- One active policy per service and territory; old records are retained for audit.
CREATE UNIQUE INDEX IF NOT EXISTS uq_billing_current_tariff
 ON billing_tariffs(service_code,coalesce(region_code,''),coalesce(district_code,''))
 WHERE valid_until IS NULL;
CREATE INDEX IF NOT EXISTS idx_billing_tariff_lookup
 ON billing_tariffs(service_code,region_code,district_code,valid_from DESC);

-- Partner-specific offers may be negotiated, but must be explicitly approved.
CREATE TABLE IF NOT EXISTS partner_billing_terms (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 partner_id uuid NOT NULL REFERENCES partners(id),
 service_code text NOT NULL REFERENCES billing_service_catalog(code),
 fixed_price_uzs bigint CHECK(fixed_price_uzs IS NULL OR fixed_price_uzs >= 0),
 percent_bps integer CHECK(percent_bps IS NULL OR percent_bps BETWEEN 0 AND 10000),
 percentage_base text CHECK(percentage_base IS NULL OR percentage_base IN ('order_total','partner_revenue')),
 approved_by uuid NOT NULL REFERENCES users(id),
 valid_from timestamptz NOT NULL DEFAULT now(),
 valid_until timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(fixed_price_uzs IS NOT NULL OR percent_bps IS NOT NULL),
 CHECK((percent_bps IS NULL) = (percentage_base IS NULL)),
 CHECK(valid_until IS NULL OR valid_until>valid_from)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_partner_current_billing_term
 ON partner_billing_terms(partner_id,service_code) WHERE valid_until IS NULL;

CREATE TABLE IF NOT EXISTS billing_audit_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 actor_id uuid NOT NULL REFERENCES users(id),
 action text NOT NULL CHECK(action IN ('tariff_created','tariff_closed','terms_created','terms_closed','permission_granted','permission_revoked')),
 target_type text NOT NULL CHECK(target_type IN ('tariff','partner_terms','admin_territory')),
 target_id uuid NOT NULL,
 before_value jsonb,
 after_value jsonb,
 happened_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_billing_audit_recent ON billing_audit_events(happened_at DESC);

-- This migration intentionally does not backfill territory for existing partners
-- or applications. Such records must be classified by authorized staff before
-- they become visible in regional admin queues.

-- Explicit geographic tagging. Existing legacy rows remain unassigned (NULL)
-- and must NOT appear in any regional administrator's queue.
ALTER TABLE partners ADD COLUMN IF NOT EXISTS region_code text;
ALTER TABLE partners ADD COLUMN IF NOT EXISTS district_code text;
DO $
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='partners_region_codes_valid'
   AND conrelid='partners'::regclass) THEN
  ALTER TABLE partners ADD CONSTRAINT partners_region_codes_valid CHECK (
   (region_code IS NULL OR region_code ~ '^UZB[0-9]{3}
CREATE INDEX IF NOT EXISTS idx_partners_region_scope ON partners(region_code,district_code);
-- partner_applications can be installed separately in older environments.
-- Guard its absence for a clean bootstrap, but onboarding requires it.
DO $$
BEGIN
 IF to_regclass('public.partner_applications') IS NOT NULL THEN
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS region_code text;
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS district_code text;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='applications_region_codes_valid'
    AND conrelid='partner_applications'::regclass) THEN
   ALTER TABLE partner_applications ADD CONSTRAINT applications_region_codes_valid CHECK (
    (region_code IS NULL OR region_code ~ '^UZB[0-9]{3}
  CREATE INDEX IF NOT EXISTS idx_applications_region_scope ON partner_applications(region_code,district_code);
 END IF;
END $$;
)
   AND (district_code IS NULL OR (region_code IS NOT NULL AND district_code ~ '^UZB[0-9]{3}D[0-9]{3}
CREATE INDEX IF NOT EXISTS idx_partners_region_scope ON partners(region_code,district_code);
-- partner_applications can be installed separately in older environments.
-- Guard its absence for a clean bootstrap, but onboarding requires it.
DO $$
BEGIN
 IF to_regclass('public.partner_applications') IS NOT NULL THEN
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS region_code text;
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS district_code text;
  ALTER TABLE partner_applications DROP CONSTRAINT IF EXISTS applications_region_codes_valid;
  ALTER TABLE partner_applications ADD CONSTRAINT applications_region_codes_valid CHECK (
   (region_code IS NULL OR region_code ~ '^UZB[0-9]{3}$')
   AND (district_code IS NULL OR (region_code IS NOT NULL AND district_code ~ '^UZB[0-9]{3}D[0-9]{3}$' AND left(district_code,6)=region_code))
  );
  CREATE INDEX IF NOT EXISTS idx_applications_region_scope ON partner_applications(region_code,district_code);
 END IF;
END $$;
 AND left(district_code,6)=region_code))
  );
 END IF;
END $;
CREATE INDEX IF NOT EXISTS idx_partners_region_scope ON partners(region_code,district_code);
-- partner_applications can be installed separately in older environments.
-- Guard its absence for a clean bootstrap, but onboarding requires it.
DO $$
BEGIN
 IF to_regclass('public.partner_applications') IS NOT NULL THEN
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS region_code text;
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS district_code text;
  ALTER TABLE partner_applications DROP CONSTRAINT IF EXISTS applications_region_codes_valid;
  ALTER TABLE partner_applications ADD CONSTRAINT applications_region_codes_valid CHECK (
   (region_code IS NULL OR region_code ~ '^UZB[0-9]{3}$')
   AND (district_code IS NULL OR (region_code IS NOT NULL AND district_code ~ '^UZB[0-9]{3}D[0-9]{3}$' AND left(district_code,6)=region_code))
  );
  CREATE INDEX IF NOT EXISTS idx_applications_region_scope ON partner_applications(region_code,district_code);
 END IF;
END $$;
)
    AND (district_code IS NULL OR (region_code IS NOT NULL AND district_code ~ '^UZB[0-9]{3}D[0-9]{3}
  CREATE INDEX IF NOT EXISTS idx_applications_region_scope ON partner_applications(region_code,district_code);
 END IF;
END $$;
)
   AND (district_code IS NULL OR (region_code IS NOT NULL AND district_code ~ '^UZB[0-9]{3}D[0-9]{3}
CREATE INDEX IF NOT EXISTS idx_partners_region_scope ON partners(region_code,district_code);
-- partner_applications can be installed separately in older environments.
-- Guard its absence for a clean bootstrap, but onboarding requires it.
DO $$
BEGIN
 IF to_regclass('public.partner_applications') IS NOT NULL THEN
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS region_code text;
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS district_code text;
  ALTER TABLE partner_applications DROP CONSTRAINT IF EXISTS applications_region_codes_valid;
  ALTER TABLE partner_applications ADD CONSTRAINT applications_region_codes_valid CHECK (
   (region_code IS NULL OR region_code ~ '^UZB[0-9]{3}$')
   AND (district_code IS NULL OR (region_code IS NOT NULL AND district_code ~ '^UZB[0-9]{3}D[0-9]{3}$' AND left(district_code,6)=region_code))
  );
  CREATE INDEX IF NOT EXISTS idx_applications_region_scope ON partner_applications(region_code,district_code);
 END IF;
END $$;
 AND left(district_code,6)=region_code))
  );
 END IF;
END $;
CREATE INDEX IF NOT EXISTS idx_partners_region_scope ON partners(region_code,district_code);
-- partner_applications can be installed separately in older environments.
-- Guard its absence for a clean bootstrap, but onboarding requires it.
DO $$
BEGIN
 IF to_regclass('public.partner_applications') IS NOT NULL THEN
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS region_code text;
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS district_code text;
  ALTER TABLE partner_applications DROP CONSTRAINT IF EXISTS applications_region_codes_valid;
  ALTER TABLE partner_applications ADD CONSTRAINT applications_region_codes_valid CHECK (
   (region_code IS NULL OR region_code ~ '^UZB[0-9]{3}$')
   AND (district_code IS NULL OR (region_code IS NOT NULL AND district_code ~ '^UZB[0-9]{3}D[0-9]{3}$' AND left(district_code,6)=region_code))
  );
  CREATE INDEX IF NOT EXISTS idx_applications_region_scope ON partner_applications(region_code,district_code);
 END IF;
END $$;
 AND left(district_code,6)=region_code))
   );
  END IF;
  CREATE INDEX IF NOT EXISTS idx_applications_region_scope ON partner_applications(region_code,district_code);
 END IF;
END $$;
)
   AND (district_code IS NULL OR (region_code IS NOT NULL AND district_code ~ '^UZB[0-9]{3}D[0-9]{3}
CREATE INDEX IF NOT EXISTS idx_partners_region_scope ON partners(region_code,district_code);
-- partner_applications can be installed separately in older environments.
-- Guard its absence for a clean bootstrap, but onboarding requires it.
DO $$
BEGIN
 IF to_regclass('public.partner_applications') IS NOT NULL THEN
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS region_code text;
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS district_code text;
  ALTER TABLE partner_applications DROP CONSTRAINT IF EXISTS applications_region_codes_valid;
  ALTER TABLE partner_applications ADD CONSTRAINT applications_region_codes_valid CHECK (
   (region_code IS NULL OR region_code ~ '^UZB[0-9]{3}$')
   AND (district_code IS NULL OR (region_code IS NOT NULL AND district_code ~ '^UZB[0-9]{3}D[0-9]{3}$' AND left(district_code,6)=region_code))
  );
  CREATE INDEX IF NOT EXISTS idx_applications_region_scope ON partner_applications(region_code,district_code);
 END IF;
END $$;
 AND left(district_code,6)=region_code))
  );
 END IF;
END $;
CREATE INDEX IF NOT EXISTS idx_partners_region_scope ON partners(region_code,district_code);
-- partner_applications can be installed separately in older environments.
-- Guard its absence for a clean bootstrap, but onboarding requires it.
DO $$
BEGIN
 IF to_regclass('public.partner_applications') IS NOT NULL THEN
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS region_code text;
  ALTER TABLE partner_applications ADD COLUMN IF NOT EXISTS district_code text;
  ALTER TABLE partner_applications DROP CONSTRAINT IF EXISTS applications_region_codes_valid;
  ALTER TABLE partner_applications ADD CONSTRAINT applications_region_codes_valid CHECK (
   (region_code IS NULL OR region_code ~ '^UZB[0-9]{3}$')
   AND (district_code IS NULL OR (region_code IS NOT NULL AND district_code ~ '^UZB[0-9]{3}D[0-9]{3}$' AND left(district_code,6)=region_code))
  );
  CREATE INDEX IF NOT EXISTS idx_applications_region_scope ON partner_applications(region_code,district_code);
 END IF;
END $$;
