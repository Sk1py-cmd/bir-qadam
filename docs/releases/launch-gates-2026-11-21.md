# BIR QADAM — release gates, 21 November 2026

**Decision: HOLD production release.** This document records verifiable launch blockers for the customer website, regional administrator, Super Admin, and Expo Android/iOS clients. It does not authorize any production migration or enable payments.

## Verified environments

| Surface | State | Evidence / boundary |
|---|---|---|
| Vercel Production | Existing old release on `main` (`3335974c...`); live domain `bir-qadam-blond.vercel.app` | Do not assume preview changes are live |
| Frontend/admin candidate | Latest release branch `fix/admin-unified-access-market-media`, PR #18 remains draft | Next.js, role-scoped administrative routes, partner publishing, customer search |
| Database production | Neon `bir-qadam-db`, default branch `main`, DB `neondb` | **21 applied canonical migrations** as of 21 Nov 2026 |
| Database synthetic QA | Neon nondefault branch `br-gentle-frog-bbte15c2`, DB `bq_pr18_synthetic_qa` | **29 applied canonical migrations**; separate from production and restored snapshot DB |
| Recovery | Neon manual snapshot `bir-qadam-pre-pr18-backup-2026-11-20` (`snap-sweet-sky-bblcrxdg`) exists | Snapshot existence checked, but restore drill and live-cutover recovery still require confirmation |

The **eight migrations absent from production** are `018_customer_checkout_foundation.sql`, `019_partner_portal_sessions.sql`, `021_city_rides.sql`, `022_courier_delivery_foundation.sql`, `023_customer_classifieds_foundation.sql`, `024_classified_ad_photos.sql`, `025_classified_ten_photos.sql`, and `030_driver_vehicle_media.sql`. Several change existing constraints, so **do not run the general migration runner against production** until history, data compatibility, and rollback are independently reviewed. Previously recorded migrations may have functional schema overlap; the history must not be fabricated or manually marked applied.

## Browser/backend blockers

1. Confirm (without exposing any URL credentials) the deployed Vercel Production database points to the intended Neon project and database.
2. Verify real PostgreSQL authenticated flows for Super Admin, region/district administrator, verified customer, partner, partner upload moderation, classified moderation, and order-readiness. Disposable PGlite HTTP tests already pass, but do **not** replace real PG + browser checks.
3. Check create/review/publish/unpublish/search for the new service categories using synthetic QA identities only. Ensure a regional administrator cannot access a neighboring district and the review-only role cannot publish.
4. Release toggles such as `BQ_CUSTOMER_ORDERING_ENABLED`, `BQ_PARTNER_PORTAL_ENABLED`, and `BQ_DELIVERY_ENABLED` must remain off until all dependent sessions, OTP, fulfillment and callbacks are independently tested. Do not reactivate the incompatible legacy partner session routes.
5. GitHub-hosted CI is blocked *before steps run*. Example `44905853241` (21 Nov) completed in failure with `steps=[]`. This requires account-level GitHub Actions/billing/runner investigation; changing YAML will not cure unavailable runners.

## Native Android/iOS blockers

1. `apps/mobile/app.json` has `extra.eas.projectId=null`. Associate a verified Expo/EAS project before requesting cloud EAS builds. Store-signing profiles and Apple/Google publication ownership have not been verified.
2. Set a public **synthetic-data** HTTPS staging deployment for native testing; a Vercel SSO-protected Preview is not a usable mobile API origin. Never embed the database URL, admin session cookies, bypass tokens, OTP secrets, payment keys or private customer data in Expo public variables.
3. GitHub Actions repository variable `BQ_MOBILE_STAGING_URL` must point at that one verified origin. Both Android and iOS workflows now use that same value and run `node apps/mobile/scripts/verify-staging-url.mjs` **before** native builds.
4. After GitHub runners are functional, produce a real Android installable APK with emulator first-launch and an iOS simulator build. Then test on actual tablet/phone sizes and obtain appropriate signing for store distribution. An Expo JS parse test is **not** an APK/IPA test.

## Release procedure (not yet authorized for execution)

1. Get a successful GitHub Actions PostgreSQL + real browser E2E run and native tests; rectify account billing/runner block.
2. Maintain a known-valid recovery snapshot, and rehearse restore on a separate isolated branch. Independently verify the intended Production database target and migration history.
3. Run **read-only** `cd services/api && BQ_EXPECT_DATABASE=neondb BQ_DATABASE_NAME=neondb npm run db:preflight:admin` using trusted production connection settings (configured privately, never pasted into logs or chat). It must fail closed while prerequisites are missing.
4. Plan and explicitly approve a controlled production migration window. Do not automatically rerun or skip conflicting statements. Never alter `schema_migrations` by hand to force a pass.
5. Only after the preflight passes, migration results and rollback are confirmed, merge PR #18 into `main`, deploy a reviewed production build, and smoke test live user/admin routes and basic partner listing read operations with release flags OFF.
6. After verified ownership/OTP/order/courier/payment flows pass on real PostgreSQL, individually and deliberately enable feature flags. Do not accidentally expose incomplete ordering, payments or legacy sessions.
7. Only after tested native builds and verified staging/mobile deep links, distribute Android/iOS previews and seek store publication.

**No production database writes, public cutover, payment activation, or release-branch merge occurred in this readiness work.**
