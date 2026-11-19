# BIR QADAM — Checkout foundation (preview only)

The project is a marketplace for independent shops, restaurants and other partners. No real customer orders are accepted in this phase.

## What works in this draft

- Customer **store / restaurant** pages using `products` and the newer, approved marketplace partner pages using priced `partner_offers` now both support product/offer quantity selection.
- Public, same-origin, **read-only** quote APIs re-check current prices from PostgreSQL. They only accept active partners and active, available products or offers **belonging to that same partner**. Free-text phone, address, payment data and user-submitted prices are rejected by the input parsers.
- Quote responses contain `orderCreated:false` and `status:'estimate_only'`. No money is taken and no order is saved.
- After a successful price estimate, the customer can open a **local-only** draft for name, phone, address and optional note; input is never sent to a server or saved in browser storage. The review step lists server-estimated items and an **illustrative**, explicitly labelled future status sequence.
- Existing Figma-derived website styles, original brand SVGs, native onboarding photos, languages and theme tokens remain unchanged.

## What blocks live ordering

1. Set up provider-backed **verified customer phone sign-in** (OTP provider, validation/rate limits, verified session issuance). The existing database has `auth_identities`, but no working customer OTP API.
2. Build a secure **partner-owner portal** where the authenticated owner may accept or reject only orders for their own approved partner account, never based on a client-controlled partner ID alone.
3. After (1) and (2), implement transactional order creation with the verified customer ID, a final authoritative price snapshot from the server, immutable order items and idempotency safeguards.
4. Track statuses via server-side, actor-authorized events: `pending → accepted → preparing → on_the_way → delivered`, with permitted cancellation branches. Reject skipping states; see `services/api/src/order-rules.ts`.
5. Configure delivery availability, delivery fee, couriers, payment provider, fraud protection and commission terms. A sale/commission should be recognized only after **verified delivery**.
6. Review Figma's actual page components once the tool's Starter limit is lifted, then test touch UX on real Android/iPhone.

## Tests

`npm run test:offer-quote -w @birqadam/web` checks input validation, duplicate IDs, tampered prices, unavailable offers, subtotal limit, server filtering and no order mutations. Existing product quote, theme contrast, Figma branding baseline and admin scope checks must continue passing.

**Never advertise this UI as a working checkout or let its draft-form data create a live order.** The production database, SMS accounts and payment systems remain unchanged. Staging schema and empty preview database were configured separately.
