# BIR QADAM — Admin media PR #18: production release checklist

Status: **release candidate / not deployed to production**. This is the documented handoff, not approval to modify the live database.

## Scope
- Super Admin and regional-admin authorization/territory checks, applications and partner management.
- Admin partner logo, cover and up to six gallery images selected from phone/computer.
- New private driver car photo (single JPEG, PNG or WebP; max 1 MiB after client compression).
- Classified image editing and moderation.
- New additive canonical database migration: `030_driver_vehicle_media.sql`.

## Current evidence
- Vercel preview build and TypeScript checks passed on isolated DB, including 29 canonical migrations and real Next.js HTTP integration tests.
- Last known validated preview for driver photos: `https://bir-qadam-riuej3cb7-sk1py-cmds-projects.vercel.app` at `cb168d5` (subsequent release-guard commits require their own build).
- GitHub Actions hosted checks are **not green**: account Actions spending/billing restrictions prevented jobs from starting. Browser/PG16 checks are not yet complete.
- Vercel preview for this feature branch has **no DATABASE_URL**, so real Super Admin login at the preview URL is not expected to work.
- Preview tests use a disposable PostgreSQL-WASM database. They do not certify live database state.

## Release gates (all mandatory)
1. **Confirm live target**: identify the actual production Postgres database (not just the Neon connection host). Web runtime may use `BQ_DATABASE_NAME` to select a named database. Never share credentials in an issue or chat.
2. **Read-only preflight**: in a trusted terminal with the production `DATABASE_URL` and matching `BQ_DATABASE_NAME` configured, run from `services/api`:
   ```sh
   npm run db:preflight:admin
   ```
   Optional `BQ_EXPECT_DATABASE` makes the check fail when the selected database name is wrong. The preflight prints the selected database name, checks 28 prior canonical migrations, driver schema and photo-table status; it never alters data. Stop immediately if it says **BLOCKED**. Do not guess from a connection URL that migrations target the same DB as the web app.
3. **Backup and restore plan**: take and independently verify a recoverable backup/snapshot of the target database before any schema operation. Determine the correct restored-branch process with the DB owner.
4. **Migration in a controlled window**: only after (2) passes and the backup is confirmed, run `npm run db:migrate` in the trusted environment, with the identical database target. The migration runner is NOT limited to #030 if earlier migrations are missing, which is why step (2) is essential. Confirm that `030_driver_vehicle_media.sql` is in migration history and `driver_vehicle_media` exists. No existing driver rows are changed by the additive migration.
5. **Smoke checks on target**: run `npm run db:check` after migration. Check Super Admin login; existing admins, regional permissions, partner creation/approval, logo/cover/gallery upload, driver creation (default disabled), vehicle photo upload/delete, classified moderation and mobile layout. Use test records and clean them up through the supported interfaces if authorized.
6. **CI and browser checks**: restore GitHub Actions by resolving account billing restrictions; require PG16/workflow checks and a real mobile/browser flow before merging. A Vercel READY preview alone is not sufficient.
7. **Deploy**: merge approved PR #18 to `main` using the expected latest head SHA, check new production Vercel deployment, then verify the flows again on the live domain.

## Fail-safe behavior
- Prior to migration #030, the driver directory remains readable; the photo picker is disabled and explains that photo upload requires a database upgrade.
- Partner photos remain subject to moderation; changing approved partner images deactivates the listing until reapproval. Driver photo upload must not activate a driver.
- No payment features, mobile APK publishing, or new customer ordering should be enabled by this admin release.
- If the live deployment misbehaves, roll back the **application** to the previous READY production deployment. Leave the additive photo table intact to preserve images; do not drop tables or delete uploads as a casual rollback.
- Do not change the primary database, payments, production domain or `main` as part of preview-only validation.
