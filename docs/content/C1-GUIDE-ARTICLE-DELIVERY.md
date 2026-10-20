# C1 Guide Article — illustrated editorial redesign

19 October 2026. Owner approved the two-asset plan with “ok kardo”. **Guide Article implemented and locally browser-verified; owner visual approval pending. C2 not started.** This is a development visual prototype, not a researched, tested or published guide.

Preview: http://localhost:3001/dev/content-c1/guide . Other C1 views keep the previous full-width treatment. This direction supersedes Apple/pastel-shell styling for Guide Article only.

## What changed

- Original illustrated block-world hero before the article, with a separate mobile crop and a gentle organic edge into the warm-white reading area. No outer page card. Picture selects the mobile asset; eager/high-priority image loading avoids an unconditional desktop preload on mobile.
- Scoped, self-hosted Nunito Sans for title, prose and rails; sentence-case headings. Existing IBM Plex Mono for code. Body 18px/1.75 desktop, 17px/1.75 mobile; desktop reading column capped at 700px.
- Left rail contains only On this page anchors. Right rail contains the next planned guide and a proposed course path; plugin children expand in a native disclosure. Sticky rails on wide desktop, right panel below article on smaller desktop, one column and collapsible contents on mobile.
- Hosting/domain → first server → plugins → advanced setup → launch/maintenance hierarchy demonstrated without public routes or fake finished child guides. WorldEdit/WorldGuard/LuckPerms/AuthMe are planning labels, with AuthMe explicitly conditional. No plugin recommendation or compatibility claim researched here.
- All nine original C0 technical-outline sections retained, including tables, non-executable code sample, evidence slots, sources, testing disclosure, corrections and related reading. Contributor/date/testing still pending. New introductory bridge illustration is decorative, not evidence.
- Shared navbar/footer unchanged; exactly one footer. Existing floating C1 controls retained. Guides home checked to retain Arial and its existing uppercase headings, without Guide Article artwork.

## Artwork and serving

Built-in **image_gen** used for two approved original assets; not CLI/API fallback. Originals, exact prompts, dimensions, approval and serving notes are in [asset manifest](../../assets/content/c1-guide/manifest.json). Paths from this document resolve through the workspace root; direct files are `assets/content/c1-guide/hero-original.png`, `trail-original.png`, `hero-desktop.webp`, `hero-mobile.webp`, `trail.webp`.

Hero export 1920×720, 346096 bytes; mobile crop 900×700, 160504 bytes. Trail export 1100×367, 170532 bytes; RGBA alpha confirmed, with 194055 fully transparent pixels of 403700 total. Original trail 2172×724. Reference artwork/branding not copied. No reference images shipped as site assets.

Assets are outside `public/`, served only by `/dev/content-c1/artwork/[asset]`. Both proxy and handler require development + loopback host. Static Map allowlist prevents arbitrary file selection; unknown, `toString` and `__proto__` asset names return empty 404. Every response no-store/private and noindex/nofollow/noarchive. No production content registry, publishing workflow, production navigation, CMS, DB or provider changes.

## Verification and limits

| Check | Evidence/result |
| --- | --- |
| Build | Isolated `npm run build -- --webpack`, `MEMBER_PROFILE_ISOLATED_TEST=yes`, `MEMBER_PROFILE_TEST_DIST=yes`; 42 static pages, passed |
| TypeScript / lint | Typecheck and focused lint passed. Full lint zero errors, existing unused `source` warning in untouched `scripts/import-profile-game-catalog.mjs:35` |
| Isolation tests | 19 tests passed; proxy matrix now includes artwork paths: 90 request combinations plus source integration assertion |
| Responsive browser | Widths 1440, 1100, 768, 390, 320 checked; document fits all widths. Reading width 700px at desktop/tablet, 330px at 390 viewport, 260px at 320. Nine steps and one footer retained |
| Typography/images | Browser-computed Nunito Sans on H1/body. Three images load; mobile picture selects hero-mobile. Image crops inspected. Other view remains Arial/uppercase |
| Keyboard | Native On this page collapse/expand and plugin disclosure checked; Enter section links navigate to #step-2; ArrowRight scrolls table 40px; visible 3px green focus outline confirmed |
| Contrast | Palette text combinations calculated: minimum 4.5058:1 across selected white/warm/sage/disclosure surfaces. [Token results](evidence/c1/guide-illustrated-contrast.json). Not a full accessibility audit |
| Reduced motion | Zero CSS animations observed in article; scoped reduced-motion rule suppresses descendant motion. Browser API does not expose OS reduced-motion emulation, so no system-setting toggle claimed |
| Asset access | Three dev assets HTTP 200 with image/webp and private/no-store; unknown/prototype-name paths 404. [Dev HTTP results](evidence/c1/guide-artwork-dev-http.json) |
| Real production exclusion | Local built production on temporary port 3002: guide and all three artwork URLs HTTP/RSC 404, zero-byte bodies, noindex/private/no-store. [Results](evidence/c1/guide-illustrated-production.json). Temporary server stopped; dev 3001 kept running |
| React review | Server-rendered components, no new client effects/state/timers/listeners; native disclosures; decorative images empty alt; narrative hero descriptive alt; real links only to existing C1 views/anchors |

