# Creators page update — 2026-10-09

Scope: `/creators` only. The shared homepage CreatorWall and shared creator list remain unchanged. The shared header change is guarded by the Creators pathname.

## Composition and assets

- Keep the blue stacked-type hero, SBlock and Dark Radian cards, white vision/what-we-do chapter, bounded sidebar, compact social logo grid, application ticket and footer.
- Dark creator roster: one featured full-width row followed by three two-column rows. Text/game tags, the supplied second lanyard component and the supplied StatsBento composition.
- Add TOYO using the verified V3 handle and Minecraft description. Its public channel avatar is cached at `public/assets/creators/toyo-avatar.webp`.
- ID front: round channel avatar and title. Strap: INFIRALS CONTENT CREATORS. Back: local QR code and only confirmed social links. Seven QR files are generated from canonical channel URLs.
- Caveat is scoped to the Creators page heading through `next/font`; shared typography remains unchanged.

## Motion and accessibility

Hero fills the viewport below the responsive navbar, with the bottom description/Explore link removed. Glass blur is 0.5px (10% of the previous 5px); outer card loops between +35px and -35px independently from the existing inner hover tilt through Web Animations. Float animations pause offscreen/in hidden documents, cancel on cleanup, and honor the shared motion preference.

The supplied lanyard uses its canvas strap/Verlet simulation. It pauses when offscreen/hidden and cancels RAF/listeners/observers on unmount. Motion-disabled mode is static with immediate flipping. Flip buttons are keyboard accessible; the hidden face is inert. Social links ignore drag capture.

Creators navbar uses the current chapter position, removing the irreversible white latch. Existing surface mask geometry handles partial overlap. Below the hero it stays white across the dark roster/ticket/footer. Main overflow uses `overflow-x: clip` rather than introducing another scroll container. Social-grid rules still retain screen-wide horizontal borders.

## Channel data

Public channel pages were visited on 2026-10-09. Public API snapshots were then obtained with the supplied key for all seven channels. Channel statistics, total uploads, highest-view upload and broadcast catalog counts are verified snapshots, not invented seeds. Highest-upload video/short classifications are confirmed against public channel tabs and recorded in `src/content/creator-upload-formats.json`; new unknown non-broadcast records are labelled video / short until classified.

The Growth tile uses a distinctly labelled illustrative demo per creator. It is not historical channel growth. YouTube Data API does not provide a Shorts flag or exact Video/Shorts split; those two counts remain unavailable. Live counts use `liveStreamingDetails.actualStartTime`, which can also include premieres. Removed/private uploads may produce a difference between channel videoCount and accessible upload-catalog length.

`/api/creators/[id]/stats` allowlists known creators. `YOUTUBE_API_KEY` is local server configuration in ignored `.env.local`; it is never sent to clients. Fetch caching, one-hour result caching and in-flight deduplication bound API work. Catalog scans stop at 5,000 upload IDs and mark incomplete results. Browser polling runs hourly only in view, stops while hidden, and aborts on cleanup. Static verified snapshots remain available on failure.

Refresh scripts:
- `node scripts/snapshot-creator-channels.mjs`: public-page fallback data/avatar.
- `node scripts/verify-creator-top-formats.mjs`: top-upload format confirmation.
- `node scripts/snapshot-creator-api.mjs`: verified API snapshot refresh.
- `node --test tests/youtube-public.test.mjs`: API catalog/pagination/classification and sanitized error tests (Node 24).

## Validation

Lint, TypeScript and production build pass. Two API-helper tests pass. All seven QR assets exist, and the supplied API key is absent from built client assets. Browser access was denied by the tool policy in this session; desktop/mobile visual layout, scroll-mask appearance, tilt/flip interaction and reduced-motion runtime checks remain pending. No alternate browser or network workaround was used to inspect localhost.

Unrelated pre-existing whitespace warnings remain in `src/app/home.css` and `src/components/site-footer.tsx`.

## Latest visual revision

Creator rows use a black canvas, taller bordered surfaces, larger game tags and rectangular social-link boxes in the left detail panels. SBlock has user-supplied milestones (YouTube 2021, INFIRALS 2023, creator program 2026, ongoing) and the five requested Worked with logos; this relationship copy comes from the user. Logo sources are recorded in assets/creators/brand-sources.json. IDs use cream/brown front ornamentation and cream/black reverse panels. QR remains on the reverse; socials move out of IDs. Separators follow SBlock and TOYO.

The demo growth figure/chart is removed entirely and replaced with verified channel views. Stats use a typographic grid with thin dividers and one light subscriber surface. Existing mask geometry now handles both white and black sections on Creators, including the navbar transition into Our Creators.

Cards have visible overflow, elevated dragging rows, viewport-positioned cards and a lightweight portal SVG strap during cross-row dragging. Original anchored physics resumes on release. Simulation starts front-facing, with a small initial swing. Cleanup restores drag state and clears the overlay. Browser validation remains blocked; cross-row dragging and scroll masks need a live visual check.

