# BIR QADAM — production Neon schema release (2026-11-23)

## Result

**Production schema migration: APPLIED and read-only verified. Website production cutover: NOT performed.**

- Project: Neon `bir-qadam-db` (`soft-forest-15001658`).
- Database: `neondb` on default production branch `main` (`br-tiny-wave-bby1b8yw`).
- Baseline: 21 canonical migrations, 35 public tables, 1 user / 1 admin credential, no orders, order_items, drivers, partners, partner applications, or classified ads.
- Result: **29/29** canonical migration files recorded, **43** public tables, **98/98** required schema columns in 21 checked tables; 0 missing or unknown canonical migration names.
- Transaction: all **8 checked-in canonical SQL files** were executed in **one transaction**, including their history inserts (40 SQL statements + 8 migration-history inserts + one guard), on the production database, after successful execution of the same migration set on an isolated rehearsal branch.
- Guard: production transaction rejected if database name, baseline migration count, or live business-data counts differed from verified baseline.
- Postflight: 4 selected constraints verified against the rehearsal database; schema check passed; Super Admin credential record persisted; no active admin sessions (re-login needed). No orders/partners/drivers were inserted or removed.

New migration files:

1. `018_customer_checkout_foundation.sql`
2. `019_partner_portal_sessions.sql`
3. `021_city_rides.sql`
4. `022_courier_delivery_foundation.sql`
5. `023_customer_classifieds_foundation.sql`
6. `024_classified_ad_photos.sql`
7. `025_classified_ten_photos.sql`
8. `030_driver_vehicle_media.sql`

## Recovery material

- Previous manual Neon Snapshot from 2026-11-20: `bir-qadam-pre-pr18-backup-2026-11-20` (`snap-sweet-sky-bblcrxdg`) was preserved.
- Fresh **copy-on-write branch** from current production before migration: `backup-prod-before-8-migrations-2026-11-23` (`br-rapid-thunder-bbsp53mi`), parent `br-tiny-wave-bby1b8yw`, recorded parent LSN `0/2BAC1E0`, created at `2026-11-23T09:15:48Z`. It has **no compute** and must be retained until explicit review.
- Neon refused a second manual Snapshot: **snapshot plan limit exceeded**. The fresh branch is a recoverable branch point, **not a Snapshot**; don't treat it as an independently verified full production rollback.
- Neon also refused protecting this branch because **protected-branch plan limit exceeded**. It is **not protected** and must not be deleted or changed.
- Rehearsal child branch: `qa-8-migrations-rehearsal-2026-11-23` (`br-shiny-meadow-bbldoya3`); it started with 21 migrations and reached 29 after an atomic dry run. Original no-compute backup branch stayed at the pre-migration point.
- **Rollback of the live site or DB was NOT executed**. Plan and test a controlled restore before using these methods in an emergency. Do not automatically finalize/replace a branch.

## Production release boundaries

- The *production Vercel alias* is still linked to the previously verified `8774b50` build. GitHub `main` has newer UI, API, and migration-related code.
- `apps/web/vercel.json` retains the production build hold until authenticated browser/real Postgres verification.
- Added explicit Vercel Production flags: `BQ_CUSTOMER_ORDERING_ENABLED=false`, `BQ_PARTNER_PORTAL_ENABLED=false`, `BQ_DELIVERY_ENABLED=false`. No payments were enabled.
- Remaining prerequisites: confirm Vercel Production's actual DB target without exposing secrets; live authenticated Super Admin and regional admin browser smoke; role-scoped partner/photo operations against safe staging; responsive tests on actual phone/tablet/desktop; Android APK and iOS builds, OTP, payments and dispatch integration tests.
- There are no business partners, driver records, or orders in the current production database, so publishing the current catalog will not create real marketplace inventory.

## Verification notes

The QA preview build `dpl_4toXzksdJGh5x7DraMZ8FjetWcGK` reached READY and passed a read-only contract check against isolated Neon QA (29 migrations / 98 columns). This evidence does **not** verify actual authenticated live HTTP flows or a production website build.

Do not expose `DATABASE_URL`, admin passwords, EAS tokens, OTP secrets or payment keys in issues, logs, or commits.