The proposed child guides remain unwritten and are not clickable article destinations. No real server/client/plugin/backup test performed. Byline, versions and article dates remain TBD. No release, production deployment or external posting performed. Preserve existing dirty work and recovery files; no cleanup/reset/staging/commit/push.

## Captures

- [Desktop start](evidence/c1/guide-illustrated-desktop-top.jpg)
- [Desktop three-column reading](evidence/c1/guide-illustrated-desktop-reading.jpg)
- [Full desktop](evidence/c1/guide-illustrated-desktop.jpg)
- [Mobile start](evidence/c1/guide-illustrated-mobile-top.jpg)
- [Full mobile](evidence/c1/guide-illustrated-mobile.jpg)
- [Responsive measurements](evidence/c1/guide-illustrated-browser.json)

Some `heroSource` readings in the responsive JSON are empty immediately after changing viewport/picture selection; subsequent loaded-image checks and the captures confirm both assets load. This is not reported as a failed image or a completed browser network audit.

Stop for owner visual review of this page. Other page redesigns wait for the next owner instruction. C2 not started.

## Theme background refinement

Owner requested persistent, topic-independent theme scenery after approving the article design. Added original code-native SVG trees/foliage, crescent moon, stars/birds and ochre/sage flowing landscape in GuideThemeBackdrop. It takes no article data; current attachment is Guide Article only. No new raster generation or reference artwork copy. Reading column stays white; decorative layer is aria-hidden, pointer-events:none, clipped independently so sticky rails remain functional. Desktop 1440 and mobile 390/320 fit viewport with article widths 700/330/260 respectively. Existing hero, font, content and navigation retained. Evidence: evidence/c1/guide-theme-background-review.jpg, guide-theme-background-desktop.jpg, guide-theme-background-mobile.jpg and guide-theme-background-checks.json. Focused lint/typecheck passed. Owner visual review pending; C2 not started.


## Curved scenery, white navbar and live reading progress

Owner refinement implemented: tree scene lower cap now uses a curved contour; lower landscape has a wave-shaped bottom mask and is centered at 70% of article-world height rather than attached to the footer. Browser measurements confirmed 70% placement and approximately 1454px between the landscape end and footer start in the desktop layout, leaving a white ending. Navbar and navigation pill are white only while Guide Article exists; scoped :has selectors revert on leaving this preview. Root and internal scrollbars use thin sage styling.

GuideContents is now a small Client Component: passive scroll/resize/hash listeners, one requestAnimationFrame per pending update, ResizeObserver for article layout changes, and complete listener/observer/frame cleanup. Active location updates aria-current=location, selected row/dot and progress rail. Passive PageDown changed selection independently of the URL hash; anchor selection of step 5/step 8/related reading verified. Normal rail transition is .24s; current browser prefers-reduced-motion=true, so animation is correctly suppressed by the scoped media rule. This supersedes the earlier server-components-only implementation note for the contents control. No tracking/backend or persistence added.

Focused lint/typecheck and isolated production build passed. Browser widths 1440/390/320 fit without horizontal document overflow. Guides home retains its previous grey header and default scrollbar after leaving Guide Article. Captures: evidence/c1/guide-curves-progress-desktop.jpg, guide-curves-progress-mobile.jpg, guide-white-before-footer.jpg; measurements guide-curves-progress-checks.json. C1 visual review pending; C2 not started.

## Smooth contents marker and ornaments on white

Latest owner refinement: broad ochre/sage/dark landscape fills removed from the theme SVGs; trees, leaves, crescent, stars, birds and small line flourishes remain on the white page. Hero artwork retained. Guide-only navbar stays white; navigation pill and existing notification/coin utility backgrounds use light sage `#edf4e9`. The current browser session is signed out, so utility tint is source-verified on the existing selectors, not claimed as a signed-in visual capture.

Contents links now keep the same 600 weight when selected, preventing active-state line wrapping/reflow. One inset marker moves continuously between measured link centers as the article scrolls; marker and fill share a 280ms transform transition. The marker is 5px inside the nav boundary rather than a negative-offset pseudo-element. Browser sampled an in-flight transform at 559.905px against its new 33.3256px target, then confirmed the settled transform matched that target. First/last section navigation, passive scrolling with unchanged hash, and `aria-current` updates checked.

