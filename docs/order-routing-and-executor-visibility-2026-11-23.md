# BIR QADAM — order origin, routing and role visibility

Prepared 2026-11-23. This is a **feature-branch preview**, not a live launch. Payment, OTP and delivery launch gates remain closed.

## How an executor recognizes an order

Every in-app request card shows:
- Platform brand **BIR QADAM** (not an unverified external source).
- Stable order or ride reference (first eight UUID characters, full ID remains on server).
- Local Uzbekistan/Tashkent date and time, pickup/collection point and destination.
- Current state and the next allowed action.
- The assigned actor's contact details only after assignment/verification under the relevant session.

### Taxi

1. A **phone-verified customer** creates a city ride (once the taxi feature and trusted OTP integration are activated). The server associates it with a canonical Uzbekistan region and saves a unique request ID; forged customer IDs are never accepted.
2. Available **active drivers in the same region** can see waiting rides in their own guarded driver feed. Before accepting, they see the route, seat count, reference and time **without the customer's personal profile name or phone**.
3. Atomic SQL `UPDATE ... WHERE status='waiting'` lets only the first eligible driver accept. Other drivers cannot take the same request after it is accepted.
4. The assigned driver then sees the account's optional **profile name** (not a government-verified identity), can mark trip started and completed. The customer sees the assigned driver's first name, vehicle and plate.
5. The driver screen checks for new jobs while open (~3-second polling) and shows an in-app “new request” notice. This is **not SMS, push notification, background tracking, GPS or pricing**.

Source files: `apps/web/app/api/taxi/[view]/route.ts`, `apps/web/app/components/CityDispatch.tsx`.

**Not ready**: independent driver OTP self-enrollment, vehicle-document moderation beyond basic admin records, GPS/map dispatch, fare calculation, intercity booking backend, payments, background notifications.

### Restaurant, shop and other partners

1. A phone-verified customer orders selected priced offers from one specific active partner. Server recomputes amounts and enforces per-customer idempotency.
2. Only a verified **partner owner** sees the orders of organizations tied to `partners.owner_id`. They see platform source, reference, order time, **recipient name** (which may be different from buyer), recipient phone/address, products, quantities and price.
3. Partner accepts and prepares; the app polls (~5 seconds while visible) and displays a new-order in-app notice.
4. Assignment to a courier requires an approved **courier in the same region**; only then will that courier see this order.
5. Payments and commission are **not** captured or earned just by receiving/accepting orders.

Source files: `apps/web/app/partner/PartnerWorkspace.tsx`, `apps/web/app/api/partner/workspace/route.ts`.

### Courier

1. The authenticated courier accesses `/courier`. The API selects orders only from delivery assignments whose `courier_id` matches their verified session.
2. The courier sees the BIR QADAM reference and time, restaurant/shop **pickup address and public partner phone**, recipient delivery address and phone, status. New assignments show an in-app notice while this screen is open (~5-second polling).
3. An explicit pickup button transitions `preparing -> on_the_way`. Only the verified buyer may confirm final receipt under the independently guarded order-receipt route.
4. The courier cannot view unrelated orders, self-assign, change prices or confirm delivery on behalf of the buyer.

Source files: `apps/web/app/courier/CourierWorkspace.tsx`, `apps/web/app/api/courier/orders/route.ts`, `apps/web/app/api/courier/orders/[id]/pickup/route.ts`.

### Other services

- Barbers, electricians, plumbers, cleaners, hotels, tutors and other specialists are **directory/listing and partner application** flows first.
- In-app booking requests, slot availability, service payments and provider acceptance are **not yet implemented** as general-purpose orders; do not imply they are dispatched like store orders.
- Classified ads are created by users and manually moderated, **not** dispatched to couriers.

## Privacy and release safety

- Pending rides never include phone or account name.
- Only the driver who accepted a ride may see the buyer's profile name.
- The merchant owner sees recipients only for their own orders. The assigned courier sees the recipient only for their deliveries.
- No public endpoint creates trusted customer or courier OTP sessions.
- Vercel **production flags remain OFF** for ordering, partner portal and delivery; taxi stays OFF. A functional prototype with unit/HTTP tests is not a launched service.
- No test should mutate production or insert fake commercial orders there.

## Before switching on

- Licensed SMS OTP issuance, revocation/rate limiting and safe identity mapping for customers, drivers and couriers.
- Authenticated end-to-end tests for each role plus authorization boundaries, same-region dispatch, duplicate accept, and cancel/race scenarios.
- Delivery pricing and operational workflow, partner assignment UI, buyer confirmation, refunds and settlement/commission policies.
- Device/browser validation of route cards including notification states; real Android/iOS builds.
- Optional: Web Push / Android/iOS push notification service and opt-in — not part of this change.
