# BIR QADAM — central and regional administrator readiness

Status: **source ready for staging review, database migration not applied to production** (19 Nov 2026).

## Existing state verified in Neon production
- 34 public tables; 8 migrations recorded; some tables exist without migration records, so do not blindly run all missing migrations.
- 1 real platform-owner account, 0 regional admins, 0 partners, 0 orders.
- `partners.region_code` and `admin_territory_assignments` are absent.
- Public partner catalog returned HTTP 503 before the read-only legacy compatibility patch.
- Main production database remains unchanged.

## Added
- Usernames + passwords for new regional admins, no phone required; existing phone-only regional admins still compatible.
- Schema updates `026_regional_admin_username.sql` and `027_admin_district_scopes.sql` keeps the sole platform owner unique and requires unique lowercase usernames, while allowing regional admin login.
- A guarded account creation endpoint restricted to the **actual authenticated platform owner**, requiring a valid Uzbekistan region and explicit permission. Account, credential hash, and region assignment are inserted atomically; failed assignment rolls back the entire transaction.
- Central `/admin/access` screen can list accounts and explicitly reports when the schema needs updating. It shows a compact 3-language create form, disables writes until both the territory and username migrations exist, and never displays a fake success.
- `/api/admin/session` accepts username for platform owner **or** assigned admin; old phone-based administrator logins still work.
- Read-only public catalogue and Super Admin partner/application lists tolerate legacy rows with no `region_code` using `to_jsonb`; such rows have a null region, not a guessed city-to-region assignment. Region admins only see explicitly assigned regions.
- Account passwords are hashed with scrypt; newly created admins have no unrestricted data access by default.

## Release gates
1. Verify the migration records on a **production clone**; do not replay unrelated schema changes over already existing tables.
2. Ensure the canonical `009_marketplace_admin`, `010_partner_profiles_offers`, `011_partner_applications`, `012_partner_application_photos`, `013_partner_media`, `014_admin_password_security`, `016_partner_region_code`, `017_admin_territory_assignments`, `026_regional_admin_username`, and `027_admin_district_scopes` changes match the existing production schema before applying them.
3. Run a true authenticated HTTP test with the platform owner and two **consented** staff accounts: create, sign in, wrong password, duplicate username, regional create/approve, cross-region rejection, revoke, password rotation.
4. Review and explicitly approve a **backed-up production migration**, separate from code deployment. Until then the account-creation form must remain disabled.
5. Do not enable customer orders, partner OTP, delivery, payment, fee collection, or migration jobs automatically.

## Test database evidence
An expiring production-derived Neon **clone** `br-soft-dawn-bbxy04ul` accepted the 026 identity/unique-index migration, 017 territorial-permission table, 020 application regions, and all five SQL statements of migration 027. These tests did not write to the primary production branch. No real administrator credentials were created and no real user was promoted. Full HTTP authentication remains pending a consented staging account and production migration authorization.

## Production administrative schema rollout — 19 November 2026
The default Neon database initially had eight recorded migrations, one platform owner, no regional admins, no partners or orders. A pre-change restore-point branch `backup-before-admin-rollout-2026-11-19` (`br-flat-surf-bbgi1wx9`) was created as a persistent snapshot without compute or expiry.

A separate Neon production-derived branch (`br-divine-butterfly-bblurb7p`) successfully applied and tested the 11 selective migrations 009–014, 016, 017, 020, 026 and 027. The identical set was then applied atomically to production with a baseline guard and all 55 statements succeeded. Database records rose to 19 migrations; owner account and record counts were unchanged. Regional catalog and territory queries were verified with SQL EXPLAIN. A later additive audit migration 028 records who revokes admin grants, with no billing dependency; verify its presence before using the district-permissions screen.

The primary owner signs in at `/admin/login`, creates username/password staff accounts and a region grant under `/admin/access`, and manages optional districts at `/admin/territories`. No administrator accounts were created automatically. Full UI login testing still requires a genuine owner session; the assistant never requests account passwords.

**Remaining gates:** payments, tariff charging, customer ordering, partner OTP, courier operations and signed native mobile apps remain disabled or incomplete. Migrations 018, 019 and 021–025 have not been applied to production. Never run the unfiltered migration command without a separate schema review.
