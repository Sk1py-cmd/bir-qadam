# Regional administrator and billing implementation plan

## Confirmed business rules
- Platform owner (super_admin) assigns standard `admin` accounts to one or more regions, or specific districts within those regions.
- Regional administrators review and create partners only within granted territories.
- A standard admin can change local prices only when `can_manage_local_prices` was explicitly granted; default is **false**.
- The platform charges an owner-configurable, one-time connection fee and a recurring percentage. Ad placements and paid classifieds are separate configurable services.
- The monthly percentage **base is not yet decided**. The schema requires an explicit choice (`order_total` or `partner_revenue`); do not calculate or collect until configured.
- No invoices, card charges, subscription renewals, or payment confirmation are active in this migration.

## Before granting real regional access
1. Add verified `region_code` and optional `district_code` to applications and partner records; use explicit location selectors mapped to `UZ_REGIONS` and `UZ_PLACES`, never free-text inference.
2. Classify legacy partner/application rows manually. Unclassified records must be accessible only to the platform owner until assigned.
3. Implement a single backend authorization guard for each admin session: super admins have all-regions access, standard admins require an active matching territory grant. A district grant covers only that district; a region grant covers all its districts.
4. Apply the guard to **every** admin endpoint: application lists, decisions, photos/media, partners CRUD, offers, images, classifieds, drivers, finance, dashboards, and any exports. Enforce in SQL on each read/write, including `SELECT ... FOR UPDATE` inside approval transactions. Avoid accidental cross-region access from guessed IDs.
5. Only super_admin can grant/revoke territory permissions, and that mutation must record actor, previous state, and new state; reject self-assignment and assignment by other admins.
6. Build an accessible admin UI for territory assignments, separate connection, monthly, advertising and classified tariff controls; all forms should display currency, percentage base, and effective date.
7. Regional price edit APIs must verify both territory and `can_manage_local_prices`; preserve historical tariff rows, reject overlapping active pricing, and keep a full audit trail.
8. Payment records require independent authorization, idempotency, receipt verification and reconciliation before granting paid access. Never treat an admin's unverified flag as proof of an actual transfer.
9. Add automated tests for cross-region access, missing assignment, expired/revoked grants, partner approval, photos, local price editing, race conditions and audit log consistency.
10. Apply migration `009_regional_admin_billing.sql` through the backend's migration runner in a controlled environment and then smoke-test, before production rollout.

## Current safe state
Schema and migration registration only. **Not an active regional authorization implementation**. Do not enable regional admin roles or payments from this PR alone. The existing admin APIs still need the restrictions in items 1–9.
