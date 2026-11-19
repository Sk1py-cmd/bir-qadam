# Admin interface and partner profile corrections — 19 November 2026

## Reported by operator
- Desktop control center had a disappearing/clipped left menu; the other sections opened standalone pages without the same sidebar.
- Dashboard lacked a clear settings entry despite supported appearance/language providers.
- Partner creation used a cramped 480px drawer, with only minimal business details.
- Region selector had 14 administrative regions but the city/district list had 206 records after the 2026 official additions; it still does not include every city, town, village and settlement.

## Changes
- Dashboard side navigation now scrolls independently while settings and account information stay visible. Real «Регионы» entry opens existing permission page; finances remain honestly marked as planned.
- Every authenticated secondary Admin screen shares a stable desktop sidebar. Mobile retains its responsive dock.
- Owner and regional staff have their own protected /admin/settings with saved language, appearance, palette, and links to account security. No second client-themed settings page.
- Partner dossier includes four clearly separated sections, wider desktop form, sticky Save, mobile bottom-sheet layout; contact person, optional public contact, working hours, website, Telegram, detailed address, landmark, description and photo link. Gallery/logo/cover remain available after save through the already implemented PartnerMedia panel.
- The regional directory still has 14 regions and 199 city/district entries; users can search those or type a previously unlisted settlement within a chosen region. An optional verified district ID is saved for correct district browsing. Known place names from a different region are rejected when no verified district is supplied.
- Partners still start inactive. No auto-publication, ordering, payments or OTP were activated.
- SQL 029 adds optional fields to existing partners with constraint checks. Do not run all pending SQL migrations on production. Apply 029 only after clone validation and with independent backup.

## Checks
Build includes test:admin-partner-ux, TypeScript/API checks and all existing marketplace tests. Real partner admin HTTP tests will still need an authenticated disposable account and a QA database. Only mark runtime behavior verified if those tests actually pass.

## Database rollout and validation (19 November 2026)
- Before changing Neon production `neondb`, created a persistent no-compute recovery branch `backup-before-partner-profile-2026-11-19` (ID `br-holy-silence-bbs7f06b`).
- Created an expiring production-derived test clone `qa-partner-profile-2026-11-19` (ID `br-misty-art-bbdisuk6`; expires 21 November 2026 UTC), applied SQL 029 there and verified five new optional partner detail columns and the database check constraint.
- The test clone alone received a synthetic owner and an inactive fake shop with a manually entered locality in Namangan, a verified district ID, contact, hours, website and Telegram. Read-back confirmed all values; no fake rows were created in production.
- Applied **only migration `029_partner_profile_details.sql`** to Neon production default branch `br-tiny-wave-bby1b8yw` using eight SQL statements in one transaction, including a baseline assertion and a single migration registry entry.
- Production post-verification: **21 recorded migrations, five new partner detail fields, one platform owner, zero partner rows**. No customer ordering, payment, OTP, delivery or tariff-collection feature was enabled.
- The main migration history is deliberately non-contiguous; do not run the entire migration manifest on production. Other migrations require independent review.
- Vercel preview for the functional changes passed the full CI-like build and TypeScript checks at commit `98b496e003c18b868827a994b4b723da74cc7190`. An authenticated end-to-end admin browser session still needs testing with the real owner account; do not report that as complete.
