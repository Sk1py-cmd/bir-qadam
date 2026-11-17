# BIR QADAM — Super Admin and regional Admin workspaces (review required)

This change is on the preview branch, not in production. It enforces administrative **territory permissions on the server**. A mobile-friendly web admin is already available; an independent native admin client is **not** implemented.

## Permissions

| Ability | Super Admin | Admin |
|---|---|---|
| View nationwide dashboard totals | Yes | No |
| View assigned regional partner and order totals | Yes | Only assigned **partner-management** regions |
| List, add, edit, activate partners | Yes | Regions explicitly granted `can_manage_partners=true` |
| Manage partner photos, offers, and offer photos | Yes | Same verified partner-management region |
| View and review partner applications | Yes | Regions explicitly granted `can_review_applications=true` |
| View submitted application photos | Yes | Only applications within authorized review regions |
| Manage drivers | Yes | Not yet; future separate driver-management permission |
| Moderate classified ads | Yes | Not yet; no verified region field on these records |
| Change Super Admin password | Yes | No, already enforced by existing security endpoint |
| Access a different region by typing an ID or changing browser locale | Authorized if Super Admin | **Forbidden on the server**, regardless of UI |

Only an authenticated admin session from a secure HttpOnly cookie is considered. URL parameters, city names, client role labels and selected UI regions never assign rights.

The `admin_territory_assignments` table maps users to `region_code` and optional `district_code`. Existing records with district-only grants are **not** expanded to whole regions. All administrative changes in this phase operate only on explicitly granted *whole-region* assignments (`district_code IS NULL`). Expired/revoked grants, missing grants and missing schema cannot grant access.

An administrator may not move a partner to a region they do not manage. All photo and offer subroutes are checked too; protecting only the main partners page would be insufficient. Unassigned partner applications are reserved for Super Admin until a region can be verified.

## Migration + rollout requirements

1. Review the deployment's **production** migration ledger before changes. Some staged work uses extra `009`, `010`, and `015` files; avoid skipping required migrations or replaying incompatible ones.
2. Back up the database. On a **staging** branch, verify existing `partners.region_code`, `partner_applications.region_code`, and `admin_territory_assignments`. Migration `017_admin_territory_assignments.sql` creates the last table if absent; it never inserts an assignment.
3. All previous migrations and schema changes must be applied in a compatible order before deployment. **Do not deploy this code before schema readiness.**
4. Test one Super Admin and two regional Admin test sessions with grants in different regions. Confirm each cannot see/modify the other's partners/applications, files, offers, and analytics. Test revoked, district-only, and unassigned accounts.
5. Test drivers/classifieds mutations from a regular Admin: expected HTTP 403. All UI routes for these modules redirect regular Admin to their dashboard.
6. Confirm a mobile browser and desktop browser can use both admin panels with the same secure session protections. Test 320/390/768/1024/1440 px. The client mobile Expo app remains separate.
7. Do not merge or deploy to production until the schema and authorization tests pass.

## Current limitations

There is not yet a secure Super Admin UI for **granting/revoking** territory assignments; only the database model exists. We will build audited permission administration before enabling autonomous regional offices.

Drivers and classifieds are Super Admin-only as a fail-closed temporary policy. District-scoped CRUD, region-scoped classifieds, native administrator login, GPS, real paid bookings and payments are *not* implemented.

No live data, credentials, permissions or production migrations were modified while preparing these changes.
