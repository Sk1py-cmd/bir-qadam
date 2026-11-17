# BIR QADAM — Figma is the source of truth

**Source:** [Bir Qadam — Mobile App UI — Partial file saved 12.11.2026](https://www.figma.com/design/d6s6Mbgfcb8XfEHEfb1Yxi/Bir-Qadam-%E2%80%94-Mobile-App-UI---Partial-file-saved-12.11.2026?node-id=0-1)

**Decision:** Do not invent a separate visual language for customer web, customer mobile, regional Admin or Super Admin. Extend the existing Figma work. This file is a **partial** saved file, not evidence that all screens are finished.

## Protected until visually checked against the exact Figma file

- **Logo and brand shape:** never redraw, replace with an emoji, a `BQ` text badge, a generic geometric logo, or swap a similarly named SVG. Use the original Figma-approved artwork or a verified export. The current repository contains mark/horizontal/inverse SVG assets plus an app icon. **These are now version-locked**, but have not yet been reverified against the user's Figma because Figma's Starter MCP limit blocked detailed inspection.
- **Colors:** preserve Figma's hierarchy: original surfaces and accent, without inventing a black/gold or green-heavy admin theme. Existing web Figma-derived style uses Onest and a white/off-white/lime composition. Do not invent new colors without Figma confirmation. Theme personalization must preserve contrast and a recognizable brand.
- **Typography:** use the typeface, weights, sizes and line heights from the existing designs. Web's Figma-based code uses Onest, not generic system type.
- **Layout:** existing `apps/web/app/components/figma-mobile.css` documents a 390 px, 20 px-gutter foundation. Extend it responsively using auto-layout/Figma constraints instead of replacing the entire composition.
- **Onboarding photography:** preserve the six original approved image files and their order. They are in `apps/mobile/assets/onboarding/slide-1.webp` through `slide-6.webp`.
- **Components and interaction:** same spacing, radii, buttons, icons, animations and navigation logic as the actual approved Figma screens. Mobile touch swipe is additive, not an excuse to redesign the interface.
- **Roles:** Super Admin and regional Admin require different *data access* and capabilities, not different brands or a new decorative design language.

## Known mismatches discovered from code (unresolved — do not guess)

| Area | Current source state | Action |
| --- | --- | --- |
| Web accent | `lime: #C8F31D` in `apps/web/app/lib/theme-colors.mjs` | Preserve provisionally, compare with actual Figma colors |
| Expo default accent | `sage: #BAE622` in `apps/mobile/App.js` | Does not match web hex. Need exact Figma color value before changing |
| Web theme menu | `lime, ocean, rose, terracotta, violet` | Confirm permitted optional themes in Figma |
| Expo theme menu | `sage, blue, clay, lilac` | Confirm shared names and palettes in Figma |
| Brand art | Current repo has several SVG variants, but some newer previews used text badges | Verify which Figma-approved logo is the canonical asset and use it consistently |
| Admin visual demo | A late custom, independently styled mobile Admin demo was created outside Figma | **Withdraw this unapproved demo**. Rebuild only after Figma screens have been reviewed |

**Do not silently equate current repository artwork or CSS with the approved Figma:** the source file is authoritative and has not yet been fully accessible for detailed inspection due to the Starter MCP call limit.

## How to continue

1. Open the exact linked Figma file, inspect named pages, frames, styles, color variables and logo components. Obtain screenshots and accurate export assets; do not build from a guessed reference.
2. In the **same existing Figma file**, extend the design for customers (web and mobile), regional Admin and Super Admin. Preserve brand, color hierarchy and type. Present the screens for review before coding.
3. Build web/Expo screens using approved Figma components. Validate at 320, 390, 768, 1024, 1440 px and Android/iPhone, including swipes and localization.
4. Keep this PR draft until authenticated region-scoping and mobile tests pass. Do not change production or mutate Figma during its tool rate limit.

## Automated baseline

Run `npm run test:figma-baseline` in `apps/web`. The build now also checks original repository assets, 6 approved photographs and key Figma-derived web foundations. This prevents *accidental* asset drift, **not** proof of pixel-perfect Figma parity. Updating this test's checksums requires review of the exact Figma source.
