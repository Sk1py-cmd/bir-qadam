# BIR QADAM — release readiness check (19 Nov 2026)

This is an audit, **not a release sign-off**. Never automatically run the production migration runner or enable payment/OTP/order flags.

## Read-only PostgreSQL findings
- Neon project `soft-forest-15001658`, database `neondb` on default branch: 34 public tables, 8 entries recorded in `schema_migrations` (001–008). Multiple later tables exist without corresponding recorded migration filenames; do not rely on counts alone or replay the full runner on production.
- Production `partners.region_code` is **missing**. The current public `/api/market/partners` SQL requires that column, and the production route returned HTTP 503. A separate short-lived branch cloned from production was used to add just `partners.region_code` as a non-destructive schema test; the catalogue SELECT compiled on that branch. Production schema was **not modified**.
- Isolated staging branch `br-sweet-shadow-bb56lgtg`, database `birqadam_preview`: 38 tables and 20 recorded migrations (001–014 plus 016–021), with `partner_sessions` and `customer_sessions`. New migrations 022–025 have not been validated against that database; do not apply them without reviewing existing constraints.
- Production lacks both `partner_sessions` (verified OTP) and `partner_portal_sessions` (legacy invitation/password) tables. Staging lacks the legacy invitation/password tables by design.

## Auth findings / code mitigation
- Previously merged password/invitation routes used the same `bq_partner_session` cookie name as the verified OTP design, while querying **different** session tables. They were not feature gated. This audit disables all 11 legacy handlers unconditionally until an explicit reconciled model and real acceptance tests exist.
- Newer verified owner routes remain off unless `BQ_PARTNER_PORTAL_ENABLED=true`; OTP issuer/provider and cross-user role integration are still unimplemented.
- Partner store product create/edit routes now require re-approval: products are inserted inactive; changing price sets `is_active=false`.

## Mobile and financial state
- Current GitHub-hosted Android/iOS build workflows and database PostgreSQL CI jobs failed before entering any job steps. A manual rerun of the PostgreSQL smoke job also failed before steps; not evidence of a JS/compiler failure.
- Next.js/TypeScript and JavaScript syntax tests passed via Vercel. Metro exports, Android release APK and Xcode simulator/binary build remain separate checks.
- No Payme/Click payment callbacks or settlement ledger are implemented. No real payment or commission claim is made. `BQ_CUSTOMER_ORDERING_ENABLED`, `BQ_PARTNER_PORTAL_ENABLED`, and `BQ_DELIVERY_ENABLED` remain unset. Pricing configuration is not payment collection.

## Required before production DB migration
1. Inventory currently **applied** migrations against existing tables/constraints and active route queries, then make a versioned idempotent compatibility migration.
2. Run it on an isolated copy of production and review PostgreSQL constraints, unauthorized cross-region access, and two-owner session isolation.
3. Verify a trusted Uzbekistan SMS OTP provider, safe native token issuance, payment callbacks, refunds and verified delivery proof.
4. Complete Expo Metro Android+iOS bundles and signed device tests; fix GitHub Actions runner scheduling.
5. Approve a controlled, backed-up production migration and progressive feature rollout separately.

## Verification executed on 19 Nov (additional evidence)
- **Temporary database clone** from primary Neon branch: `br-soft-dawn-bbxy04ul`, scheduled to expire 21 Nov 2026 (UTC). Initially `partners.region_code` was absent; an additive `ADD COLUMN` was executed **only on the clone**, then a representative production public-partner query passed PostgreSQL EXPLAIN. The default production branch still has no `partners.region_code`.
- **Temporary authentication QA clone** of empty `birqadam_preview`: `br-restless-cloud-bb55ke2d`, expires 21 Nov 2026 (UTC). Two purely synthetic partner owners were created on the clone. SQL matching the verified-session predicate accepted their valid sessions, returned exactly one own company each, and rejected revoked, expired, mismatched-phone-verification and unknown tokens. This is **SQL-level verification**, not a real OTP login or HTTP test.
- Verified original isolated preview database stayed empty after the clone-only QA: `users=0`, `partners=0`, `partner_sessions=0`.
- Expo Metro JavaScript bundling passed in a **separate test-only Vercel branch**: Android exported successfully (789 modules), iOS exported successfully (791 modules) on commit `b774813`. This is not Gradle APK signing, Xcode simulator testing, or physical-device QA. The test-only build command is deliberately not in the production build.
- Release-safety preview on branch `fix/birqadam-release-safety-2026-11-19` compiled with static checks and no production DB writes. GitHub-hosted native and PostgreSQL jobs remain blocked before job steps; a rerun of `postgres-schema` also failed with zero executed steps.

## Additional staging validation (19 November 2026)
- **New SQL migrations 022–025 were tested only against the temporary Neon authentication QA clone** `br-restless-cloud-bb55ke2d`, never against the primary or shared staging databases. All 16 SQL statements across the four files succeeded inside one transaction. Verified expected courier/session/buyer-confirmation and classified-media columns exist and the ad statuses and image position (0–9) constraints match the new schema. This does not certify production upgrade compatibility or native operation.
- Two synthetic partner accounts on this QA clone passed the verified-owner scoping predicate; revoked, expired, mismatched verified-at and nonexistent session tokens were rejected. No user OTP was actually issued or processed.
- The GitHub Actions runner remains blocked at zero steps, including a retried PostgreSQL smoke run. As an alternative source-level check, a **test-only Vercel build** executed `npm run test:migrations` with 4/4 passing and API `tsc --noEmit`. The strict TypeScript check found an untyped helper in `migration-list.test.ts`; the helper was typed and the corrected test-only build passes both checks. This one-line fix is delivered via a separate reviewed PR.

## Updated status — Neon admin rollout, 19 November 2026
The earlier missing-region and eight-migration findings above describe the **before** state, not the current production state. A Neon restore-point branch `br-flat-surf-bbgi1wx9` was created and 11 selective admin/catalog migrations were applied to the default production database after clone verification. 19 migrations were then recorded, while the sole platform owner account, staff/business counts and active payment/order flags stayed unchanged. Public catalog API returned HTTP 200; billing and verified partner OTP remain unavailable.
