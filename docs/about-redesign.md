# Combined About page

2026-10-09. Supersedes the separate company-pages plan after the user's new screenshot brief.

## Reference and content

Inspected https://www.dayos.com/company in the browser: black editorial hero; rounded white chapter; sticky left rail with a changing active section; numbered principles with a gray fill, dark number, and yellow edge; large closing statement; update cards; grouped footer. The live principle background transition measured 0.35 seconds. Use the supplied layout and interaction direction with original INFIRALS copy, branding, and existing homepage fonts. Do not reuse Dayos business claims, partnerships, team metrics, blog articles, or branding.

Verified origin wording in V3 `components/landing/OriginIntro.tsx` and `OriginStory.tsx`, alongside the current `S:/CoreProjects/info.md`: Shri Krishna's Sudarshan Chakra, infinite spirals, continuous movement, and connection. No V3 implementation or styling was imported.

## Implemented structure

- Black text hero with original INFIRALS statement.
- Rounded white chapter with sticky Vision / Mission / First principles / The team navigation and an active pentagon. The later refinement removes the yellow progress line.
- Vision introduces the Krishna-inspired brand meaning and connected-community ambition.
- Mission includes the planned xStudio/xSkills and coming-soon Store direction.
- Five original guiding principles with 0.4-second hover/focus feedback.
- Team introduction uses supplied founder/core-team facts; detailed profiles are intentionally left for the later team edit.
- Three clearly labelled coming-soon blog placeholders, followed by the full shared footer.
- Next Chapters uses the shared homepage creator-card surface with Phosphor icons. The latest refinement removes banners and adds a softly revealed dot pattern on hover/focus instead of a gradient fill.
- Deleted standalone Vision and Future Platforms page implementations and unused company-page wrapper. Updated internal links and added permanent redirects from their old URLs to About sections.

## Header and route motion

Hero glass exists only on the homepage. Other shared headers remain sharp and opaque; original section masks and rounded-edge paths are unchanged. About starts behind the header with a black surface; the white chapter changes only the portion it overlaps. Realms retains its existing opaque paper gradient and has no header backdrop blur.

Removed route backdrop blur. A solid surface fades in over 0.25 seconds, shifts from the currently visible page tone to the destination tone over 0.25 seconds, then reveals the destination over 0.4 seconds. Matching colors use a shorter 0.1-second hold. No artificial route-loading delay is added. Hash anchors within About scroll smoothly when motion is enabled and instantly when it is disabled.

The user requested always-on About motion and removal of its toggle. Entering About now explicitly enables the existing motion preference. This is an intentional override of the system's reduced-motion default on this route; other routes retain the shared preference mechanism.

## Validation

- Lint, typecheck, production build, and diff whitespace check passed. Build includes `/about`; the two deleted page layouts are absent.
- Desktop 1440 x 900, mobile 390 x 844, and narrow mobile 360 x 800 inspected. No document horizontal overflow in sampled About layouts.
- Rail stays at the header offset and tracks First principles and The team after keyboard/anchor navigation. Mobile uses a compact sticky row.
- Keyboard focus reveals the principle gray fill, black number, and full yellow edge. Final motion-on computed transition duration is 0.4 seconds.
- Motion-off removed active reveal transforms and retained readable content. Motion restored to on after testing.
- Observed white-to-canvas and canvas-to-black route color targets; overlays settled to opacity 0 / idle, with backdrop filter `none`.
- Old URLs reached `/about#vision` and `/about#future-platforms` in the browser.
- Homepage retained one glass element and a paused video. ArrowRight advanced teddy time from 0 to 0.2425 seconds while paused.
- Realms retained its opaque paper gradient, no company-page wrapper, and no header backdrop blur.
- Fresh About production tab had no warning/error logs.
- Footer motion sample: zero running CSS animations including pseudo-elements, zero canvases. New reveal tweens are finite. Navigation observer gates updates offscreen and disconnects/cancels its listeners/frame on cleanup. No continuous scroll ticker was added.
- Screenshots: `assets/review/about-combined-hero.png`, `about-combined-principles.png`, and `about-combined-mobile.png`.

This is an interaction/layout review and source cleanup audit, not a long-session heap or GPU performance certification. Blog articles and full team profiles remain intentionally unfinished content. Navigation testing also exposed a pre-existing missing `/assets/landing/gaming/creator.webp` on the older xStudio route; that unrelated page was not redesigned here.

## Later spacing and motion refinement

