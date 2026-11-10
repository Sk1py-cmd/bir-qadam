# Animation performance budget
- Aim for 60 FPS on representative budget Android devices; measure, do not assume.
- Prefer transform/opacity transitions, avoid layout thrashing and large blurs.
- Keep tap feedback 120–180ms, navigation transitions about 180–250ms.
- Honor prefers-reduced-motion on web and OS accessibility settings on mobile.
- Lazy-load images, constrain image dimensions and avoid excessive shadow layers.
- Do not animate map markers continuously without profiling real hardware.
- Benchmark startup, frame drops, memory use and scroll responsiveness before release.
