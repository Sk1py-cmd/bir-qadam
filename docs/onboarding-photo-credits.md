# BIR QADAM — onboarding photography credits

These are **real editorial/lifestyle photographs** from Unsplash, not AI-made brand mockups. The brand is rendered as a separate, existing SVG asset in the app. **Do not embed new or invented logos on photos.**

Source pages (all marked “Free to use under the Unsplash License” when selected, 18 November 2026):

- First welcome slide: Andrii Solok, `https://unsplash.com/photos/friends-enjoying-food-and-drinks-at-an-outdoor-cafe-table-NfO0dUwM-iE`
- Taxi/transport: Holiday Extras, `https://unsplash.com/photos/man-and-woman-in-car-during-daytime-rfNyIluHPlo`
- Café/restaurants: Timur Shakerzianov, `https://unsplash.com/photos/three-young-men-sitting-at-an-outdoor-cafe-table-vw2wP9oYwZA`
- Shops: Vitaly Gariev, `https://unsplash.com/photos/two-women-walk-down-a-street-with-shopping-bags-1sZ8kChGNzk`
- Services: SumUp, `https://unsplash.com/photos/a-hairstylist-and-client-share-a-happy-moment-PLKUiQNKcLo`
- Local/region: Dasha Novikova, Chorsu market, Tashkent, `https://unsplash.com/photos/a-woman-walks-past-a-colorful-fruit-stand-BRbdYUUhOlI`
- Staff coordination: Nguyễn Hiệp, `https://unsplash.com/photos/three-men-sitting-at-a-table-in-a-restaurant-V_j2kk3TBLM`

Unsplash photography license: `https://unsplash.com/license`.

## Production release checklist
- These images are loaded from Unsplash CDN at runtime, not bundled in APK. Verify network/latency/fallback on low-end Android phones. A local, optimized, licensed image cache would be preferable before a production release.
- An Unsplash copyright license **does not automatically confirm model releases or endorsement by people or brands** in the photos. Review commercial likeness / release rights, especially for promotional use, before shipping to Google Play/App Store.
- The photo scenes are **not all filmed in Uzbekistan** and should not be presented as claims of geographic provenance.
- Always keep original BIR QADAM SVG vectors, text and controls in the UI overlay, never burned into a photograph.
