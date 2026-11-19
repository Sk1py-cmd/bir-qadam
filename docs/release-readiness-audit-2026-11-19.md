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
