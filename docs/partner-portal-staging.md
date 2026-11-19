# BIR QADAM — Partner-owner workspace (source-stage only)

## Implementation
- New URL: `/partner`. Uses existing Onest font, brand SVG, inherited surface/ink/accent tokens. It is linked from the `/apply` partner form.
- Read-only `GET /api/partner/workspace`: all organizations with `owner_id` equal to the **verified session owner**, their active-offer counts, and up to 50 most recent of their own orders. Includes order lines and delivery data for that verified owner only.
- `PATCH /api/partner/orders/[id]/status`: **disabled by default**, accepts only `accepted`, `preparing` or `cancelled`, requires matching expected current state, valid owner session, active partner, same-origin POST-style protection, and atomic transaction. `on_the_way` and `delivered` are reserved for courier authorization / delivery proof.
- `019_partner_portal_sessions.sql` adds revocable partner-owner sessions with OTP verification timestamp, applied together with migrations 001–018 to the new empty **staging** database on 17 Nov 2026.
- `partnerFromToken` verifies a partner user and `auth_identities.provider='phone_otp'` with matching account phone and verified timestamp. It rejects missing/expired/revoked sessions. **No public session creation** is exposed, and no phone number alone grants access.
- Feature flags required: `BQ_PARTNER_PORTAL_ENABLED=true`; partner order changes additionally require `BQ_CUSTOMER_ORDERING_ENABLED=true`. Neither flag is set.
- The new empty staging database now has the migrations, but no partner accounts or sessions. Production data, SMS and payment systems remain untouched.

## Open dependencies before enabling

1. Select and configure an Uzbekistan-compatible SMS OTP provider with abuse controls and server-side verification.
2. Implement trusted OTP endpoints which create `auth_identities`, `customer_sessions`, and `partner_sessions` **only after proof from provider**, with rate limits, expiry and revocation.
3. Decide how a person who was originally a customer becomes a verified partner *without losing customer access*. Currently `users.role` has one role; existing admin import deliberately does not upgrade an existing customer's role automatically. Model memberships/roles before allowing them into partner orders.
4. Staging Vercel Preview now uses an **empty** `birqadam_preview` database in the non-primary Neon staging branch, with a database-scoped role and 18 applied migrations. Public listing smoke checks respond 200. Do not copy production users, credentials, or personal data into preview.
5. Test owner isolation at DB level with two partner accounts, concurrent status updates, repeated requests, expired tokens, browser CSRF, checkout with approved offers and courier delivery.
6. The web workspace now supports owner-scoped product drafts with an uploaded image, price changes and withdrawal. Admin approval publishes a draft or relists a withdrawn item. The disposable PostgreSQL integration test covers two owners, image bytes, approval and changes through the shared catalog API. It uses test-only verified identity/session fixtures; real phone login and physical-device tests with a populated catalog are outstanding. Authenticate courier separately before shipping/delivered transitions.
7. Native app currently uses Expo and needs a trusted native token flow; browser session cookies alone do not constitute Android/iOS sign-in.

## Safety

No real OTP or partner login yet. /partner shows an honest offline/verification state, rather than fictional partner data or a working fake login.
