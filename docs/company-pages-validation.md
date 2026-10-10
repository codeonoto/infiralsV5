# Company pages validation

Historical validation for the first three-page implementation. Current combined About-page verification is in `about-redesign.md`.

2026-10-09. Verified against the production preview at http://127.0.0.1:3002.

## Delivered

- `/vision`: connected-path illustration, editorial statement, six pathways, and guiding principles.
- `/about`: welcoming community-table illustration, brand origin, supplied founder profile artwork, verified core team, and future direction.
- `/future-platforms`: reading/workspace illustration, existing xStudio concept artwork, planned xStudio/xSkills directions, Store coming-soon surface, and honest status explanations.
- Three original generated illustrations, optimized WebP exports, and full prompt/reference manifest in `assets/company/`.
- Route-scoped CSS Module, one-shot entrance observers, existing keyword markers and radial closing cards, motion preference control, and shared homepage header/footer.

## Verification

- ESLint, TypeScript, and final production build passed. Build includes all three static routes.
- Desktop 1440 × 900 and mobile 390 × 844 inspected for all three routes; 360 × 800 footer also inspected. Sampled routes had no horizontal document overflow. Images loaded successfully.
- Mobile company menu reached About; route pills reached Vision and Future Platforms. Keyboard Enter navigation succeeded and the menu closed after navigation.
- Motion control toggled using Space. Motion-off content remained visible, keyword markers remained readable, and company route navigation skipped the glass animation. Motion-on entrance transforms cleared after completion.
- Registration information dialog opened using Enter, closed using Escape, and restored focus to its trigger.
- Header dark surface behavior inspected across black chapters; existing masks and rounded-section geometry retained. Mobile header glass exception preserved.
- Homepage remained outside company scope. Teddy video remained paused; ArrowRight advanced time from 0 to 0.2425 seconds in the regression check. Existing homepage composition and scrub implementation were preserved.
- Production console inspection found no errors attributed to the production preview.
- Saved desktop screenshots in `assets/review/company-vision-desktop.png` and `company-about-desktop.png`.

## Motion implementation review

New entrances use two IntersectionObservers and finite GSAP tweens. Reveals unobserve on first entrance; cleanup disconnects both observers, kills recorded tweens, clears transforms, and removes the marker-motion flag. No new scrolling ticker, continuous frame loop, pinning, or video animation was introduced. Existing shared motion remains in its original components.

## Limits

OS-level reduced-motion behavior was reviewed in the shared preference hook and route CSS; browser verification used the page's motion-off preference rather than changing the operating system setting. This is a layout/interaction review, not a long-session heap or performance certification.

The already-running development preview on port 3001 showed a stale footer hydration mismatch during simultaneous production builds. Production HTML and navigation matched correctly. Restart that development preview before continuing development; the production preview on port 3002 contains the verified final build.

Products remain planned/coming soon. Launch dates and application workflows are TBD. Existing unrelated Realms work was retained.
