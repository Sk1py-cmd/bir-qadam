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


## Snapshot and restored-branch schema exercise (20 November 2026)

The existing Neon organization plan was confirmed **Free** in the Neon Console UI. The [Neon pricing table](https://neon.com/pricing) includes one snapshot and up to 10 branches per project on Free. There had been no snapshots, and the original project had eight branches before this exercise.

**Backup snapshot created and verified in Neon:**
- Snapshot name: `bir-qadam-pre-pr18-backup-2026-11-20`
- Snapshot ID: `snap-sweet-sky-bblcrxdg`
- Original production branch: `main` (`br-tiny-wave-bby1b8yw`)
- Created at 2026-11-20T15:53:11Z.
- Neon snapshot listing confirms the snapshot exists.

**Isolated snapshot restoration (never finalized onto production):**
- QA branch name: `qa-pr18-from-snapshot-2026-11-20`
- QA branch ID: `br-gentle-frog-bbte15c2`.
- Created by `restore_snapshot(finalize=false)`, so the production branch was not replaced.
- Initial QA migration count was 21, matching the original source branch.

**Missing migration trial: PASS, isolated QA branch only.** Used Neon transactional SQL execution in canonical order; each migration and its history entry was committed as a single transaction:
1. `018_customer_checkout_foundation.sql` — PASS (16 SQL statements + history record)
2. `019_partner_portal_sessions.sql` — PASS
3. `021_city_rides.sql` — PASS
4. `022_courier_delivery_foundation.sql` — PASS
5. `023_customer_classifieds_foundation.sql` — PASS
6. `024_classified_ad_photos.sql` — PASS
7. `025_classified_ten_photos.sql` — PASS
8. `030_driver_vehicle_media.sql` — PASS

**Post-test verification:** QA reports **29** applied migration records; tables `customer_sessions`, `partner_sessions`, `city_rides`, `courier_accounts`, `classified_ad_media`, `driver_vehicle_media` exist. Both the classifieds status check and order-item source check are installed and validated.

**Production remains unchanged:** live `neondb` still reports **21** migration records and no `driver_vehicle_media` table. No rows, passwords, application runtime flags, payments, or `main` GitHub branch were modified.

**Still needed before production release:** the snapshot has not yet been restored as a complete application running with a browser and Postgres-backed super-admin sign-in; GitHub-hosted CI is blocked by billing. Independently verify the production database connection endpoint without revealing its secret. Obtain explicit authorization for a controlled application/database release, with a restore drill and rollback plan. Maintain the snapshot; do not delete it during cleanup.


## PostgreSQL 18 runtime contract exercises (20 November 2026)

**Target: Neon restored QA branch only** (`br-gentle-frog-bbte15c2`, `neondb`); not a production release.

Executed controlled, cleanup-on-success PL/pgSQL tests directly on *real Neon PostgreSQL 18* (not PGlite):
- **Driver vehicle media PASS:** insert disabled test driver with a genuine small PNG, verify byte storage and unchanged disabled status, verify the database rejects `application/pdf` and a file larger than 1 MiB, update the image and confirm FK cascade on deletion.
- **Admin session database contract PASS:** insert a temporary session record for an existing Super Admin, confirm the active-session query is true, then confirm revoked and expired sessions are not usable, and remove the temporary record. The database correctly disallowed setting expiry before creation; the test was corrected to use a valid historical creation time.
- **Partner image database contract PASS:** insert temporary owner and partner, store one logo, one cover and six gallery images, check new partner inactive, duplicate logo position rejected and invalid MIME rejected, then delete all temporary records.
- **Regional permission database contract PASS:** create temporary review-only district administrator and grant, check review permission in the assigned district; publishing and neighboring-district access denied; after revocation access denied. Remove the temporary account/grant.
- **Clean state verified afterward:** QA remained at 29 migrations, one original user, zero partners, zero drivers, zero vehicle images, zero grants. Existing `admin_sessions` count **14**, inherited from source snapshot (all QA test-created sessions removed). Production remains at 21 migrations with no driver media table.

**Boundary of evidence:** These are SQL-backed authorization/constraint tests, *not an actual browser/HTTP login using a real PG18 connection*. Next.js route-level HTTP tests still only run against disposable PGlite. GitHub Actions hosted PostgreSQL/browser jobs remain blocked by account billing controls.

**Security requirement for any subsequent online QA deployment:** This restored copy includes production-origin credential hashes and 14 cloned session records. Do **not** expose this copied database to a publicly accessible Vercel preview or share privileged connection strings. Build a clean synthetic-data QA database/branch with separate temporary test credentials and no cloned valid sessions, plus deployment protection, before doing real HTTP/browser tests. The branch is not currently wired to preview Vercel and no secret was copied into Vercel.


## Synthetic QA database and protected preview smoke (20 November 2026)

**New, fully isolated synthetic database created and migrated:**
- Parent Neon project: `bir-qadam-db` (`soft-forest-15001658`), non-default QA branch `br-gentle-frog-bbte15c2`, not production `main`.
- **Database:** `bq_pr18_synthetic_qa` (new/empty before migration). All **29 canonical SQL migrations** applied transactionally from migration 001 onward. This database is separate from the snapshot-restored `neondb` and does **not** contain its users/sessions.
- **Seed:** one *synthetic* test Super Admin `qa_pr18_owner` with independently generated salted scrypt password hash, no other users, no admin sessions, zero partners/drivers. Password is intentionally **not recorded in GitHub**.
- **Least privilege:** dedicated `bq_pr18_qa_app` Postgres role with `read_write` restricted to `bq_pr18_synthetic_qa`; verified CONNECT, public schema USAGE and DML on users, admin sessions and driver vehicle media.
- **Secrets:** branch-specific Vercel Preview `DATABASE_URL` stored as encrypted variable, and `BQ_DATABASE_NAME=bq_pr18_synthetic_qa`; both **only** for Git ref `fix/admin-unified-access-market-media`. Neither production environment variables nor `main` were altered.

**Protected Vercel smoke:**
- New READY preview at `https://bir-qadam-ihqtrecbe-sk1py-cmds-projects.vercel.app` (PR commit `92d7e8ea0c487c29e784f37a8c1e940f88a705c2`).
- Vercel project has SSO deployment protection enabled on previews (`ssoProtection.enabled=true`, `deploymentType=all_except_custom_domains`).
- Protected preview `GET /admin/login` returned **200 HTML**. Authenticated preview fetch `GET /api/market/partners?kind=store` returned **200 JSON** `{"data":[],"has_more":false}`. This confirms Next.js can query the real isolated PostgreSQL through its deployment connection.
- Full **POST /api/admin/session**, vehicle create/photo upload via HTTP, and real mobile-browser interactions remain **NOT EXECUTED** with this live PG connection; the available remote execution pathway rejected an attempt requiring credential-bearing web requests. The ephemeral sandbox session was immediately **stopped** to avoid extra resource usage. SQL-level real PG18 security/media tests and disposable-PGlite HTTP tests remain green and distinct.
- GitHub Actions still fails before executing jobs due to account billing controls; no release authorization or merge.

**Production cross-check:** original Neon `neondb` on default branch still has 21 migration history rows and no `driver_vehicle_media` table. Production app domain and `main` remain unchanged. Existing manual Neon snapshot retained.

**Release gate:** complete real-PG authenticated HTTP and browser workflow in a secure execution environment, restore CI, then obtain explicit controlled production migration/deploy approval. Do not copy synthetic credentials into a production project/environment or turn on payments.

**Cross-database privilege verification:** The scoped QA app role can connect to the older clone database via PostgreSQL's default CONNECT permission, but it has **no SELECT privilege** on the clone's `users`, `admin_sessions` or `admin_credentials` tables. Its write permissions were verified only on the clean synthetic database.
