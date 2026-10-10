# Esports cinematic sequence

Scope: only the Esports page, its hero, route CSS and documentation. No homepage or shared navbar/footer code changed in this revision.

## User reference

Inspected `Recording 2026-10-09 225442.mp4`: 4.70 seconds, 1870 x 916, 30 fps. Its foreground moves fastest, title at an intermediate rate and background slowest, revealing a black content section. Six inspected frames are saved in assets/review/esports-reference/. The pasted component is treated as an interaction reference: existing GSAP is reused, with no obsolete Lenis dependency, third-party art/branding, global ticker change or kill-all-trigger cleanup.

## Story and camera

Opening: the supplied empty-podium plate is zoomed 1.75x with podium 1 centered, under “THE THRONE IS EMPTY. MAKE IT YOURS.” The video stays at time zero for a short opening hold. First scroll pushes to a 2.25x doorway shot and reaches 20% of the video duration at 14% of the timeline; copy moves right. Crossing the room shifts copy left and frames the competitor/podium toward the right. The podium approach (approximately 72% of video duration) returns the camera to center. Trophy lifting finishes by 76% of the timeline.

Five quotes include the new opening and retain red strong-word emphasis and the existing MorphingText component. Its inactive text layers are driven by the Esports timeline; external layer resets are detected so motion overrides do not leave stale words. Final copy grows and centers between the video background and a separate higher-z-index transparent PNG foreground. The old watermark badge has been removed from the hero.

The cutout preserves supplied art approximately, with minor image-model drawing differences documented in assets/esports/README.md. When the transparent foreground takes over, the supplied empty-podium plate replaces the occupied room plate behind it to avoid duplicate silhouettes.

## Layered exit and new section

Desktop stage: 530svh; mobile: 460svh. ScrollTrigger damping: 0.45 seconds. Final 20% moves background upward by 30% of the camera height, title by 60%, foreground by 90%. A soft black foreground floor rises and the new black YOUR NEXT MOVE chapter overlaps into the exit naturally. The former creators section was removed from Esports. New content says that teams/recruitment are in planning and links only to the verified INFIRALS Discord community.

## Accessibility and cleanup

Muted paused footage, forward/reverse seeks, Page Up/Down and Enter local motion toggle remain. Reduced motion uses static supplied imagery and direct shot states without camera interpolation or moving parallax layers. IntersectionObserver and document visibility pause offscreen/hidden work; ResizeObserver maintains responsive camera coordinates. Cleanup disconnects both observers, removes media/document listeners and reverts only the local GSAP context. No additional continuous animation loop was added.

## Verification

Lint, typecheck and production build pass. Browser checks cover desktop/mobile opening and camera framing, center trophy silhouette with text behind it, layered exit into the replacement chapter, reverse seeking, keyboard/reduced-motion behavior, offscreen pause and absence of horizontal overflow. Physical touch devices and production hosting remain untested.

Mobile trophy framing enlarges the final podium to fit the portrait viewport and moves the final headline into the silhouette plane. A content-only MutationObserver and a one-shot mount frame keep the shared inactive text layers synchronized; both are cleaned up on unmount.


## Kling replacement
The current runtime clip is the new 5.04-second Kling source. Both stills and the new transparent PNG original come exclusively from screenshots of this clip. All eight superseded Gemini project assets and the logo overlay were removed. Video times use normalized fractions of actual duration instead of ten-second constants. Quote copy, ordering and scroll beats are unchanged pending the next user brief.

## Storyboard refinement
The supplied layout sketches now drive five compositions: centered empty podium, doorway close-up with right copy, wider walk with right copy, split pressure/back-yourself copy around the podium step, and centered trophy type behind the transparent winner. Quotes use route-scoped Barlow Condensed 800. The room is masked into black with changing soft side boundaries. Mouse-only GSAP quickTo movement shares bounded 16px horizontal and 12px vertical drift between the video/stills and PNG. Mobile and reduced-motion disable pointer drift; hidden/offscreen pauses tweens, and unmount removes listeners and kills owned tweens. Scroll remains the film playhead, with reversible PNG handoff and depth exit into the black next section.

Validation: desktop opening/doorway/split/trophy screenshots inspected; pointer input produced matching X/Y transforms on both scene layers; mobile has no horizontal overflow; reduced-motion keeps video at time zero until explicit Enter opt-in; Page Up rewinds the film. Lint, typecheck and final production build pass. Homepage and shared header files were not edited in this refinement.

Esports navbar refinement: transparent black glass with an 18px backdrop blur feathered 80px below the header. The scene now extends behind navigation. A route-owned decorative glass surface leaves the shared tone clip paths and control geometry intact. Event-driven RAF updates keep glass active until the second section bottom crosses the header, including instant Home/End jumps; cleanup removes the surface, listener, frame and resize observer. Homepage/shared header source is unchanged.

