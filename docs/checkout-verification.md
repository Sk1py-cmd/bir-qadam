# Checkout verification — 17 November 2026 (Asia/Tashkent)

Work remains on `feature/mobile-regional-catalog-design`, PR #4. Production ordering and partner feature flags remain unchanged.

## Changes

- Each order line includes `expectedUnitPriceUzs` from the reviewed quote. The server validates it as a bounded integer string, reads and locks the current offer price, and rejects any difference with HTTP 409 `price_changed` before inserting the order. The submitted price never determines the charged amount. Both price increases and decreases require another review, including changes that leave the cart total unchanged.
- Existing idempotency includes the reviewed prices. Retrying an already-created identical request returns the original order; it does not reprice or create another order.
- `PATCH /api/orders/[id]` accepts only `{ "status": "cancelled" }` from the authenticated buyer. It shares the order row lock with partner acceptance. Only pending orders can be cancelled by the buyer. Retrying a cancellation returns the cancelled status without adding another event. Another buyer receives 404; cookie requests require same-origin protection.
- The receipt offers cancellation while pending and a manual status refresh. Polling failures are visible, including expired sessions. All new labels are available in Uzbek, Russian and English.

## Validation

- Local full `npm run build`: passed, including TypeScript, the existing nine validation suites, asset baseline and new price-consent cases. Existing CSS compatibility warnings remain.
- Browser/database check **passed** on commit `07ba9cb8dbfe955142ec4375489f89ff1fddff16`: https://github.com/Sk1py-cmd/bir-qadam/actions/runs/44147968102. See `.github/workflows/customer-checkout.yml`. It uses a disposable PostgreSQL database on localhost and synthetic verified identities, with no SMS, live orders or production database access.
- Browser assertions cover reviewed-price changes producing no order, normal checkout, partner acceptance and customer updates, repeat submissions, unavailable offers, buyer cancellation, cancellation replay, foreign buyer and origin rejection, concurrent accept/cancel, and regional versus nationwide order visibility.

## Still required for launch

Real phone verification and session issuance, delivery/receipt proof, agreed delivery pricing, payments/refunds and commission accounting. Order history and receipt recovery after closing the page remain outstanding, as do real-device purchase checks. This change does not claim delivery completion or enable public commerce.

The order request contract now requires `expectedUnitPriceUzs` for each offer. Any future native ordering client must send its reviewed unit prices; the current native client remains quote/draft-only.
