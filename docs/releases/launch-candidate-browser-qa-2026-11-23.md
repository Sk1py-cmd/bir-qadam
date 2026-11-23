# BIR QADAM — launch-candidate web/browser QA (2026-11-23)

## Scope and result

**Partial release gate passed for publicly reachable pages and unauthenticated security behavior; production switch has NOT been performed.**

- Source code tested: GitHub `main` commit `b32116ca4281d654e5702499c63ae7418e1f67fa`.
- Vercel project: `bir-qadam` / `prj_h3Bd6dWFEGVjRSPnrGCY2PcZPtDA`.
- Tested deployment `dpl_3yPLfvpq4mudEi6SNqzyj9mePi5L`: READY, preview from `release/launch-candidate-20261123` connected to isolated Neon QA branch `br-shiny-base-bb7z18ox`; deployed exact commit above.
- Refreshed candidate deployment `dpl_3zRffxC1FarSeCJybwysE2dbJnzV`: READY, **same commit**, preview scoped `DATABASE_URL` updated to newer isolated Neon rehearsal branch `br-shiny-meadow-bbldoya3`, whose schema was migrated from a copy of the current production DB. This avoids using production for browser QA and is suitable for checking the latest Super Admin password without sharing it.
- Production Vercel alias still points at older `8774b50` deployment, and the production build hold in `apps/web/vercel.json` remains in place.

## Browser checks completed on first READY candidate

A temporary authenticated Vercel share link and an ephemeral sandbox were used for **Playwright 1.65.1 / Chromium Headless Shell 159**. The share link was time-limited; do not copy credentials or links into issues.

**21 browser visits**: widths **390 (mobile), 834 (tablet), 1440 (desktop)**; routes `/`, `/services`, `/shops`, `/settings`, `/admin/login`, `/admin` and `/admin/settings`.

- 21/21 returned HTTP 200 when following application navigation, on the expected Vercel deployment hostname.
- 0 observed horizontal overflows, 0 broken loaded images, 0 uncaught browser JavaScript errors.
- At all three widths, visiting `/admin` or `/admin/settings` while unauthenticated redirected to `/admin/login`.
- These results validate page rendering and route protection, **not** fidelity to the Figma design or authenticated dashboard functionality.

## API checks

Using the protected preview of the same commit, successful read-only GET requests included `/api/catalog`, `/api/market/partners`, `/api/market/offers` and `/api/market/classifieds`: **HTTP 200**.

Without an application admin session, `/api/admin/session`, `/api/admin/capabilities`, `/api/admin/partners` and `/api/admin/drivers` returned **401**, and `/api/admin/access` returned **403**.

`/api/orders`, `/api/partner/session` and `/api/partner/workspace` returned **503 intentionally** because their features were disabled by release flags. These are not unhandled database errors and must remain disabled until customer/partner identity, payments, and delivery E2E checks pass.

Both candidate builds passed a read-only Vercel build gate against their isolated QA Neon databases: **29 canonical migrations and 98 required columns in 21 checked tables**. The newest candidate build reached READY after switching to the freshly copied QA database.

## Outstanding hard launch gates

- **Positive, real authenticated Super Admin login** on the refreshed QA candidate, and checking the admin dashboard, settings, media uploader and rights inside a browser. The existing password must not be sent to ChatGPT or committed to GitHub.
- Creating/signing in as a regional administrator, checking district scoping and media uploads against QA only.
- Confirmed visual review at mobile/tablet/desktop breakpoints for signed-in admin and client UI.
- Populating legitimate partners/drivers: production has no business inventory at present.
- Native Android/iOS installation and payment/OTP/courier verification; no claim they have passed.

## Safety and recovery

- No production app aliases changed and no migrations or user accounts were modified by these browser tests.
- Production flags `BQ_CUSTOMER_ORDERING_ENABLED=false`, `BQ_PARTNER_PORTAL_ENABLED=false`, `BQ_DELIVERY_ENABLED=false` remain explicit.
- Earlier production schema upgrade and backup material: `docs/releases/production-neon-migrations-2026-11-23.md`.
- Do not promote until authenticated admin smoke has passed. If this gate passes, stage/verify a production-environment build before promoting a tested deployment; retain a rollback path.
