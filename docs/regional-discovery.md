# Regional partner discovery — mobile + website (implementation draft)

This feature intentionally builds on **BIR QADAM for residents and businesses across Uzbekistan**, not a tourism-only app.

## UX / design
- Keep the six original approved onboarding images and their sliding behavior unchanged.
- A minimal mobile home uses BIR QADAM lettering, a restrained lime accent, simple line icons, a region selector, 8 service cards, and a clear "Find partners" action.
- Shop, restaurant, medical, hotel, delivery and service sections open a **read-only** partner directory. Taxi and intercity transport still have honest "coming soon" states until the booking flow is implemented.
- Directory cards show only real approved partners, supplied by the backend. Search, empty/error/loading/uncoupled states are localized UZ/RU/EN.
- Partner details show the real stored description, address and optional public phone. There is no fake checkout/booking button.

## Region data
- The admin must explicitly select one of the 14 stable region codes from the existing `UZ_REGIONS` dataset when creating or editing a partner. The same code set is used by the mobile region selector and website's public partner filter.
- Migration `016_partner_region_code.sql` adds nullable `partners.region_code` with a check and index.
- Existing partners are not auto-classified from an ambiguous city string; when a specific region is selected, unassigned partners are not shown. They remain visible under "All Uzbekistan" until an administrator verifies the region.
- `GET /api/market/partners?region=UZB006&kind=restaurant` filters **on the server before pagination**. The API includes only `is_active=true` partners.
- The website keeps its separate optional city input and adds a region dropdown to the verified partner directory.
- Partner applications approved through the existing public form may initially have NULL region; an authorized admin must assign the correct code before the region listing shows them.

## Setup (staging first)
1. Take a database backup and compare the current `schema_migrations` table with the deployment. `services/api/src/migrate.ts` now lists 009–014 plus 016 as well as the earlier migrations; some older installations may have applied these manually.
2. Run `npm run db:migrate -w @birqadam/api` against **staging**, confirm migration 016, then test the regional admin form and partner listing. Do not run this automatically against production before review.
3. Configure `EXPO_PUBLIC_BIR_QADAM_WEB_URL` in `apps/mobile/.env` with the real HTTPS public Next.js host. This variable is public and contains **no credentials**; never expose `DATABASE_URL` to Expo. The app clearly explains an unconfigured catalog and does not show invented businesses.
4. Install mobile dependencies: `npm install` at monorepo root; run `npm run dev:mobile` to inspect on Android/Expo Go. For connecting a local site from an Android phone, use a reachable development host over HTTPS, not `localhost` on the phone.
5. After successful device and staging checks, migrate the production database *before* deploying the website API code. The feature is intentionally on a draft feature branch pending those checks.

## Non-goals
No live order submission, payment processing, courier dispatch, taxi booking or automatic geolocation has been implemented in this change.

## Current verification notes (November 17, 2026)

- Vercel preview build for PR #4 completed successfully; contrast check reported 340 AA combinations passing. This confirms the Next.js build, **not** Expo-on-device runtime behavior.
- Read-only staging Neon inspection confirms that the existing staging schema already has `partners.region_code` and region-scoped test records. Its migration ledger also contains an **independent** `015_marketplace_admin_schema.sql` from the regional admin feature work. To avoid confusing numbered migrations, this PR assigns its additive region guard/index to `016_partner_region_code.sql`.
- A staging read-only query of active stores returned one matching record each for UZB001 and UZB006, and zero for UZB007. These are staging records, not production partner listings. The production database presently has no partners and no `partners.region_code` column.
- Do **not** run production migrations or merge the PR before reviewing the existing migration ledger and testing authentication, role scoping and the real mobile UI. No production data was modified during this verification.
