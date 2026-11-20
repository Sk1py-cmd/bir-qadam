# BIR QADAM — production database read-only audit (20 Nov 2026)

**Release decision: BLOCKED; do not merge PR #18 or run migrations on the live database yet.**

This report contains only configuration metadata, schema inventory, and migration filenames. No credentials, customer records, or sensitive data were retrieved. All database queries were SELECT-only.

## Production identity cross-check
- GitHub repository: `Sk1py-cmd/bir-qadam`.
- Production Vercel domain: `bir-qadam-blond.vercel.app`, current deployment on `main` commit `3335974cf21e2c59170996e4bc594b18f857bbff` (READY).
- Production Vercel project `bir-qadam`: `BQ_DATABASE_NAME=neondb`; a `DATABASE_URL` variable exists for **production only**, not for this PR's preview branch. Its value was never inspected.
- Connected Neon project: `bir-qadam-db`, database `neondb`, PostgreSQL 18; default Neon branch `main`.
- The production Vercel runtime connection string was **not decrypted or directly compared** with the Neon project's endpoint. The match is strongly corroborated by identical application migration filenames and database name, but release must confirm the target connection in a trusted environment.

## Actual live migration history

Canonical schema in PR #18 contains **29** migrations, one of which is the new `030_driver_vehicle_media.sql`.
Database history has **21** entries. Seven of the **28 preceding canonical migrations are missing**:

| Missing migration | Concrete risk / current catalog result |
|---|---|
| `018_customer_checkout_foundation.sql` | `customer_sessions` absent; also changes order-item source and order constraints |
| `019_partner_portal_sessions.sql` | `partner_sessions` absent |
| `021_city_rides.sql` | `city_rides` absent; changes driver city-online field |
| `022_courier_delivery_foundation.sql` | `courier_accounts` and `courier_sessions` absent; `delivery_assignments` exists |
| `023_customer_classifieds_foundation.sql` | `classified_ads` already exists; migration drops/recreates ad/audit constraints |
| `024_classified_ad_photos.sql` | `classified_ad_media` absent |
| `025_classified_ten_photos.sql` | Depends on classified-ad media from 024; updates position constraint |

Also `driver_vehicle_media` is absent and migration `030_driver_vehicle_media.sql` is not in history.

**Do not simply run `npm run db:migrate` on production.** The manifest-driven runner would attempt all eight missing migrations (including 030) in canonical order, not just the additive vehicle photo table. Some earlier migrations alter existing tables and constraints and must be reviewed against current data first.

## Backup evidence and release checks
- Neon currently lists **zero snapshots** for the connected project.
- Neon project metadata reports `history_retention_seconds=21600` (six hours), which is *not* a substitute for a verified independent recovery point.
- GitHub Actions hosted CI jobs are still failing to start (no steps), in line with the account's billing/usage block. Vercel READY and disposable PostgreSQL tests are not a substitute for real PG18 and browser checks.
- Preview branch `fix/admin-unified-access-market-media` does not have a database connection, so production login cannot be validated at that preview URL.

## Safe remediation order

1. Confirm in the trusted production environment that its `DATABASE_URL` resolves to the intended Neon project and `current_database()=neondb` without showing secrets.
2. Create a verified backup or snapshot and document its restore path, recovery window, and any incremental billing before touching schema. **No snapshot was created during this audit.**
3. On an isolated copy of the live schema and representative data, analyze/check migrations 018, 019, 021, 022, 023, 024 and 025, including data-constraint compatibility. Resolve their historical omission without manually fabricating migration-history entries.
4. Test the full set (including new 030) on that isolated branch, compare catalog changes, and verify existing Super Admin access, regional restrictions, orders, partner images, drivers and classified moderation.
5. Confirm GitHub CI and real browser/mobile checks, get explicit production migration approval, and use a short controlled release window with rollback instructions.
6. Before any production change, run read-only `npm run db:preflight:admin` from `services/api` with production `DATABASE_URL`, `BQ_DATABASE_NAME=neondb`, and `BQ_EXPECT_DATABASE=neondb`. On today's database this **must fail closed** because seven prerequisites are missing.
7. Only after preflight passes should production migrations, release of PR #18 to `main`, smoke testing and traffic cutover be considered.

## Changes made during the audit
**None** to production Neon data/schema, credentials, payment flags, app deployment, domain, or GitHub `main`. Inspection was read-only. Report and any safety improvements may be committed only to the PR's feature branch.


## Further read-only inventory and Neon backup costs

Read-only schema checks confirmed that `orders`, `order_items`, `drivers`, `classified_ads`, `classified_admin_events`, and `delivery_assignments` exist. Their dependent objects from missing canonical migrations are still absent. In the inspected database, counts were:
- 0 order items / 0 orders
- 0 drivers
- 0 classifieds / 0 classified moderation events
- 0 delivery assignments
- 0 records conflicting with the proposed classified status/action checks.

This reduces existing-data constraint risk, **but does not prove migration success**: each migration must still run on an isolated clone of the actual branch and be checked for compatibility.

Neon metadata: default database branch `br-tiny-wave-bby1b8yw` and eight existing branches overall. In November 2026, the public [Neon pricing page](https://neon.com/pricing) indicates Free includes 10 branches and one snapshot, while Launch/Scale charge snapshot storage approximately $0.09 per GB-month. Main branch reported logical size approximately 41.5 MB (not necessarily the exact billable snapshot size). The account-specific organization plan could **not** be retrieved via the available provider actions, so a precise dollar charge cannot be guaranteed. No new snapshot or branch was created by this follow-up review.

**Next action when plan/cost is approved:** Create one named recovery snapshot of default branch before schema tests. Restore it into one isolated, explicitly named QA branch, run 018/019/021/022/023/024/025 and 030 there in canonical order, and inspect the schema and protected app flows. Do not apply changes to `main`. Verify snapshot restore and expiry details before declaring backup complete.
