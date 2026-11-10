# BIR QADAM

Hammasi — bir qadam narida.

Early-stage monorepo for an Uzbekistan-wide services platform. **This is a prototype, not a production ordering system.**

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

## Roadmap

1. Design system and real brand assets from the approved brandbook.
2. Localization (Uzbek, Russian, English), accessibility, navigation.
3. Backend API, authentication, database, partner management.
4. Food, store, delivery and taxi order flows with verified integrations.
5. Payment, notifications, security, tests, Android APK, iOS TestFlight.

**Marketplace status:** The public catalog UI and read-only API bridge exist. Actual partner listings require a deployed API, a configured PostgreSQL database and activated partners. No partners are seeded or fabricated. Payments, booking, order submission, dispatch and partner onboarding are not live. See `docs/catalog-setup.md`.
