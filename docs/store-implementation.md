# Store coming-soon page

Updated 2026-10-09. The explicit `/store` route replaces the old generic merchandise hero and copy. No products, prices, release dates, or commerce behavior are announced.

## Composition and assets

Warm light canvas; four repeating serif typography rows in orange, peach, gray, and black; enlarged transparent saluting mascot with supplied-logo embroidery; black headline strips overlapping the soft bottom fade; notification pill; Discord, YouTube, Instagram, and LinkedIn; existing grouped footer with a Store-only light treatment. The brand social destinations reuse the existing shared footer URLs. Tiny decorative slogans and the decorative status dot were removed.

Original mascot, generation prompt, and placement: `assets/store/manifest.md`. Current supplied-logo edit and prompt: `assets/store/branded-mascot-edit.md`; alpha WebP is 800 x 1200 and 225666 bytes. The supplied screenshots inform the email pill and typography wall; their laptop and branding are not reused.

Anti-slop skill applied for targeted refinement: DESIGN_VARIANCE 6 (clear centered mascot composition), MOTION_INTENSITY 5 (four user-requested typography rows forming one background wall), VISUAL_DENSITY 2 (remove redundant slogans, preserve the requested form and social controls). User references override generic serif/marquee defaults. Pill controls and sharp black headline strips have separate roles. Existing shared navigation is preserved.

## Motion

Rows 1 and 3 drift left over 48 seconds; rows 2 and 4 reverse over 54 seconds. Two identical content groups provide a seamless loop. Each row owns its visibility flag. IntersectionObserver pauses each offscreen row, document visibility pauses hidden-tab motion, and cleanup disconnects the observer and removes the listener. No new animation frame loop, interval, or GSAP timeline is needed. The user's explicit request to enable Store animation overrides the global static preference only for these Store tracks, without changing the homepage or saved site preference. An icon-only, keyboard-accessible pause/resume button remains. Other reduced-motion transitions stay disabled. The notification button and social links reuse the existing cursor-origin radial fill helper.

## Email limitation

No notification service, contact email, subscription storage, or endpoint is configured. The form validates an email and reports that notifications are not open yet. It neither sends nor saves the address and never reports a successful subscription. Connect the chosen service before enabling real signups.

## Validation

- ESLint and TypeScript passed.
- Production build passed, including the statically generated `/store` route. The first sandboxed attempt hit the known Windows path canonicalization access error; the same build passed with normal filesystem access.
- Browser inspected at 1440 x 1000, 740 x 870, and 390 x 844. At mobile width, document scroll width equals client width (378 pixels with the scrollbar), with no horizontal overflow.
- Invalid email rejects submission; a valid email submitted using Tab and Enter displays the truthful availability notice.
- Mobile menu opens and closes with Escape. Back-to-top works. Homepage navigation retains its original footer and paused interactive teddy video.
- Live motion verified after the requested Store-specific opt-in: rows 1/3 moved from x=-3.08 to x=-586.43 while rows 2/4 moved from x=-2145.57 to x=-1627.04. All four tracks run in view, pause with the icon, resume with Enter, and pause offscreen at the footer. Global site motion preference remains unchanged.
- Fresh Store tab has no console warnings/errors. Temporary hot-reload errors while the new files were first created resolved.
- Current screenshots: `assets/review/store-branded-desktop.jpg`, `assets/review/store-branded-mobile.jpg`. Mobile headline is 39px and notification helper 17px. No horizontal overflow at 390px viewport.

Existing unrelated working-tree edits were retained. Homepage CSS, header masks, loader, teddy interaction, and other route components were not edited. The shared footer change is a route conditional only.
