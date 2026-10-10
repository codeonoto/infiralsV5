# Realms editorial assets

Generated with the built-in image model on 2026-10-08. The user approved the Osaka sample and requested the same treatment for the remaining images. These are illustrations derived from supplied Minecraft screenshots, not untouched historical photographs.

Original Minecraft source directory: `S:/CoreProjects/infiralsV3/public/realms/spirals-mc/images/`. Originals in V3 remain unchanged. Optimized unillustrated exports are in `public/assets/realms/archive/`; the page provides them in an accessible screenshot gallery.

Run `node scripts/export-realms-assets.mjs` to export workspace masters to WebP. The archive-export portion requires the V3 source directory. The illustrative-export portion uses the local masters below.

## Osaka

- Master: `osaka-editorial.png`
- Input: `world/osaka.png`
- Export: `/assets/realms/osaka-editorial.webp`
- Placement: featured strip, Spirals lead spread, Osaka kingdom vignette and Realms social-share metadata.
- Alt/caption: an ink illustration based on Osaka's windmill and terraced Minecraft landscape.
- Exact prompt:

> Edit this supplied Minecraft Osaka screenshot for INFIRALS Realms, a vintage newspaper editorial website. Preserve the exact recognizable voxel buildings: windmill on the left, terraced crops, white and red structure with teal roof on right, landscape composition and block geometry. Change only rendering and color treatment to a carefully hand-painted late-19th-century editorial illustration, printed in dark near-black ink on warm parchment with rich umber shadows and very restrained rust orange, subtle stippling, lithographic hatching, painterly dramatic cloudy sky. Maintain detailed recognizable Minecraft block edges, not realistic non-voxel architecture. Artwork should fill the complete wide 16:9 rectangular frame, sharp corners, no paper borders, no captions, no added words, no logo, no watermark, no additional objects. Mood: historical broadsheet, tactile and crafted, visually striking like a richly painted magazine illustration.

## Stone dragon

- Master: `dragon-editorial.png`
- Edit target: `builds/stone-dragon.png`
- Style reference: approved `osaka-editorial.png`
- Export: `/assets/realms/dragon-editorial.webp`
- Placement: lead-spread sidebar.
- Alt/caption: illustrated voxel stone dragon sculpture from the Spirals archive.
- Exact prompt:

> Image 1 is the EDIT TARGET: a supplied Minecraft stone dragon sculpture screenshot. Image 2 is STYLE REFERENCE only, an approved INFIRALS newspaper illustration. Convert image 1 to the same rich lithographic hand-painted print treatment as image 2. Preserve the recognizable voxel stone dragon sculpture, raised head, curved neck, wings, posture, glowing eye and snowy mountain pedestal and existing composition. Retain precise Minecraft block geometry. Near-black ink, parchment sky, umber and restrained ember accents, elegant dense hatch lines, dramatic illustrated cloud sky, tactile late-19th-century editorial artwork. Square image filling entire frame, no borders, no lettering, no logos, no watermark, no invented buildings or people. Keep it a voxel sculpture not an organic living dragon.

## BlockTown

- Master: `blocktown-editorial.png`
- Edit target: `world/blocktown.png`
- Style reference: approved `osaka-editorial.png`
- Export: `/assets/realms/blocktown-editorial.webp`
- Placement: kingdom spread.
- Alt/caption: ink illustration based on the BlockTown entrance screenshot.
- Exact prompt:

> Image 1 is EDIT TARGET, an original Minecraft BlockTown screenshot. Image 2 is STYLE REFERENCE only, the approved INFIRALS Realms printed editorial treatment. Preserve image 1 buildings, Minecraft voxel edges, foreground lantern posts, bridge, entrance, block-heart emblems and composition. Preserve the exact readable sign wording WELCOME TO BLOCKTOWN, no other added letters. Change only color, lighting and rendering style to the same rich 19th-century lithographic illustration as image 2: warm muted parchment, near-black ink hatching and stipple, umber architecture, restrained rust-orange accents, dramatic cloudy illustrated sky. Maintain Minecraft architecture not real-world architecture. Entire wide 16:9 frame, no borders, no captions or logos, no new objects. This is a treatment of the supplied screenshot, not a redesign of the town.

## Paper stock

- Master: `paper-texture.png`
- Export: `/assets/realms/paper-texture.webp`
- Placement: subtle fixed, pointer-transparent page texture layer.
- Decorative; no alt text needed.
- Exact prompt:

> Create a seamless tileable vintage newspaper stock texture for a light editorial website. Square image, uniform extremely subtle warm grey parchment base color #e2dedb. Fine irregular paper fibers and tiny speckled ink grain, low contrast only, like the reverse side of gently aged high-quality broadsheet paper. Surface flat evenly lit, no gradient, no vignette, no folds, no shadows, no text, no drawings, no border, no objects. Edges must tile seamlessly. Grain should remain subtle enough for dark body text to read cleanly.

## Archive exports

`blocktown.webp`, `osaka.webp`, `stone-dragon.webp`, `sword-arena.webp` and `white-castle.webp` in `public/assets/realms/archive/` are optimized format/size exports of real supplied screenshots. The thumbnail presentation uses a muted CSS treatment; the enlarged viewer displays natural-color originals. No Spirals screenshot is attributed to an earlier SMP.

The first-screen Osaka crop also exports as osaka-feature.avif (900 × 367) for a small eager-loaded feature image. Paper texture exports at 512px; full illustration exports remain available for the main spreads.

## Expanded editorial collection — October 2026

28 new masters and WebP exports are recorded in expanded/manifest.json: 22 screenshot-based archive illustrations, two Half Heart battle concepts, a generic community ensemble, the supplied Sblock skin portrait and two generic draft-message portraits. Source screenshots govern identifiable geometry; generated interpretations are labelled in the page. Generic skins and battle scenes are concept art, not historical player photographs or event evidence.

Run node scripts/export-realms-expansion.mjs to rebuild the served assets from the retained masters. The old natural-color archive exports are retained as source/reference exports; the current displayed galleries use the regenerated illustrations. The four community messages are explicitly editorial drafts and have no real-person quote attribution.

## Blueprint update

The third-place result illustration clyxl-result uses an actual frame captured at 12 seconds from the V3 clyxl.mp4 build footage. Its original source frame, edited master, export and prompt are retained in expanded/. The collection now has 29 generated masters. Live head previews follow V3 player/skin mappings and have a fallback; they are not claimed as historical skins.
