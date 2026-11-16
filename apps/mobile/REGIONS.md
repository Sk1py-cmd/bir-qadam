# BIR QADAM — Uzbekistan region selection (mobile)

The mobile home screen now has a **region picker** accessible by tapping the region label below the BIR QADAM name.

- Default is **all Uzbekistan** (no automatic location permission).
- Users can choose among **14 first-level regions**, including Tashkent City separately from Tashkent Region and the Republic of Karakalpakstan.
- Stable IDs (`UZB001`–`UZB014`) match `apps/web/app/lib/uzbekistan-locations.ts`.
- Labels adapt to Uzbek, Russian and English; selection is persisted in AsyncStorage and survives restarts.
- A region choice **does not yet filter service listings**: real regional catalog data and an API connection are still planned. The picker tells users this instead of presenting fabricated results.
- Onboarding and appearance settings remain unchanged.

Next steps: map selected region to the available service catalog and add district/city selection from the existing shared administrative dataset. Test on small Android screens before a store release.
