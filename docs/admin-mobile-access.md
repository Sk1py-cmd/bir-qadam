# BIR QADAM — mobile admin / Super Admin access (preview)

## What is implemented

The protected admin website can now be used as an **installable web application (PWA)** on a compatible phone browser. It uses the *same existing login and HttpOnly server-side session cookie* as the web admin, rather than reimplementing credential entry or storing admin access tokens in the Expo customer app.

- The website has a separate administrative web-app manifest (`/admin/manifest.webmanifest`), scoped to `/admin`. This is not the customer app.
- Mobile screens up to 850 px get a clean, swipeable horizontal bottom navigation bar (scroll-snap), preserving existing swipeable admin dashboard showcases and login stories.
- Navigation is computed from `GET /api/admin/capabilities`, which verifies an active authenticated session and queries region grants on the server.
- Super Admin sees national functions including partners, applications, drivers and **Access & roles**. A regional Admin sees only permitted partner/application sections, as determined by the database; no roles can be changed in client state.
- A mobile settings sheet provides UZ / RU / EN, light/dark/system and five accent colors, plus sign out and installation guidance. Sessions are destroyed by the existing guarded `DELETE /api/admin/session` route.
- The existing Expo customer app has a **staff sign-in** action in Settings. Only after `EXPO_PUBLIC_BIR_QADAM_WEB_URL` points to a real HTTPS website does this button open the website's `/admin/login` in the *system browser*. It never handles administrator passwords or saves their cookies.
- Settings on smaller Expo screens scroll instead of overflowing.

## Try it on the phone (after deploying a validated environment)

**Android / Chrome:** Open the BIR QADAM website `/admin/login` in Chrome, sign in with an *authorized test account*, then use Chrome menu → **Install app** or **Add to Home screen** if offered. The saved icon opens the admin section in standalone display mode where supported.

**iPhone / Safari:** Open `/admin/login` in Safari, sign in, then Share → **Add to Home Screen**. iOS support and icon quality vary; verify with a real device.

**Within the Expo customer application:** Configure `EXPO_PUBLIC_BIR_QADAM_WEB_URL=https://<public-site-host>`, rebuild/restart Expo and open Settings → **Administrator sign-in**. Login opens in the system browser. Never point this field at a private API or database URL.

## Security

The PWA does **not** enable offline editing or cache sensitive administrative data with a service worker. Admin API requests retain explicit session checks and no-store response headers. The bottom bar hides links without role capabilities, **but the underlying API authorization remains the true protection**. Do not expose passwords or credentials in client environment variables. Do not auto-grant regions.

## Release status / limitations

This is a staging-only **responsive web app that can be installed**, not a separate fully native iOS/Android administrator application. There is no Android APK, iOS IPA, app-store release, push notification system, biometric auth, or offline capability in this change. PWA installation behavior depends on device and browser.

Before production merge: reconcile the test and production Neon migration ledgers, test actual Super Admin and Admin sessions with disjoint regional assignments and revoked rights, check navigation and signout on Android Chrome and iPhone Safari (320 / 390 / 768 / 1024 widths), inspect the final icon appearance and ensure admin login does not leave any privileged data in browser history or offline caches.

Build checks are *structural*, not complete permission penetration tests. The production website, production database, access permissions and public app were not changed by this preview work.