- Hero is pinned while the white chapter rises and grows over it, using the homepage ScrollTrigger pattern. Its backing is black so rounded corners match the previous section. Contexts revert on unmount and pending font refreshes are guarded after disposal.
- About's overlapping white header surface is opaque #e5e5e5 with a mist navigation pill. Homepage glass and its original mask geometry remain intact.
- Removed the motion toggle and rail progress line; increased rail label size, story spacing, description size, principle padding, and right gutter. Moved the divider and content left. Vision/Mission labels use bordered rectangles and green dots.
- Next Chapters reuses CreatorCardSurface, also used by the homepage creator wall. Blog placeholders share the homepage closing-card pointer-origin radial-fill helper and diagonal arrow animation; keyboard focus also fills the cards.
- Production browser review confirmed the hero stayed at top 0 after scrolling 585px, active section changes, loaded artwork, cursor-origin blog fill, and keyboard Tab between blog cards. Mobile 390 x 844 showed the rising chapter, sticky row, stacked cards, and no document overflow. No errors/warnings were captured in the mobile review tab.
- Homepage regression check retained one hero glass element and a paused teddy; ArrowRight moved video time from 0 to 0.2425 seconds. About pinning was absent after navigating home.
- Latest lint, typecheck, and production build passed. Screenshots: `assets/review/about-refined-cards.png` and `about-refined-mobile.png`.

## Team lanyard and navbar page label

Added a condensed ABOUT label after an inline divider next to the navbar wordmark, mirrored in both clipped tone skins. The route-label map is ready for future Careers and Terms pages; Home has neither divider nor page label. No new routes were created.

The team section now displays the four supplied portraits in section-local cream ID badges adapted from the pasted reference: canvas lanyards, front/back flip, pointer drag, arrow-key swing, and Home reset. Shared motion preference governs physics, including the user's explicit About motion-on setting. IntersectionObserver and document visibility pause offscreen/hidden physics and foil animation; settled physics stops requesting frames. ResizeObserver, pointer capture cancellation, listeners, observers, and RAF are cleaned up on unmount. Cards do not float over unrelated page sections.

Desktop and 390px mobile browser checks confirmed loaded portraits, navbar label fit, front/back interaction, keyboard swing, pointer displacement, and offscreen idle state. No console warnings/errors were observed. Lint, typecheck, and production build passed. Proof: `assets/review/about-team-id-cards.png` and `about-team-mobile.png`. Additional profile details remain limited to verified roles and supplied aliases.

## Pending requested font replacement

Latest refinement: removed the hero breadcrumb and lead-to-headline margin. About's white header skin now has a black Register button with white text; existing section-shaped masks still govern the transition, including partial overlap. The passion statement uses the already loaded Inter family at weight 450 with 1.2 line-height. Production desktop and 390px mobile checks confirmed no platform banners, dot hover/focus feedback, black white-phase button, no mobile overflow, and no warning/error logs in the review tab. Lint, typecheck, and production build passed. Screenshot: `assets/review/about-icon-cards-dots.png`.

The user's later font request supplies `C:/Users/onoto/Downloads/variables.css` and `tokens.json`. These define SuisseIntlCond for display, SuisseIntl for narrative/UI, and SuisseIntlMono for labels, including 400/450/500/700 weight roles. They contain no font binaries or font-loading declarations. No matching WOFF/WOFF2/TTF/OTF files were found in the project asset folders, Downloads, Windows Fonts, or the user font folder. Actual font assets are required before the replacement can render reliably. Do not claim that changing family names alone installs these fonts. Current verified preview retains the existing homepage font substitutes pending those assets.

## Team panel refinement

The latest user sketch supersedes the four-card strip: larger THE TEAM heading, alternating rounded grey founder panels with information opposite the badge, and two tall manager panels with their introductions below. On mobile the founder information follows the badge and manager panels stack. Badges are draggable across their entire own panel, over text, and remain where dropped; arrow keys move them, Enter flips, and Home resets. Real names, roles, user-supplied addresses and birth dates, decorative profile IDs, and back-side social icons are included. Pending manager dates show 01 Jan 2000 (TBD); pending social URLs use # without changing scroll position. Portraits use short hair-to-neck crops.

The Visit Careers link now resolves to a small /careers holding page with no invented openings or application flow. Desktop and 390px mobile checks verified clipping, no horizontal overflow, founder alternation, manager stacking, drag over copy, keyboard flip/reset, pending-link behavior, navigation and zero team canvases after leaving About. No warnings/errors were captured. Offscreen badges pause their physics and foil effects; reduced-motion handling remains in the shared preference system, with the existing explicit About motion-on override retained as requested. This was a layout/interaction check, not a long-session memory certification.

Latest follow-up supersedes parked badge placement: badges are now 512px high and 288px wide with responsive shrinkage, right-positioned portraits in a 16:9 frame, and a 16% opacity dot-grid hover. Drag constraints no longer block panel edges; rounded grey overflow clips the badge and pointer capture lets release initiate spring return. Pull direction rotates the badge, and the rope returns to its original length. Rest detection checks both displacement and movement before cancelling frames. The centered underlined Careers CTA is outside the sticky sidebar's grid, so the rail exits with the team. Latest Updates has increased top/bottom padding.
