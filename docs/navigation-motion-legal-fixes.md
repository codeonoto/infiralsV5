# Navigation, motion and legal-page fixes (10 October 2026)

## Cause
- Homepage motion previously fell back to the OS reduced-motion setting or a saved global preference. Company pages force and persist global motion on. This made first entry and later refresh behave differently.
- The service-carousel Play button also called the global motion setter, enabling unrelated page animations. It now changes only local carousel state.
- Homepage entry defaults to motion on, as requested, without persisting a preference. A session-level explicit motion choice still wins.
- The Realms Build Events arrow was a Unicode character rather than a Phosphor SVG. It now uses ArrowDownLeftIcon.
- Mobile ticker labels exceeded their item width. Both repeated groups now have stable, equal widths, nonshrinking items and fitting/wrapping labels.

## Changes
- Realms credits begin in the supplied 19-name order; existing archive identifiers and all remaining people are preserved.
- Global mobile menu: nine centered page links in three groups, short dividers, white branding, active-page underline and a four-icon social row. Realms header/menu source was not edited.
- Footer: centered socials, stacked legal links, Our team destination, no footer cookie-settings control, no forced viewport height.
- /terms and /privacy-statement added; /privacy retains its consent details. All use the blog's Arial body, editorial heading token and centered 880px reading width, with the shared blog footer.
- Cookie notice uses a compact white surface and plain consent copy, with errors visible in the notice. Settings remain available on /privacy.
- The terms page was previously absent. Undefined service policies are marked TBD rather than invented.

## Browser evidence
- Initial homepage load and reload: motion/marker attributes on and carousel shows Pause without a Play click.
- Visible service carousel advanced automatically through slides; Pause stopped only the carousel while page motion remained on; Play resumed it.
- 390x844 global menu: nine correct page hrefs, centered large labels, social row and no horizontal overflow.
- Realms mobile ticker: equal repeated groups (1238px each), active transform changed while visible, and Build Events contains an 85px SVG.
- Verified first 19 credit identifiers match the requested priority.
- Legal routes render with shared footer; desktop prose measures 880px; no cookie-settings button in footer.
- Cookie card was visually checked using the real component on a temporary local preview route, removed after capture. Existing saved consent was not reset. Preference dialog was checked on /privacy; email subscription actions were not exercised.
- Actual iPhone/Safari testing is unavailable. Mobile checks used the in-app browser.

## Verification
- ESLint, TypeScript and production build passed. Temporary visual-preview routes are removed.
- Local development remains available on port 3001.

## Follow-up: menu transitions and expanded legal copy
- Global menu uses Motion's AnimatePresence with a 480ms slide on entrance and exit. Radix content remains mounted during exit, then cleans up. Escape and the close control return focus to the menu trigger. System reduced-motion and the site motion preference disable the slide.
- Terms, privacy and cookies each have ten numbered sections, fuller paragraphs, relevant bullet lists and an on-page contents list. Copy reflects the current notification implementation, including separate browser memory and email subscription controls. Future service policies remain TBD.
- Shared navbar labels read TERMS, PRIVACY and COOKIES on their respective routes.
- Browser checks confirmed exit cleanup, reopening, Escape, legal labels, section counts, mobile fit and centered desktop reading width. Legal copy contains no em dash.
- Final ESLint, TypeScript and production build passed.
