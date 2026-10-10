# Page transitions

The active motion follows the five horizontal strips in [Tiles Page Transition (CSS)](https://codepen.io/mitori/pen/zLKZVZ). Strips expand from the left with a top-to-bottom stagger, then retract to reveal the destination. Each strip takes 440ms, with a 60ms stagger: approximately 1.36 seconds for cover and reveal, with each strip blending to the destination colour during its own reveal movement. Actual route loading can add time; there is no artificial loading pause or spinner.

The background is fixed opaque off-white (#f3f0e9), matching xStudio and xSkills. Each strip clips a viewport-aligned portion of the centered black INFIRALS mark. The logo is revealed and concealed by the strip edges, without opacity animation or scaling. Colours no longer depend on the outgoing or destination page. There is no glass gradient, blur, page fade, or page scaling. The five strips overlap by one pixel to prevent fractional-height seams.

Home's fresh refresh and preloading flow remain unchanged and do not receive the arrival animation. Non-Home direct visits run strip cover followed by reveal. Native browser reloads start fully covered in the first HTML paint, then reveal after fonts and page initialization; this avoids showing the reloaded page before JavaScript can start an incoming animation. Internal navigation, including return visits to Home, uses the strips and continues to suppress the initial Home loader. Same-page hash/query changes, external links, downloads, and modified clicks keep their normal behavior.

The existing navigateWithTransition helper supports the Realms menu. Browser history starts the cover on popstate; the browser controls its route commit. An eight-second watchdog reveals the page if navigation fails. Reduced motion uses the existing shared preference. Animation resources are cleaned up on unmount.

## Validation

- npm run lint and npm run build (including TypeScript) passed.
- Creators to Store: five staggered strips verified, opaque blue outgoing colour and cream destination colour; no main-page inline transforms or opacity.
- Creators direct visit and refresh: arrival colour initialized correctly and animation completed at idle.
- Home fresh visit: original loader visible, transition idle, no new main-page styles.
- Mobile preview: no horizontal overflow.
- Preview remains on port 3001.
- Visual frame: assets/review/page-transition-tiles.jpg.





Refresh initialization reads the saved motion preference before hydration. CompanyMotion initializes pins and chapter progress immediately at restored scroll; font-ready and pageshow refreshes snap the scrub to that position instead of replaying from scale 0.7. Main content remains visible throughout cover and reveal. The previous route-boot visibility mask is removed.


Refresh checks (2026-10-10): Creators scrollY 265 retained chapter scale 0.7878 and Y 50.0267 before reload, during cover, and during reveal. At scrollY 574, scale 0.9276 and Y 17.0667 remained stable across both phases. Scrolled Creators to Store completed at idle. Fresh Home retained its original loader with the route transition idle. Lint and production build passed.

Pre-hydration refresh correction: CompanyMotion saves only hero/chapter geometry on pagehide. A reload at the same route and viewport reapplies that geometry synchronously in the head, before first paint. CompanyMotion removes the temporary stylesheet when taking over. Direct visits, SPA navigation, reduced motion, and Home do not use the saved geometry. Records expire after one minute; the stylesheet also has a five-second fail-safe. Before-strip checks verified scrollY 265 / chapter scale 0.7878 and scrollY 574 / scale 0.9276. At 574, chapter top was 327.0666px before reload and in the pre-hydration idle frame, then 327.0667px during reveal. No content visibility mask is used.

Reload first-frame check: before hydration phase=idle, refresh flag=true, transition visibility=visible, all five clips=inset(0%). Subsequent reveal completed at idle with scrollY 466 retained. The root transition is rendered before page content. Page-switch cover/reveal and initial Home loader are unchanged.
