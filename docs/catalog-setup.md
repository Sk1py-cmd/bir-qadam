# BIR QADAM — Partner catalog (first implementation)

The customer interface has **separate categories**: `/shops` lists only stores; `/restaurants` lists only restaurants and cafés. `/catalog` is a category chooser, never a combined merchant feed. Existing `/catalog?kind=store` and `?kind=restaurant` links redirect to their new routes. A real partner card opens `/partners/<uuid>` showing that partner's own products or menu. The backend shares a partner table but every listing passes an explicit `kind` filter.

## Store departments
`/shops` displays nine store departments: clothing, electronics, furniture, home goods, groceries, beauty, kids, auto accessories, and other. Each opens its own accessible URL, e.g. `/shops/electronics`. Each store may belong to **multiple** departments via the `partners.store_categories` text array. A category filters partner results **on the API server before pagination** (so empty categories cannot show unrelated shops). The public listing uses the `store_category` query parameter with `kind=store`. The lists, category names, descriptions and filters support UZ/RU/EN.

Migration `services/api/sql/004_partner_store_categories.sql` adds the validated array and an index; `services/api/src/migrate.ts` includes this migration. Previously onboarded but unclassified shops remain visible on `/shops` until explicitly assigned categories; no automated guesses or dummy partners are added.


## What exists
- Localized Uzbek/Russian/English separate shop/restaurant directories, name search and city filter within each category.
- Pagination (24 per page) and explicit loading, empty and error states.
- Original brand logo, persistent appearance settings and light/dark color contrast.
- Next.js **server-side** proxy endpoints: `/api/catalog`, `/api/catalog/[id]`, `/api/catalog/[id]/products`.
- Fastify read-only `/v1/partners`, `/v1/partners/:id` and `/v1/partners/:id/products` endpoints, all constrained to active partners. No public writes.

## Connect the data source
1. Deploy **this project's** Fastify API and PostgreSQL database separately from DELIS. Configure its `DATABASE_URL` only in the API server (never the browser).
2. Run all migrations (including **004**) via `npm run db:migrate -w @birqadam/api` from the repository root. Use `HOST=0.0.0.0` on the server if required by the hosting service.
3. Set `BIR_QADAM_API_URL` on the Next.js **server environment** (for Vercel: project Settings -> Environment Variables, Production) to the trusted API base such as `https://<your-api-host>/`. Do not create the variable unless a working API URL exists; its value is not exposed to the browser.
4. Add **real, authorized** partner data into the database, including an owner record, appropriate `kind` (`store` / `restaurant`), `city`, and `is_active=true`. For stores, verified staff should also assign `store_categories` (one or more approved IDs) based on what the partner actually sells. Only add actual products and their real prices; `is_available=true` controls visibility. A secure partner onboarding interface is still to be built.

When no API URL is configured, the site shows a transparent "no partners yet" state. It does not invent businesses, reviews, prices, orders, or inventory.

## Query examples
- `GET /v1/partners?scope=commerce&kind=store&city=Namangan&limit=24&offset=0`
- `GET /v1/partners?scope=commerce&kind=store&store_category=electronics&limit=24&offset=0`
- `GET /v1/partners?scope=commerce&q=non&limit=24&offset=0`
- `GET /v1/partners/<uuid>`
- `GET /v1/partners/<uuid>/products`

**Next steps:** authenticated regional office partner registration, product/menu management, secure order placement, payments, commission accounting after completion. None of those are represented as active in the public UI.

## Franchise expansion — customer-facing directions
New standalone entries have been added for car services, construction trades, barbers, beauty salons, private clinics, dentistry, day workers and classified ads. Car services have auto electrical, oil change, tire service and towing subroutes. Construction includes concrete, brickwork, renovations, ceilings, roofing and electricians. Classifieds include property, autos, furniture and phones.
Cafés, fast food and national cuisine remain part of the **separate food/restaurants** vertical. Flower shops have their own `/shops/flowers` department, and flour/oil are included in groceries. App frontend/backend developers, UX designers, QA and DevOps in the document are **internal platform team roles**, not public service categories. No partner/provider listings or real bookings were invented for these directions.

Run migration `005_partner_flowers.sql` after `004_partner_store_categories.sql` using the normal migrate script before onboarding real florists. Do not modify migration 004 after it has run.
