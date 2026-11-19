# BIR QADAM — four-role platform and first safe checkout foundation

Authoritative appearance: **existing** [BIR QADAM Mobile App UI Figma](https://www.figma.com/design/d6s6Mbgfcb8XfEHEfb1Yxi/Bir-Qadam-%E2%80%94-Mobile-App-UI---Partial-file-saved-12.11.2026?node-id=0-1). This milestone changes NO colors, logo files, fonts, grids, onboarding photos or customer UI. Detailed Figma layer inspection was rate-limited; do not claim new layouts match pixel-for-pixel.

## Role boundaries

| Role | Today | Next iteration (NOT yet shipped) |
| --- | --- | --- |
| Customer | Browse approved partners, stores/restaurants, public offers, taxis forms, regional lookup | Verified phone login, one-partner cart, final checkout confirmation, order history, payment, delivery tracking |
| Partner | Apply for listing; approved profile and offers maintained by admins | Own verified partner dashboard, products/menu, incoming orders, preparation and handoff with server-enforced ownership |
| Regional Admin | Authenticated dashboard; manage partners and review applications **only** in explicit assigned regions | Regional drivers/classifieds, orders, dispute review, reports (requires independent, audited permissions) |
| Super Admin | Nationwide data, driver management, ad moderation, partner approval, grants/revocations of region access, own security | Commission policy, settlements, regional operations, audit and team administration |

The existing database includes a **courier** actor separately. Courier identity/permissions and proof of delivery need their own implementation; never treat a partner or admin as an automatically authenticated courier.

## First implementation: product subtotal quote (read-only)

Route: \`POST /api/checkout/quote\`, with same-origin \`Origin\` and \`Content-Type: application/json\`.

Request (IDs illustrated as placeholders, not real product or customer IDs):
\`\`\`json
{
  "partnerId": "11111111-1111-4111-8111-111111111111",
  "items": [
    {"productId": "22222222-2222-4222-8222-222222222222", "quantity": 2}
  ]
}
\`\`\`

Behavior:
- Strictly 1–20 **distinct** UUID product IDs, each quantity 1–20; no other fields, client prices, user IDs or payment data accepted.
- Queries only available products belonging to the specified, **approved active store or restaurant**. No multi-seller checkout and no unchecked public listings.
- Prices are taken from trusted database rows, returned as decimal **strings** to avoid floating-point errors. Uses \`BigInt\` internally with a subtotal limit of 1 trillion UZS.
- Returns \`currency: UZS\`, item subtotals, \`subtotalUzs\`, \`status: estimate_only\`, \`orderCreated: false\`. This is a **product subtotal estimate**, not final payable amount. Delivery charge, service fee, discounts and taxes are not yet modeled.
- Returns 400 for invalid schema, 403 for a missing/different origin, 409 if an item is unavailable, 503 when database pricing is unavailable. Response is \`no-store\`.
- **Does not write** to \`orders\`, \`order_items\`, \`order_financials\` or any other table, and does not reserve inventory. No SMS, courier dispatch, payment, or money is initiated.

The route uses the same server-side Postgres connection as the existing Next.js Admin APIs. Ensure \`DATABASE_URL\` and \`BQ_DATABASE_NAME\` refer to the intended **staging** schema before trying it. Public catalog uses a separately configured Fastify API; ensure both connections target the correct partner/product dataset before exposing checkout to customers.

## To turn a quote into a real order, IN THIS ORDER

1. **Customer identity:** configure a genuine provider for +998 SMS OTP; rate-limit verification, secure httpOnly customer sessions, and bind an order to that verified customer. Do NOT reuse Admin cookie.
2. **Atomic order submission:** server-side reprice items under a DB transaction; lock relevant products; never trust client subtotal or partner association. Validate delivery area and customer contact consent.
3. **Partner workspace:** own-session authorization by \`partners.owner_id\` and explicit partner roles; order state transition controls. Never let a partner see another partner's orders or create their own commission settlement.
4. **Courier proof:** authenticated courier assignment and delivered event. Existing \`order-rules.ts\` already encodes pending → accepted → preparing → on_the_way → delivered, but it is NOT integrated with secure HTTP mutations.
5. **Financials:** quote/capture/refund from a verified payment provider, separate payment ledger, idempotency, auditing. Accrue commission **only after verified delivery**, as existing schema comments and order rules require.
6. **Figma design gate:** map the existing Figma components to cart, order confirmation, track order and Partner screens. Review them visually first. Do not invent colors or extra logos to build checkout.

## Known UI discrepancy fixed this milestone

The Admin dashboard hero previously linked *all* administrators to \`/admin/drivers\` although this route is strictly Super Admin-only. Now a regional Admin sees a primary action only for a granted capability (Partners or Applications), otherwise none. Super Admin retains Drivers.

## Verification and release

Run \`npm run test:order-quote -w @birqadam/web\`, then the full web build. Tests cover schema constraints, duplicate IDs, unavailable prices, integer arithmetic, subtotal limit and static DB query/endpoint guards. These are unit + structural tests, not end-to-end paid order verification.

Keep the feature branch/PR draft. No production migration, customer records, SMS verification, order creation or payment gateway calls are performed by this feature.
