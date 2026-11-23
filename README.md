# BIR QADAM

Hammasi — bir qadam narida.

Early-stage monorepo for an Uzbekistan-wide services platform. **This is a prototype, not a production ordering system.**

**Branch status (23 Nov 2026):** Prior website/admin/API changes and the native client 0.2.0 preview are merged into `main`. Use `main` for new checkouts and APK tests. The production Vercel rollout remains **on hold** while production Neon migrations and authenticated browser/device QA are pending. See [the isolated Neon migration rehearsal](docs/releases/neon-snapshot-migration-qa-2026-11-23.md). Merging source code is not equivalent to publishing a new live site or distributing a rebuilt APK.

## Apps

- `apps/web` — Next.js responsive landing page, marketplace catalog and partner/product views.
- `apps/mobile` — Expo / React Native mobile prototype (Android + iOS).

## Getting started

Requires Node.js 20+ and npm.

```bash
npm install
npm run dev:web
```

Open http://localhost:3000.

For mobile (in a separate terminal):

```bash
npm run dev:mobile
```

Use Expo Go for preview; production builds require EAS configuration, testing, and developer accounts.

## Windows checks and local Android APK (no paid GitHub Actions)

Use [the Windows setup guide](docs/LOCAL_WINDOWS_QA.md) for isolated web/admin tests and local Android preview builds. The first test APK can be built **offline**, without attaching an API or customer data:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\build-android-local.ps1 -CheckOnly
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\build-android-local.ps1 -OfflinePreview
```

The scripts require Node.js 22 LTS, JDK 17 and Android SDK Platform 36. They do not create a production-signed APK or iOS IPA, and they never migrate the production database.

## Roadmap

1. Design system and real brand assets from the approved brandbook.
2. Localization (Uzbek, Russian, English), accessibility, navigation.
3. Backend API, authentication, database, partner management.
4. Food, store, delivery and taxi order flows with verified integrations.
5. Payment, notifications, security, tests, Android APK, iOS TestFlight.

**Marketplace status:** The public catalog UI and read-only API bridge exist. Actual partner listings require a deployed API, a configured PostgreSQL database and activated partners. No partners are seeded or fabricated. Payments, booking, order submission, dispatch and partner onboarding are not live. See `docs/catalog-setup.md`.
