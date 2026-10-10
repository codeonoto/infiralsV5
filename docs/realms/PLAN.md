# Realms redesign: reference breakdown and proposed plan

Status: implemented locally. Planning was completed before image generation. The user approved the Osaka sample treatment, applying it to remaining images, substitute fonts, and the V3 Winzestiers origin story.

## Design read

Reading this as: a Minecraft community history page for INFIRALS players and visitors, with a vintage newspaper language inspired by Miranda and a present-to-past narrative.

Mode: redesign overhaul of `/realms`, preserving INFIRALS identity, public navigation, and truthful content. Proposed skill dials: DESIGN_VARIANCE 8, MOTION_INTENSITY 4, VISUAL_DENSITY 6. Asymmetry comes from newspaper composition; motion supports browsing and reveals; density comes from the history archive. Use existing Next.js, TypeScript, Tailwind and GSAP foundations. No website builder or new backend.

## Sources and precedence

- Latest user message defines Realms scope, theme, planning sequence, and skill choice.
- `DESIGN.md` in this folder is a byte-identical copy of the supplied `realmsDESIGN.md`. Root DESIGN.md continues to govern the homepage.
- `S:/CoreProjects/info.md`, sections 11 and 12, gives current Minecraft status and approved core history. Its older dark-theme suggestions are superseded by the user's Miranda direction.
- `S:/CoreProjects/infiralsV3/components/realms/realmsData.ts` supplies possible additional stories, dates, members, and media references. Current status and unsupported claims must not be copied from it.
- https://www.niccolomiranda.com/ was inspected live on 2026-10-08 for composition and typography. Its content and media are reference material, not INFIRALS assets.

## Existing V5 audit

`/realms` is currently served by `src/app/[section]/page.tsx`: a shared inner-page hero, one conceptual image, legacy descriptions, and a Discord link. Root layout loads homepage/shared typography and renders SiteHeader and SiteFooter. The footer already selects a different component for non-home routes.

Preserve `/realms`, homepage/shared navigation destinations, supplied identity and verified legacy descriptions. Replace the generic inner-page composition with a dedicated newspaper page. Add route-scoped styling and fonts; avoid overwriting global heading/body defaults. Before implementing a dedicated route, read installed Next.js routing/static-generation documentation and ensure the dynamic section route does not also generate `/realms`.

The existing yellow logo treatment belongs to homepage work. Do not recolor the brand or change shared chrome without resolving the Realms header question below. Preserve metadata inheritance and add an accurate Realms description/share image when implementation starts.

## Reference breakdown

| Reference device | Observation | Realms adaptation |
| --- | --- | --- |
| Masthead | Thin editorial bar, centered publication identity, menu at right | INFIRALS identity with access to existing site destinations; final chrome choice pending |
| Featured strip | Image/type/image rhythm, sidewise exploration, vertical rules | Present-day community and future Minecraft direction before historical chapters |
| Giant title | Ink rectangle with extremely large parchment lettering | REALMS masthead as the first major typographic moment |
| Story spreads | Unequal columns, narrow prose beside large cropped art | Spirals feature story and documented kingdom/build imagery |
| Typography | Canopee display, Editorial New prose, occasional display/gothic accents | Same families where webfont assets are supplied; substitutions require an explicit choice |
| Images | Sharp corners, art-directed crops, images form part of the grid | Minecraft geometry retained with paper/ink/painterly editorial treatment |
| Separators | Thin rules organize columns and chapter breaks | Sparse dividers grouping real stories, not a line around every item |
| Lower-page collage | Very large words interwoven with portrait/detail imagery | Historical SMP spreads with varied image proportions |
| Closing area | Featured-work reprise, moving invitation, restrained text footer | Community invitation after the archive; one optional motion strip maximum |

At the inspected 1440px desktop viewport, the main banner used Canopee at 532.8px, 345.6px line-height, and -26.64px tracking. Sample story headings used 118-122px; sample large prose used Editorial New at 32.4px with 38.88px line-height. These are viewport-specific observations, not fixed sizes for every device. Match proportions using fluid type and text fitting; REALMS has a different letter count.

Use parchment #e2dedb, secondary paper #cdc6be, ink #1d1d1b and ember #c03f13. Keep one accent; express Minecraft through imagery, builds, player skins and content. Desktop gutters approximately 2-4vw; no fixed content-width cap. Start with the supplied 43px section rhythm and adjust by chapter. Display line-height can be compressed, but glyphs must remain visible and body text readable.

The supplied guide contains some interpretive inconsistencies: its NEW-on-every-card advice must become truthful status labels, its illustrative sans-serif fallback must become an appropriate serif fallback, and its fixed 1440px cap must yield to the user's fluid-width direction. Sharp image corners and largely flat surfaces take precedence over generic rounded-card tokens. These decisions preserve the reference character.

## Proposed page flow: present to past