Quote direction update: each beat now uses a stationary layout with 0.8-second GSAP power2.inOut opacity transitions instead of visible position/scale or morph travel. The opening is lower and larger, doorway typography targets 3x and walking/final typography 2x with viewport-height caps to keep copy readable. Split pressure typography is enlarged. All quotes have layered dark shadows; SVG threshold filtering is disabled on this route so shadows survive. The final quote starts at 79% scroll after the PNG handoff, ahead of the background and behind the winner. The navbar upper 50% is solid black, and its lower half fades from opaque to transparent using the measured header height. Owned fade tweens pause when hidden/offscreen and are killed on cleanup.
Validation for the quote update: stationary copy transforms inspected at the doorway and pressure beats, larger walking/right alignment and final winner occlusion inspected on desktop, mobile opening/doorway and horizontal overflow checked, reduced-motion retains the paused video and immediate quote states. Lint, typecheck and final production build pass. The navbar glass itself is feathered to avoid a sharp backdrop boundary.

Ending sequence correction: film now finishes at 50% of the extended hero, remains on its last frame until 60%, PNG handoff occupies 60-63%, final copy reveals from 72%, and upward depth exit begins only at 84%. The sequence rewinds from scroll position. Hero scroll length increases to 830svh desktop / 760svh mobile to give each ending step its own scroll hold without slowing the earlier film. Desktop pressure copy is explicitly hidden outside the split presentation, and quickTo fades now start from the current DOM opacity to prevent stale tween values flashing the relocated quote.

Reverse-scroll correction: removed independent wall-clock opacity quickTo tweens. Quote opacity now comes directly from the same scroll progress as video, PNG and exit geometry, with power2.inOut opacity envelopes and a single 0.8-second ScrollTrigger scrub. This prevents old fades from reviving hidden or relocated copy during a direction change. Earlier headings may reappear only when rewinding into their own shot; the final quote remains absent throughout video-end and PNG-only holds.
Verification: desktop forward PNG hold at progress .719 had PNG opacity 1 and copy 0; text hold .839 had copy 1; reversing to .719 restored both main and split copy to opacity 0. Plain desktop pressure text remains forced hidden. Mobile reduced-motion keeps time 0 with no horizontal overflow. Lint, typecheck and production build pass.

Latest polish: navbar glass switches off at layered-exit (84%) and restores on rewind via a phase-only MutationObserver with cleanup. A dedicated title drift wrapper follows the same X/Y quickTo targets as background and foreground, preserving scroll-owned text geometry. Shadows are lighter. The end still eases in over 4.5% scroll with subtle sepia/desaturation and a podium-centered vignette; PNG fades with power2.inOut, extended to 67% below 1200px. Mobile end zoom now uses eased 1.1-1.35 framing instead of the earlier steep 1.1-1.6 ramp. Verified at 1100px: all three pointer transforms matched; layered exit had glass=false, display=none, solid black navbar. Lint/typecheck/build pass.

## Locked finale and recruitment chapter (2026-10-10)
The final scene now holds after the PNG handoff and quote fade. Removed all upward hero/foreground/title exit transforms and the black-floor wipe. The one scroll driver ends at progress .745 when the following chapter starts entering; CSS sticky holds the stage until the rounded light chapter completely covers it. Desktop/mobile journey heights are 744svh/692svh to preserve the earlier story pacing. Mouse drift remains shared between title, background and foreground. The route-owned navbar glass disables at the locked phase and restores when rewinding into the story.

Replaced the black placeholder with five About-inspired sections: team interest, nine target games grouped by PC/mobile, team mindset, INFIRALS purpose, and a Discord interest CTA. Games are verified against info.md section 14 and labelled as planned rosters. Formal applications/tryout details remain undefined. New content is server-rendered, with route-only CSS/fonts, local anchor navigation, visible keyboard focus, and the existing shared footer. No homepage/shared navbar source changes.
Validation for the locked chapter: desktop overlap and reverse hold retained stage top=0 and identical camera transforms while the chapter moved. At 1100px the final video time was 5.036667, all three pointer drift transforms matched, and glass=false. Mobile lock/cover and all five chapter anchors were inspected with no horizontal overflow. Keyboard Tab reached the Discord CTA; reduced-motion opening kept video time=0 until explicit opt-in. Final lint, typecheck and production build passed. Physical touch-device testing remains outstanding.

## About-style chapter refinement (2026-10-10)
Reused AboutNavigation and the existing company chapter grid, story/prose typography, labels, and first-principle row styles without modifying shared files. Sidebar now has four links: team search, games, rules, and Belong, with active section tracking and the same sticky mobile navigation. The Esports chapter uses the About white canvas, display/body fonts, spacing and rounded entrance. A route-owned motion component applies the same .7-to-1 scale entrance with 1.15 scrub, .85-second power3 reveal motion, and marker reveals. Visibility pauses work, reduced motion skips GSAP, and cleanup removes observers/listeners/tweens.

