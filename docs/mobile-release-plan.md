# BIR QADAM — mobile-first delivery checklist

## Current repository status (17 Nov 2026)

The main customer app is `apps/mobile` (Expo SDK 54 / React Native), and the website is `apps/web` (Next.js). This is a shared product, not two separate brands.

Implemented in mobile source code:
- Existing 6-image approved onboarding, saved language (UZ/RU/EN), theme and Uzbekistan-region selection
- Native five-tab customer navigation (Home, Services, Classifieds, News, Profile)
- Native catalogue shortcuts, education submenu (Courses, Tutors, Private Schools) and category-filtered **approved partner** browsing
- Read-only approved public classified ads
- Explicit not-live states for news, unsupported bookings and unconfigured API
- System-browser-only admin entry to existing secure web Admin, not an embedded WebView

**Not yet implemented:** verified customer login, real checkout/order placement, delivery status events in native, partner-owner portal, payment capture, push notifications, stable staging API, production-quality icon, device-level QA.

## Build order

1. Set `EXPO_PUBLIC_BIR_QADAM_WEB_URL` to a **staging HTTPS website with a staging database**. Do not connect mobile previews to production data. On 17 Nov 2026 the feature-branch Vercel Preview was connected to an **empty** `birqadam_preview` database in the existing Neon staging branch, with a database-scoped `bq_preview_web_rw` role. Public website API listings now respond 200 and empty lists. **This does not imply the protected Vercel Preview URL is reachable by a standalone Expo app.** Use a public staging API origin or an approved, device-safe access solution without embedding protection tokens in binaries.
2. Set up an Expo/EAS project. The `apps/mobile/app.json` `extra.eas.projectId` is currently null. Sign into Expo and run `npx eas-cli build:configure` from `apps/mobile` to connect the project and arrange signing.
3. Android **internal test APK**: `npx eas-cli build --platform android --profile preview`. This is an internal testing profile, not Google Play release.
4. iOS Simulator internal build: `npx eas-cli build --platform ios --profile ios-simulator`. Real iOS device internal distribution needs valid Apple signing/provisioning and enrolled devices.
5. Test on actual Android and iPhone: category navigation, onboarding swipe, mobile keyboard, long Uzbek labels, safe areas, dark mode, accessibility, region filtering and empty/error states. Confirm approved partner API behavior.
6. After customer authentication, partner owner permission checks, transactional orders, delivery acceptance events, payment provider and notifications are tested, perform private beta, then publish to stores.

## Rules

- Design must follow **the existing BIR QADAM Figma** source, not a new mockup or different logo, color or typography.
- Do not call the Expo app released or finished merely because static JSX syntax tests pass.
- Do not merge draft PR #4 or deploy to production until user approval and device testing.
- Never put secrets in `EXPO_PUBLIC_` variables: only the public HTTPS web API URL belongs there.

## Native public storefront previews added

Stores and restaurants now expose their published `partner_offers` inside Expo, with bounded quantities, a server-authoritative `/api/checkout/offer-quote` calculation, and a **local-only** delivery-details draft. The read-only quote allows React Native callers with no Origin header, while still rejecting explicit foreign browser origins. No order, payment or personal data is sent or persisted; checkout remains disabled until genuine OTP-based authentication.
