# BIR QADAM — Neon restored-snapshot migration QA (2026-11-23)

**Scope:** isolated database QA only. **Production release: STILL ON HOLD.**

## Targets and provenance
- Project: Neon `bir-qadam-db` (`soft-forest-15001658`).
- Verified manual recovery snapshot: `bir-qadam-pre-pr18-backup-2026-11-20`, ID `snap-sweet-sky-bblcrxdg`, source default Neon `main` branch `br-tiny-wave-bby1b8yw`, snapshot created 2026-11-20.
- Created separate **non-default, unprotected QA branch** via restore_snapshot with `finalize=false`: `qa-release-verify-2026-11-23`, ID `br-shiny-base-bb7z18ox`.
- Target database for every write in this QA: `neondb` **on the QA branch ID only**. No SQL writes were made to Neon default `main`.
- Recovery snapshot was preserved. This establishes that the snapshot can be restored into an isolated branch; **it does not constitute a production rollback drill**.
- The snapshot represents database state from 20 Nov, not necessarily every later live write.

## Applied on isolated snapshot only
Baseline: **21** rows in `schema_migrations` and 1 user, 0 orders, 0 order items, 0 drivers, 0 classified ads, 0 partner applications.

Applied the following exact checked-in canonical SQL files, one transaction per migration, recording their actual filenames in `schema_migrations` after each successful transaction:
1. `018_customer_checkout_foundation.sql`
2. `019_partner_portal_sessions.sql`
3. `021_city_rides.sql`
4. `022_courier_delivery_foundation.sql`
5. `023_customer_classifieds_foundation.sql`
6. `024_classified_ad_photos.sql`
7. `025_classified_ten_photos.sql`
8. `030_driver_vehicle_media.sql`

**Result: all eight transactions committed, 29/29 canonical migration filenames exactly match the code manifest (0 missing / 0 extra).**

## Read-only post-migration checks
- **All 98 required columns in the 21 tables** specified by `services/api/src/check-schema.ts` are present; 0 missing.
- All eight affected tables exist: `customer_sessions`, `partner_sessions`, `city_rides`, `courier_accounts`, `courier_sessions`, `buyer_delivery_confirmations`, `classified_ad_media`, `driver_vehicle_media`.
- Verified constraint definitions:
  - `chk_order_item_source_exactly_one`: exactly one of `product_id` / `offer_id`
  - `classified_ads_status_check`: pending / approved / rejected / closed
  - `classified_admin_events_action_check`: created / approved / rejected / returned_to_review / edited / closed
  - `classified_ad_media_position_check`: 0–9 positions
- Existing cloned data counts unchanged: 1 user, 0 orders, drivers, classified ads, partner applications.
- **Super Admin record and related password-hash record are present** (counts only; no account identifiers or secrets retrieved). Session inventory: 14 existing admin sessions, all expired, 3 revoked; none active. This does **not** test a fresh sign-in or application-layer session issuance.
- Independently rechecked Neon default production `neondb`: **still 21 migrations**, while QA is 29. No production migration applied.

## Release blockers (do not bypass)
1. Test authenticated live-PostgreSQL HTTP/browser flows against isolated staging (Super Admin, region/district admin, partner & classified moderation, photo upload, access revocation). Existing app's disposable PGlite HTTP tests are separate evidence, not a substitute for this.
2. Independently verify current live Vercel `DATABASE_URL` target privately, without exposing credentials or rotating production settings during QA.
3. Rehearse controlled recovery/rollback and review migration compatibility with current live data (not only the older Nov 20 snapshot). Prepare/approve a production migration window.
4. Confirm GitHub Actions hosted runners are available; browser / physical device checks remain outstanding.
5. **Do not remove** the production hold `apps/web/vercel.json` `ignoreCommand` before the above checks pass. Do not activate `BQ_CUSTOMER_ORDERING_ENABLED`, `BQ_PARTNER_PORTAL_ENABLED`, `BQ_DELIVERY_ENABLED`, public OTP, or payments.

## Remaining steps
- Keep the dedicated `qa-release-verify-2026-11-23` branch for authenticated isolated QA, then explicitly clean it up when no longer needed.
- Production database, current production deployment, and payment flags are unchanged by this exercise.
