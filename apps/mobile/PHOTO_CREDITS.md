# BIR QADAM — welcome photo credits

These photos are used in the **mobile onboarding prototype**. They are real photographs depicting Uzbekistan, not AI-generated images. Each was listed as free to use under the Unsplash License when selected on 16 November 2026.

| Slide | Subject/location | Photographer | Photo |
| --- | --- | --- | --- |
| 1 | People in Tashkent | Dmitriy Efimov | https://unsplash.com/photos/a-group-of-people-walking-EFlllMFQMkI |
| 2 | Woman at Chorsu market, Tashkent | Dasha Novikova | https://unsplash.com/photos/a-woman-walks-past-a-colorful-fruit-stand-BRbdYUUhOlI |
| 3 | Registan square, Samarkand | LKHTK | https://unsplash.com/photos/people-walk-around-registan-square-in-samarkand-uzbekistan-pQMkpG36644 |
| 4 | Cafe interior, Tashkent | Kristina Goncharova | https://unsplash.com/photos/a-mirror-hanging-on-a-wall-next-to-a-potted-plant-42blh9Rpz10 |
| 5 | Man in Tashkent at night | Mehmet Can Özgümüş | https://unsplash.com/photos/man-standing-with-arms-crossed-at-night-with-city-skyline-l4aWfiObSoc |
| 6 | Chorsu market shoppers, Tashkent | Dasha Novikova | https://unsplash.com/photos/people-shop-for-produce-at-an-outdoor-market-vk77LTSoBZE |
| 7 | Alisher Navoi Theatre, Tashkent | Bernd Dittrich | https://unsplash.com/photos/alisher-navoi-theatre-in-tashkent-und2lWfySXU |

The initial mobile implementation loads optimized images over HTTPS from images.unsplash.com (1000 px width / q78). If the device is offline or a photo is unavailable, a solid dark fallback remains readable. For a release build, review the final visual selection and consider bundling resized approved images to ensure reliable offline first-run performance.

Unsplash License: https://unsplash.com/license

## Implementation notes

- Seven auto-advancing slides (5.4 s) with manual swipe and progress navigation.
- Language options: Uzbek, Russian, English.
- Four colour palettes and system/light/dark appearance.
- Onboarding completion and appearance preferences persist via AsyncStorage.
- In the home screen open the gear icon to change language and colours or replay the slides.
- This remains a mobile prototype: no live sign-in, payments or partner ordering are claimed.
