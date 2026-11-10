# BIR QADAM

Hammasi — bir qadam narida.

Early-stage monorepo for an Uzbekistan-wide services platform. **This is a prototype, not a production ordering system.**

## Apps

- `apps/web` — Next.js responsive landing page.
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

No payments, booking, dispatch, or partner listings are live yet. Prices and partners must never be fabricated in production.