1. **Present-day masthead and featured strip.** Community remains active on Discord. Future Minecraft experiences have no confirmed name or launch date. Show future direction honestly; never imply an active game server.
2. **REALMS banner.** A giant paper-on-ink headline with a short explanation of the permanent Minecraft hub.
3. **Spirals MC, July 2025 to May 2026.** Lead archive spread, clearly Closed / Legacy. Describe semi-public whitelisted access, Java + Bedrock and historical version 1.21.x. Historical IP belongs in archival context only, not a join/copy-to-connect action.
4. **Inside the Spirals world.** BlockTown and Osaka, economy/player shops, mace/sword/BR arenas, KOTH and build competitions. This is a continuation of the Spirals chapter, not a newer chronological stop. Feature real screenshots in two editorial spreads rather than a uniform feature grid.
5. **Earlier SMP archive.** Provisional V3 order: Half Heart S4 (2024), INFIRALS SMP (2023), Half Heart S3 (2023), Half Heart S2 (2022), Half Heart S1 (2022). Latest info.md confirms four Half Heart seasons and INFIRALS SMP Season 1 but not these dates/interleaving. Confirm the order before finalizing copy; otherwise use undated history with no implied exact chronology.
6. **Earliest origin, optional.** V3 lists Winzestiers SMP in 2021 and an origin story involving ERAwatBGM. This is missing from the latest brief; include only after confirmation.
7. **Community memories/credits, optional.** V3 contains contributor names, but some player-skin aliases repeat or differ. Confirm the intended names and media before publishing credits. Do not fabricate testimonials, rankings, awards or player counts.
8. **Closing invitation and footer.** The archive ends with an invitation to the existing INFIRALS Discord. This is a functional exit, not a newer historical chapter. Use the same CTA label consistently.

## Image plan before generation

| Placement | Input | Proposed treatment | Shape |
| --- | --- | --- | --- |
| Present/identity feature | User-selected Minecraft scene or skin | Voxel subject, painterly ink detail, restrained parchment palette | Wide 5:2 |
| Spirals lead artwork | User-selected world screenshot | Preserve identifiable builds and camera layout; editorial print texture | Landscape 3:2 |
| Kingdom pair | BlockTown and Osaka screenshots | Consistent graded print treatment with readable voxel structure | Landscape 16:9 |
| Arena/build story | Selected arena or build image | Dramatic crop with matching ink/paper treatment | Landscape or portrait according to spread |
| Half Heart seasons | Genuine season screenshots if available | Separate era artwork; no false claim that Spirals shots depict Half Heart | Wide and portrait mix |
| Earliest origin | Confirmed period screenshot or supplied player skin | Archival illustration; label reconstructed imagery if generated | Portrait 4:5 |
| Optional seal | INFIRALS-supplied identity cue | Original block-inspired editorial seal in ember | Square |

First choose images and approve one representative conversion, then extend the treatment. Existing V3 media includes BlockTown, Osaka, castles, dragons, arena shots and videos. Its `collect*.png` files are reused across historical entries, so file assignment alone is not proof of the pictured era. Confirm subjects before captions.

Generated art must remain distinguishable from untouched historical screenshots. Any reconstructed scene should be labeled as an illustration rather than historical evidence. Do not copy Miranda portraits, project thumbnails, signature or stamp identity. Put generated originals and prompt/placement records in `assets/realms/`; optimized web exports belong in `public/assets/realms/`.

## Interaction and mobile plan

Use subtle entry/reveal motion, gentle image hover, and an optional drag/swipe featured strip with visible keyboard controls. No compulsory scroll hijack. All story content remains readable without animation. Pause/disable motion for reduced-motion users; videos are user-controlled.

On mobile, masthead becomes compact, newspaper columns stack in narrative order, REALMS type scales to fit, image crops preserve the subject, and controls remain touch-accessible. The reference currently displays a rotate-device gate on a narrow viewport; Realms should instead provide a working portrait layout.

## Pending inputs

- Exact font assets: Canopee and Editorial New are the primary requirements; Domaine Display and Germgoth are secondary. Supply suitable webfont files/access, or choose substitute families with the understanding that they will not match exactly.
- Confirm the complete reverse chronology, especially INFIRALS SMP vs Half Heart S3/S4, and whether Winzestiers belongs in public Realms history.
- Select supplied Minecraft images or authorize selection from V3. Clarify whether original historical screenshots should appear alongside stylized conversions.
- Choose a Realms-only newspaper masthead/footer or the existing shared chrome. Recommendation: route-specific editorial treatment with the same INFIRALS destinations; homepage remains as-is.
- Optional: provide particular events, contributor credits or present/future project facts to include. Missing facts stay TBD or are omitted from public copy.

## Work sequence after inputs

Agree the section mapping and image placements; confirm type assets; produce one sample image conversion; approve its treatment; produce remaining assets; implement the route; verify desktop/mobile, navigation, keyboard/touch and reduced motion; run lint, typecheck and production build. No deployment requested.


## Implemented decisions

The dedicated Realms masthead/footer preserve INFIRALS destinations. Bodoni Moda, Cormorant Garamond and Pirata One are the approved temporary substitutes; exact reference font files can replace them later. Osaka, BlockTown and the stone dragon use the approved print illustration treatment. Natural-color originals remain available in the accessible archive gallery/lightbox. Prompt records and original generated images are in assets/realms/README.md.

The page flows from the present community to Spirals, then undated Half Heart seasons 4 through 1, INFIRALS SMP, and the confirmed 2021 Winzestiers origin. Unconfirmed Half Heart dates and interleaving are omitted. No reused Spirals screenshot is presented as proof of a Half Heart season. Historical servers are clearly closed; future experiences have no invented launch date.

The gallery supports touch scrolling, buttons and keyboard arrows; menu/lightbox support focus trapping and Escape. Reveal effects respect reduced motion and release observers/GSAP resources on unmount. Desktop content uses fluid widths, and mobile stacks into a readable portrait layout.
