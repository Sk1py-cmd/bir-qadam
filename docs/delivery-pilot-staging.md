# BIR QADAM — delivery pilot (staged only)
Updated: 18 November 2026.

## Source implemented
- Migration 022 adds approved regional courier accounts, OTP-backed revocable courier sessions, pickup timestamps and independent buyer handoff receipts.
- Partner owner, authenticated via the existing verified partner session, may assign an approved courier of the exact partner region to a `preparing` order. Concurrent/double assignment is rejected; exact retries are idempotent.
- The verified assigned courier can list only their own assigned orders and mark physical pickup. The server verifies courier identity, region approval, order assignment, state transition, and transaction row locks.
- A verified *buyer* can explicitly confirm receipt after their assigned courier records pickup. The confirmation and `delivered` transition are atomic and idempotent, with one order event.
- The customer web order history offers a separate confirmation step with UZ/RU/EN translations.
- `test:delivery` is included in the web build and checks the rollout gates, identity/scope references, SQL migration, policy transitions, and absence of automatic financial updates.

## Release gates, all OFF by default
- `BQ_DELIVERY_ENABLED` remains off. It must never be enabled without `BQ_CUSTOMER_ORDERING_ENABLED` and `BQ_PARTNER_PORTAL_ENABLED`, trusted OTP issuance for customer, partner and courier, access reviews, and successful staged integration tests.
- New migration `022_courier_delivery_foundation.sql` is committed but **must not be run on production** until schema review. Do not repoint preview to the main Neon database.
- Courier enrollment/approval, session issuance, safe partner courier selection, phone OTP gateway, shipping price, payment callbacks, refund, commission and settlements are not completed. Courier IDs are currently only an API contract; this is not a complete partner/driver app.
- Buyer acknowledgement is one form of delivery proof. Operational evidence and disputes/chargebacks require separate policy and audit work.
- No real money, orders or users were created; no live payment or release flag was enabled.

## To finish
1. Review migration 022 on disposable PostgreSQL, then apply to **isolated staging only**.
2. Add licensed Uzbekistan SMS OTP integration with rate limiting, token rotation/revocation and secure Expo storage.
3. Implement central admin courier approval, safe regional dispatch UI, accessible courier screen and customer verification.
4. Run end-to-end staging tests with consenting testers (wrong owner/region, revoked identities, duplicate pickup and receipt, offline/retry, customer complaints).
5. Integrate payments, delivery costs, commissions, proof and refunds before production authorization.