Correction to the preceding motion note: the existing site explicitly sets `data-motion="on"` as its owner-selected motion policy. Unconditional C1 reduced-motion rules incorrectly overrode it. Both C1 modules now follow the root policy: OS reduction suppresses transitions when the explicit site-on override is absent. This fixes animation in the current browser (OS reduce + site on); no global motion setting changed and no system preference toggle claimed.

Desktop 1440, mobile 390 and narrow 320 fit without horizontal document overflow; mobile contents keyboard collapse/reopen and 5px marker inset checked. Typecheck and full lint passed with the same unrelated `source` warning. Initial sandbox build hit mapped-drive EPERM; authorized access retry passed isolated webpack production build (42 static pages). No isolation/publishing logic changed.

Latest captures: [desktop opening](evidence/c1/guide-ornaments-desktop.jpg), [desktop contents](evidence/c1/guide-smooth-progress-desktop.jpg), [mobile opening](evidence/c1/guide-ornaments-mobile.jpg). C1 owner visual approval pending; C2 not started.

## Article-owned curve and first-section progress

Latest owner refinement supersedes the image-only curve: the full-width white article wrapper now owns the SVG-masked curved cap, which overlaps the rectangular hero. Removed the negative top margin on the central header so it cannot protrude as a straight rectangle through that cap. The same edge works independently of the source image aspect ratio; existing artwork and responsive cropping retained. Desktop/mobile captures show the single continuous transition.

TOC highlights attach to the rail center with square left corners and 7px right corners. Rail endpoints now sit 4px from the first/last row edges (previously 16px). Hero/intro state has no selected section, a grey marker and zero fill. Progress interpolates between row starts across each section's reading span, including the final row's full height; first section and hero share the exact starting coordinate. The 135px reading threshold matches the existing section anchor offset. Marker/fill use the existing motion policy and 280ms transition; listener/observer cleanup retained.

Browser evidence: hero state `aria-current` absent, grey `rgb(132,150,141)`, progress `0.000`, marker transform `0px`. Clicking first section placed its top at 134.719px and marker at 0.068px (no initial center-position jump). Second section marker 57.597px matched its row start 57.594px; rail top/end inset 4px, highlight begins at rail center, radius `0 7px 7px 0`. Widths 1440/390/320 had no document overflow; mobile keyboard disclosure checked. Typecheck/full lint/isolated webpack build passed (42 static pages); one existing unrelated unused `source` lint warning remains. No production gate, content, asset-generation, shared navbar/footer or later-phase implementation changed.

Captures: [desktop curve and neutral rail](evidence/c1/guide-synced-curve-desktop.jpg), [first section](evidence/c1/guide-first-section-progress.jpg), [mobile curve](evidence/c1/guide-synced-curve-mobile.jpg). C1 owner visual approval pending. C2 not started.

## Scroll-frame synchronization and themed navbar

Owner reported continuing first/second-section lag during scrolling. The previous 280ms transform transition retargeted after every scroll update, so indicator position could trail short sections. Removed this additional transform tween. The existing passive-scroll/requestAnimationFrame scheduler now writes marker and fill CSS variables together in the same frame; React updates only when the active section changes. Idle has no permanent animation loop. Resize/hash handling and full frame/listener/observer cleanup remain. Colour fade remains; scroll itself supplies movement. This supersedes the earlier 280ms marker/fill transition notes.

Rail now has z-index 1 above row backgrounds; dot has z-index 2. Highlights and focus controls remain usable because the decorative rail/dot ignore pointer input. Hero grey/zero state retained.

Guide-only header uses the same self-hosted Nunito Sans through a server-rendered, `body:has(guide)`-scoped font variable. Original logo geometry retained, colour `#255b56`; wordmark weight 800, nav weight 700, green text and green registration control. No shared-header source edit. Browser confirmed both brand/nav computed fonts are Nunito Sans and logo colour rgb(37,91,86). Leaving for Guides home restored Archivo Narrow, black brand text and the existing grey header.

Browser measurements for sections 1 and 2: marker target/rendered transform 0.0679884px/0.0679884px and 57.5970792px/57.5971px; second-section fill target/rendered scale 0.092788609/0.0927886. No transform transition remains; colour transition alone is 0.2s. Anchor navigation and zero-progress initial state verified. Native keyboard scrolling was sampled, but this is not a continuous wheel-input recording or a frame-rate benchmark. Desktop 1440, mobile 390 and narrow 320 fit without horizontal document overflow. React checklist: no per-pixel React state, no added dependency/client bundle, native links/aria-current retained, DOM writes limited to owned decorative style variables. Typecheck/full lint/isolated webpack production build passed (42 static pages); same unrelated unused `source` lint warning.

