# Customer orders — staged server implementation (17 November 2026)

## Done in source (not yet live)

- Compatible order items referencing either existing legacy `products` or newer `partner_offers` (exactly one reference).
- Customer order request validation: strict shape, Uzbekistan phone, bounded address and note, partner UUID, per-request idempotency UUID and up to 20 offers with quantities 1–20.
- Transactional order creation with server-side offer prices and locks, snapshot of price and recipient, event `pending`, duplicate request detection and PostgreSQL advisory serialization.
- Customer-owned order lookup includes status and line items, but not other customers' orders.
- Sensitive customer endpoints are **off by default** unless `BQ_CUSTOMER_ORDERING_ENABLED=true` is explicitly set. This flag is not currently set.
- Revocable customer-session schema and lookup. There is **no** public OTP issuance endpoint yet. Backend accepts a session only when a server-created, unexpired token maps to an `auth_identities` `phone_otp` record that exactly matches the verified customer's account phone and verification timestamp.
- Shared transition policy: a partner owner can accept/prepare, assigned couriers can pick up/deliver with verification, buyer can cancel before acceptance. A sale/commission only accrues after verified delivery. **No partner/courier status mutation endpoint is live.**

## Critical blockers before live orders

1. Connect an SMS OTP provider and implement secure issuance/revocation of `customer_sessions`. Require rate limits, anti-enumeration, session rotation and persistent abuse controls. NEVER create a trusted session from a client-supplied user ID or phone without OTP proof.
2. Create partner-owned sessions with backend identity proof, and courier assignment with delivery confirmation evidence. Each actor needs server-enforced object authorization.
3. Finish reliable cancellation/refund and delivery-fee calculations. Define how courier proof is verified, do not accept an arbitrary `hasDeliveryProof` value from a client.
4. Integrate payment with provider callbacks, secure accounting and idempotent settlements. `pending` is not a completed sale.
5. **Staging is configured (17 Nov 2026):** Vercel feature-branch Preview has a DATABASE_URL pointing to the new empty `birqadam_preview` database in the existing non-primary Neon staging branch. All 18 migrations are applied; public partner and classifieds endpoints return 200/empty. Do not use the source branch's other databases, which may contain historical records.
6. Migration `018_customer_checkout_foundation.sql` and `019_partner_portal_sessions.sql` were applied to **the empty `birqadam_preview` database only**. New schema migrations should still be reviewed and applied intentionally; never automatically migrate production when opening Preview.
7. Perform device tests on Android and iOS; review against the existing original Figma brand file before production release.

### Security

- The code commit did not mutate a database. A separate follow-up provisioned and migrated the new empty staging database. Production tables were not changed.
- Do not enable the order feature flag until OTP and partner/courier flows are implemented and tested. Current onboarding/checkout remains a preview, not working commerce.
- No live charges or production changes.

## Native mobile session compatibility

Client order POST and GET now accept **verified, random, short-lived bearer sessions** from Expo `Authorization: Bearer <64 hex>`, in addition to SameSite HttpOnly browser cookies. Neither flow accepts a user ID or phone as a substitute for a verified session. Browser-cookie POST requests remain same-origin protected; malformed Authorization cannot silently fall back to a browser cookie.

**No bearer token is issued yet.** Once an SMS OTP provider is connected, create sessions only after provider-side verification. Native sessions must be stored in `expo-secure-store` (never AsyncStorage, hard-coded environment variables or screenshots), rotated/revoked on logout, and transmitted only over HTTPS. Build against an isolated staging database, not production.