Hero card background now uses the latest requested #0d2581c9 with 1.04px blur (4 percent of the prior 26px loader blur), retaining the loader-style edge gradient and inset highlights.

Latest refinements: hero background alpha is 65 percent. ID names fit on a single line using measured type width and resize/font-load cleanup; QR is centered in both axes, and the flip button is removed while tap/Enter flipping remains available (including motion-disabled mode). Descriptions use bordered boxes and route-specific paragraph markers; shared homepage marker rules remain unchanged. Stats numbers and labels are larger/bolder; the most-watched title has its own box without a format prefix. Logos use equal cream containers, original colors where visible and dark monochrome game/host wordmarks. The SBlock divider is inset 15 percent per side; the individual TOYO line is removed and a matching divider follows the complete roster with vertical space.

Latest glass/sponsor revision: Creators hero cards use 18 percent blue tint, a subtle edge gradient, and a 3px backdrop blur with reduced brightness/saturation so underlying headline shapes remain visible and dull. The existing float, tilt, visibility pausing and reduced-motion cleanup are preserved; the reduced-transparency accessibility fallback remains solid. Worked With is a single five-column white-logo strip at desktop and mobile widths, with thin vertical dividers. Turnip uses its wordmark portion to avoid flattening the opaque app-icon backing; McDonald's uses the arches path from the supplied local SVG without its opaque red panel. The dragging strap sits at z-index 30 below the shared navbar at 40. Homepage files were not edited for these revisions.

Validation: lint, typecheck and production build pass. Browser visual validation remains unavailable under the existing localhost tool-policy restriction.

Latest requested redesign: Hero card anchor is transparent and has a dedicated glass span below its crisp avatar/name content. The solid-blue reduced-transparency override is removed following the user's explicit request to retain a visible backdrop. The pane uses a 4px blur, 80 percent backdrop brightness/saturation and a faint rim, with existing float/hover/visibility cleanup retained. Sponsor artwork now has per-brand width/height calibration within one row and thin dividers. McDonald's uses yellow arches; Sparked uses the official SVG emblem and wordmark arranged vertically, with original source and reproduction script retained. Platform-logo chapter has a full viewport minimum height and vertically centered content. Our Creators drops Caveat and uses homepage editorial/body font variables. Shared homepage and navbar source are unchanged by this request.

Runtime browser visual validation remains pending because of the prior localhost tool-policy denial; source inspection and static checks are available.

Latest compact-profile revision: Hero glass pane has a 50 percent blue tint with its existing mild backdrop blur. All profile containers and ID faces use sharp corners; channel avatars and mechanical lanyard details retain their original shape. SBlock keeps its description and channel pointers, while secondary creators show names, known real names, game tags, social links and smaller statistics placed directly below those details. Secondary badge height is reduced to 540px desktop / 430px mobile. The dated public-data / unavailable-split frontend note is removed, retaining verified figures and hourly visibility-gated refresh behavior. Turnip uses its coloured icon portion via an SVG viewport containing the verified local PNG; Sparked uses only the official coloured emblem paths, cropped to their measured bounds. Sponsor dividers and yellow McDonald's arches remain. Lint, typecheck and production build pass; browser visual verification remains blocked by the prior policy restriction.

Latest grid/ribbon revision: Every creator profile row uses the hero's 64px square grid in translucent #bba57d gold. Hero card backdrop blur is now 0.4px, retaining the requested 50 percent tint. Dragging IDs use a viewport canvas with exactly the same ribbon texture slices, font, shading, physics, buckle and ring renderer as resting IDs, replacing the plain SVG/textPath substitute. The portal stays below navbar at z-index 30; its backing buffer is released to 1x1 on release and cleanup. Existing visibility/reduced-motion handling and drag return remain. Lint, typecheck and production build pass. Browser runtime verification remains pending under the existing policy restriction.

Responsive roster revision: Two profile columns are reserved for widths of 1440px and above. Below this, secondary creators use one full-width profile row with details/statistics beside the physical ID; the featured SBlock row switches from three columns to two at 1199px. At 767px and below, all cards stack details, statistics and centered IDs in that order. At 400px and below, journey milestones use two columns and social links stack into full-width touch targets. Names/tags wrap safely, gutters and card padding are fluid, and social controls have a 44px minimum height. Sponsors retain the requested five-logo single row. Stats use inline-size containment and container units so figures follow panel width instead of viewport width, with smaller padding/type below 340px panel width. Sharp corners, muted gold grid, static vintage overlay, drag/flip behavior and navbar stacking are preserved. Shared homepage is untouched. Lint, typecheck and production build pass; live desktop/tablet/mobile and keyboard/motion runtime validation remain unavailable under the prior browser policy restriction.