Latest captures: [desktop reading, raised rail and navbar](evidence/c1/guide-frame-sync-desktop.jpg), [mobile navbar](evidence/c1/guide-themed-navbar-mobile.jpg). C1 owner visual approval pending; C2 not started. No commit, push, deployment or provider changes.

## Original navbar font, pill registration and submenu handoff

Latest owner instruction restores the homepage font for INFIRALS/nav links: removed the Guide Article header font/weight overrides and the temporary font variable; article Nunito Sans remains. Green guide logo/nav palette retained. Guide-only INF coin container border now uses sage `#c5d7c4`; current session is signed out, so this border is source-verified, not a signed-in capture.

Owner explicitly extended the registration radius change to the main shared navbar. Header registration controls (including inert tone replicas) now use 48px pill corners, matching the navigation capsule. Responsive computed radius 48px verified on homepage desktop and guide desktop/mobile. Other registration controls outside the navbar are unaffected by the selector.

Reproduced submenu bug: Explore had `--menu-base-background:#edf4e9` and green text; switching directly to Discover left the new portal without its paint variables and it fell back to grey. `useNavbarPanelTone` depended only on boolean open/enabled, which stay unchanged across an open-menu switch. It now also depends on the active submenu identity supplied by DesktopNavigation, so the old observer/frame/listeners clean up and the new portal initializes. Entrance/marker animation, section geometry, complementary clipping and scrolling tone logic retained.

Verification: Explore → Discover now keeps sage/green paint in Guide Article; same pointer transfer and reverse transfer verified on homepage. Actual homepage scrolling with the submenu open retained dark header/menu at scroll 2000/3104 and white header/menu at 5104; mask geometry changed with the chapter as before. Original Archivo Narrow computed for both guide brand/nav; article font remains scoped. Widths 390/320 have no horizontal document overflow. Keyboard/registration navigation semantics unchanged. Two new regression tests exercise the actual hook: replacing an open portal paints it, scroll still repaints, and close removes all scheduled frames/listeners/observers. `node --test tests/navbar-panel-tone.test.mjs`, typecheck, full lint and isolated webpack build passed (42 static pages); same unrelated unused `source` lint warning. A temporary homepage tab first loaded an invalid dev chunk during compilation; reload resolved it, and the established desktop tab supplied the final scroll evidence. No loader/auth changes made.

Captures: [guide submenu with original font](evidence/c1/guide-navbar-original-font-menu.jpg), [mobile pill](evidence/c1/guide-navbar-pill-mobile.jpg), [homepage dark menu](evidence/c1/navbar-hover-dark-section.jpg), [homepage white chapter with menu open](evidence/c1/navbar-scroll-white-transition.jpg). Shared-navbar exception is limited to the explicitly requested radius and submenu bug. C1 visual approval pending; C2 not started. No commit/push/deployment/live provider changes.

## Near-black branding and article control samples

Owner requested near-black logo/INFIRALS text with a subtle 5–6% green effect. Guide-only wordmark now uses `color-mix(in srgb,#141414 94%,#255b56 6%)`; original homepage font retained. Both original SVG paths inherit the same colour. No homepage branding change.

Added the final article section `#button-preview`, also reachable from On this page, with clearly labelled development UI samples: primary, soft secondary, outline, underlined text, native disabled, disabled loading sample and accessible icon-only link. Enabled samples link to real local preview routes/section anchors; no fake save/publish functionality. Disabled examples retain disabled styling on hover; no perpetual loading animation, tracking or backend added. Controls have 46px minimum height, rounded pills and existing green focus outlines; sample grid collapses to one column below 600px.

Typecheck, full lint and isolated webpack production build passed (42 static pages; same unrelated unused `source` lint warning). Latest browser attempt returned “Local browser use is disabled in Work settings”; therefore no fresh desktop/mobile/hover/focus screenshot or visual pass is claimed for this refinement. A separate local HTTP attempt was denied by socket permissions and is not counted as verification. Earlier captures describe earlier iterations only. Owner visual approval remains pending, C2 not started.

Owner follow-up: primary/outline sample icons now sit inside 30px circular badges, with translucent white on the primary and soft sage on the outline. Right inset reduced so the circle sits neatly inside the outer pill; 46px minimum control height retained. Decorative badge/icon excluded from accessible names. Focused ESLint/typecheck passed; browser visual check remains pending under the same disabled-browser setting. C1 only.

Owner subsequently confirmed “yeh page toh done hai” and selected Roundup Article for explanation before further design. Guide Article visual direction is approved by the owner. This does not retroactively claim a fresh browser capture of the final button refinements, approve article facts/testing/publication/release, or approve all remaining C1 layouts. Roundup redesign has not started; C2 not started.

