# BIR QADAM — responsive website, swipe and role separation

Status: **work-in-progress; visual approval and real-device testing still required.** This change is built on the feature branch in PR #4, not deployed to production.

## Who gets which surface

| User | Browser website | App |
| --- | --- | --- |
| Customers | Public responsive customer experience; local services, real partner directory | React Native Expo customer prototype with the 6 approved original onboarding photos |
| Super Admin | Authenticated `/admin` dashboard, management and security screens | Protected admin website usable in a mobile browser; a dedicated authenticated native admin client is not yet implemented |
| Admin | Authenticated `/admin` dashboard using real server-provided role | Protected admin website usable in a mobile browser; a dedicated authenticated native admin client is not yet implemented |

The native Expo client now uses device orientation (portrait/landscape) and adapts onboarding spacing on short screens and the category grid on tablets. It still needs real-device verification.

The web manifest is a **web-app shell** for compatible browsers. It does not implement native permissions, offline operation, notifications or app-store release. Never present a publicly accessible mock admin app as a secure authenticated admin app.

## Swipe behavior

- Customer website home: four translated, real service navigation stories, native touch scroll snap, arrows, dots, keyboard arrows, auto-advance only when in view and motion is allowed.
- Admin and Super Admin website dashboard: existing three-slide service carousel now supports touchscreen swipe, arrow buttons, keyboard control and reduced-motion preference.
- Shared admin login page already has a swipeable, animated slider; no changes to login credential handling.
- Customer Android app already has six swipeable onboarding photos, auto-advance and a compact responsive layout. This change leaves those photos untouched.
- Carousels are UI navigation only, not evidence of live orders or actual participating merchants.

## Responsive targets

- Small phones (320–389 px): two-column services; single-slide touch carousel.
- Regular phones (390–767 px): approved compact 390 px design with bottom navigation.
- Tablets (768–1079 px): wider client layout, four-column service grid, desktop-style top navigation.
- Laptop/desktop (1080 px+): full centered responsive site up to approximately 1190 px content width with a six-column category grid.
- Existing admin dashboard breakpoints remain (900, 720 and 450 px); testing remains mandatory on actual devices.

## Critical next steps before production

1. Keep **super_admin** and **admin** distinguished on the server. Never rely on the role label in JavaScript to enforce authorization. Audit every write route and add region/office scoping for local administrators.
2. Complete the secure authentication flow for a role-aware native app before building privileged admin mobile screens. No privileged admin screen should appear without validated server session/roles.
3. Test both RTL-free localizations UZ/RU/EN, keyboard focus, reduced motion, 320/390/768/1024/1440 px layouts, Android and iOS.
4. Integrate real catalog data only after staging database migration review. Do not auto-merge the existing PR or apply database changes without explicit release approval.