Games are grouped into one PC panel (six names) and one Mobile panel (three names), using original publisher/Steam game logos and vertical dividers. On small screens the grouped row scrolls horizontally, including keyboard access, while the page stays within its viewport. Original asset URLs are recorded in assets/esports/game-logo-sources.json; optimized WebP exports trim transparent padding. The dark Counter-Strike wordmark has a neutral backing to remain readable. Logos identify target games; they do not imply publisher affiliation or active rosters.

Replaced mindset copy with five user-requested expectations: no cheating, discipline, player respect, clear communication, and game/tournament rules. Belong remains an editorial section. The final ready-to-play CTA is open text and an underlined Discord link, with no enclosing card. Hero, homepage, About, shared navbar and footer source remain unchanged.
Validation: live About and Esports inspected at 1440x900; Esports headings use IBM Plex Sans Condensed 400 and prose uses Arial, matching About. Four sidebar links track the current section; five numbered rule rows render. All nine logos loaded. Mobile 390x844 has no page overflow, navigation sticks at 82px, and focused PC logo row moved 40px with Arrow Right. CTA has a transparent background and flows into the existing footer. During the chapter entrance, scale=.9404 while hero top stayed 0, phase=locked, and navbar glass=false. Motion cleanup/reduced-motion branch reviewed; physical touch devices remain untested. Final lint, typecheck and production build pass.

## Responsive rows and bounded sidebar (2026-10-10)
At 1200px and below, game panels wrap into three columns; at 700px and below, they wrap into two columns. Removed horizontal scrolling and the former scroll-region tab stop. Vertical dividers restart at each row. All nine logos remain in their shared PC/mobile panels.

The sidebar now contains only team search, games, and rules. Its containing grid ends 64px below the Rules list, bounding both sticky navigation and the vertical divider. Belong follows outside that grid with the same editorial alignment. Ready to Play spans the chapter content width, centered with a larger, bold heading. CTA underlines belong to their text spans, with a 3px offset; arrows are outside the underline.

The chapter entrance now scales from .7 to 1 during its first 8vh of entry (top bottom to top 92%), directly following scroll without trailing scrub lag or a separate Y offset. Removed the scrub-tween pause call because direct scrub has no timed scrub tween; reveal tweens still pause offscreen and clean up on unmount. Hero, homepage, About, shared header/footer source are unchanged.

Verified at 1200x900 and 390x844: wrapped rows have matching client/scroll widths and no page overflow, all nine logos load, text spans alone have underlines, and sidebar bounds end with Rules. Near 7.8% entry scale was .9912; beyond 8% it was 1 while hero stayed at top 0 and navbar glass remained false. Lint, typecheck and production build pass. Physical touch devices remain untested.

## Logo-only arenas and CTA handoff (2026-10-10)
Removed the Belong section and its About link. Ready to Play now directly follows Rules. The sidebar uses its existing native sticky geometry with a route-owned scroll exit starting when 10% of the CTA section is visible. The exit translates one pixel per scroll pixel and reverses on rewind; responsive GSAP contexts clean up their transforms/triggers. The divider remains bounded to Rules. Layout offsets prevent the entrance scale from shifting the exit threshold.

Removed repeated game-name captions and Planned Rosters labels. Logos now carry accessible game-name alt text. The existing planning copy remains in the recruitment introduction and target-game note. Arena panels use a lighter charcoal canvas with a subtle CSS dot grid and static vintage vignette. CS2 uses the original transparent official logo with a white rendering filter and no backing plate. An imagegen recolor was tried but rejected for rough edges, preserving the original logo geometry instead.

Desktop/mobile panels inspected with all nine logos loaded and no horizontal overflow. Typecheck, lint and production build pass. Homepage, hero, About and shared header/footer source remain unchanged.
At 1200x900, CTA top 732.39px (beyond its 10% entry threshold of 841.1px) produced sidebar top 17px and exit translation -109px. Rewinding 120px restored CTA top 852.39px and sidebar top 126px. This confirms the exit threshold and reversible one-to-one scroll movement.

## Ungraded hero finale (2026-10-10)
Removed hero sepia/saturation/contrast filters and vintage vignette. Regenerated the transparent podium/winner mask from the actual final video frame, deleted the old cutout/export, and render the original final-frame pixels through the replacement alpha mask to preserve colour and alignment. The final background frame stays visible during PNG reveal, avoiding the previous return to the empty opening image. Separate scroll beats remain video-end, PNG, then copy behind the winner. The hero driver finishes half a viewport before chapter entry to give the final quote a hold before the next section covers it. Game-panel texture remains unchanged.

Finale pacing tightened: video ends at .50, PNG begins .515 and finishes .545 desktop/.56 narrow, text begins .575, and lock is .60. Journey height shortened proportionally to 648svh desktop/606svh mobile to retain the earlier video/quote pacing. Desktop end-to-PNG delay is now about 10vh versus 66vh previously; end-to-text about 50vh versus 146vh. End-still fade shortened to .015 progress. Lint, typecheck and build pass.
