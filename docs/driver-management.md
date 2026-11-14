# Administrator-managed drivers

This is the planned production workflow. The /admin/drivers interface currently operates entirely in browser memory as a visual prototype. It does not persist data or issue real account access.

## Ownership and status

- Only an authenticated administrator with the required server-side permission may create, edit, activate, disable or soft-delete a driver. Never expose a public driver signup endpoint.
- A newly added driver starts disabled, including during API creation even if the client sends active=true. A separate explicit administrator activation is required.
- All registry and status changes must happen server-side inside transactions and create driver_audit_events rows recording the authenticated actor.
- Delete a driver by setting status='deleted' and deleted_at=now() rather than erasing the row, preserving audit history. Do not allow activation of deleted drivers without a distinct restore workflow.
- All dispatch, journey acceptance and visibility must check active status from the database, never a cached UI flag.
- A regional administrator should manage only their authorized region; central administrators may have broader scope. Enforce scope in the API and SQL, not only in UI filters.

## Account access (future)

1. Administrator creates the driver record with E.164 Uzbek phone (+998XXXXXXXXX). Do not create or verify an account using phone text alone.
2. Driver starts an OTP challenge in the login screen using a trusted SMS provider, rate limits and expiry.
3. Only after server-side verification may the service associate an identity with the matching admin-created driver record. Require a unique verified phone identity.
4. When the driver is disabled, revoked or deleted, deny new driver sessions and driver actions; revoke existing sessions or re-check status on each protected request.
5. Use short-lived tokens, secure refresh and revocation, audit trails, per-role authorization and privacy controls. Never log OTP secrets.

## Current UI and integration

- Admin route: /admin/drivers, linked from /admin, not from public /profile.
- Admin can add/edit/remove preview entries, change status and filter by status. All changes are temporary until a secured API is installed.
- To enable persistence, deploy PostgreSQL migrations including 006_admin_drivers.sql. Then implement authenticated admin CRUD, validation, audit events and status checks before connecting the frontend. Do not add unauthenticated write routes.
- Do not collect real identity details in the current prototype.
