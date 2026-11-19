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
