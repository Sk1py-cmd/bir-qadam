# BIR QADAM — Staging database and preview runbook
Updated: 17 November 2026

## Implemented

- Neon project: `soft-forest-15001658` (existing project, unchanged primary branch)
- Neon non-primary branch: `br-sweet-shadow-bb56lgtg`
- **New database:** `birqadam_preview` — created empty, separate from `neondb` and `birqadam`
- **Database role:** `bq_preview_web_rw` with access to public schema tables in `birqadam_preview`. Verified it cannot SELECT the `users` table in the non-preview database.
- Existing migration files `001`–`014`, `016`–`019` applied on `birqadam_preview` (18 entries, 37 public tables). The repository does not have a `015` migration filename.
- Verified `users=0`, `partners=0`, `orders=0`, `customer_sessions=0`. No seeded fictional merchants or customer accounts.
- Vercel project: `prj_h3Bd6dWFEGVjRSPnrGCY2PcZPtDA`.
- Vercel `DATABASE_URL` is encrypted and available **only** for Preview deployments from `feature/mobile-regional-catalog-design`. The Production `DATABASE_URL` and `BQ_DATABASE_NAME` were not changed.
- The latest preview website returns HTTP **200** for home, shops, restaurants, education, `/api/market/partners` and `/api/market/classifieds`. Catalogs return empty data because this staging DB has no partners or listings.
- `GET /api/partner/workspace` remains HTTP **503 partner_portal_not_launched**; actual orders are also feature gated and remain off.

## Rules

1. Do not set `BQ_CUSTOMER_ORDERING_ENABLED` or `BQ_PARTNER_PORTAL_ENABLED` until a real SMS OTP provider, verified customer and partner sessions, and courier authorization exist.
2. Never insert real users, passwords or business contacts in the staging DB without consent. Never copy production database data into the preview database.
3. The Vercel Preview deployment is behind deployment protection. Its shared browser link is **not** a public native mobile API endpoint; do not embed a preview bypass/share token or privileged password in the Expo binary.
4. Android preview builds use the separate catalog origin https://bir-qadam-catalog-staging.vercel.app. The standalone Vercel project `bir-qadam-catalog-staging` runs the shared public handlers against `birqadam_preview` using `bq_mobile_catalog_ro`, with SELECT on the six catalog tables. The protected staff website has its own URL. Recreate the API deployment source from the feature checkout using `node apps/web/scripts/export-mobile-catalog.mjs`; the command prints a temporary directory. Deploy that directory to the catalog staging project with the existing encrypted database connection. Only the public origin belongs in the Android binary.
5. After configuring EAS/Expo owner and native signing, build and test Android APK, iOS simulator and signed iOS builds on actual devices.
6. To test the partner administrator flow, create approved staging businesses using verified and consented test accounts, not manufactured real-business claims.
7. Do not merge draft PR #4 or publish to production until device testing, authentication, and critical order/payment/delivery reviews are complete.

## Next work

- Integrate an agreed licensed Uzbekistan SMS OTP provider (server secrets are not in this repo or chat).
- Trusted issuance/revocation of owner/customer sessions and native token storage in Expo SecureStore.
- Partner offer management restricted to the verified owner, courier assignment and verified delivery events.
- Financial settlement, payment callback, cancellation/refund and consistent pricing/delivery fees.
- End-to-end native+web staging test with consented testers, then production rollout only with approval.
