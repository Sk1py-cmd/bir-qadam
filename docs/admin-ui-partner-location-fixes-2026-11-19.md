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
