# Blog implementation

## Scope and composition

- `/blog`: full-height black editorial hero, rounded white catalogue, functional title/topic/author search, article-type and sorting dropdowns, topic chips, two-column cards on every desktop width, and homepage footer. Closing Register Now/About Us cards are removed from blog routes.
- Three statically generated `/blog/[slug]` articles. Title banners remain wide; covers, prose, interior illustrations, sources, writer panel, and share controls use a centered 880px reading width with responsive gutters. The wellbeing guide uses a mint header; the esports analysis uses white/gray/black editorial bands; the education opinion presents a school-club/lab proposal.
- All authors are Deepanshu Sahu / sblockgamer, with the supplied portrait and a first-person bio based on `info.md`. The bottom author panel includes a verified YouTube link and share/copy controls. No invented credentials, organisations, achievements, nationwide lab counts, or quantitative esports market claims.
- Author biography uses a formal first-person account of verified work since June 2021, technical/creative areas, B.Tech CSE, and current M.Tech studies.
- About’s Latest Updates now links to the three articles. Blog is discoverable through the shared footer and mobile Company navigation.

## Blog illustrations

- Gaming/wellbeing: `/assets/landing/blog/gaming-reset-cover.webp` and `/assets/landing/blog/creative-play-wide.webp`.
- Esports: `/assets/landing/blog/india-esports-cover.webp`.
- Education: `/assets/landing/blog/school-esports-cover.webp`.
- Four original illustrations generated with built-in Codex image generation after user authorization. PNG originals and exact prompts are in `assets/landing/blog/`, with 1774×887 WebP exports in `public/assets/landing/blog/` (153–261 KB each). The school scene is a concept illustration, not evidence of an existing INFIRALS lab.
- Catalogue, article heroes, related cards, and article social-preview metadata use the new covers. About cards remain without image banners. The user-supplied author portrait is preserved.

## Motion and accessibility

- Catalogue and all three articles reuse `CompanyMotion` for About’s approved pinned hero and growing rounded chapter. Article copy and metadata sit left, with an edge-to-edge cover right; mobile stacks copy above the cover. The white chapter contains article content, writer information, and related posts. Interior images and reading content retain their centered 880px width.
- Cards reuse cursor-origin radial fill and stacked arrow motion; keyboard focus gets the same fill. Blog routes use grey fill, while About retains yellow.
- Article reveals and paragraph markers use one-shot IntersectionObservers; all observers and GSAP tweens are disposed on unmount. No continuous animation loop introduced.
- Paragraph markers reuse homepage classes; headings are never highlighted.
- Shared surface masks continue driving navbar tone geometry. Home glass remains home-only.
- Article and catalogue motion follow About’s explicitly enabled motion. New CSS transitions disable with the reduced-motion media query.

## Sources and editorial limits

- Wellbeing: Egami et al., Nature Human Behaviour (2024); Oxford Internet Institute (2022); WHO gaming-disorder definition. Research findings are qualified by population/context, with no promise of treatment or universal benefit.
- Esports: KRAFTON India’s official event history and Riot’s competitive-operations documentation. Access and ecosystem arguments are identified as analysis rather than established national comparative statistics.
- Education: Ministry of Education NEP 2020. The club/lab roadmap is a proposal, not a school partnership or existing national mandate. No claim that all Indian schools lack labs.
- Citations appear next to research claims and link to reading sources within each article.

## Validation

Passed full ESLint, TypeScript, and production build checks. The build statically generates the catalogue and exactly three article routes.

Browser checks at 1280×900 and 390×844 verified search, topic filters, empty results, reset, keyboard article navigation, return links, related articles, citations, readable prose, and no horizontal overflow. Cursor-origin yellow fill was verified in the browser. About latest updates now point to the three articles. No browser warnings or errors were observed. The shared homepage hero/video remain present.

Reduced-motion CSS and preference cleanup were inspected; an OS-level reduced-motion simulation was not available in this browser session. The updated author panel, full-width image geometry, grey hover, full-height hero, mobile overflow, and copy-link feedback were verified after successful lint/typecheck/build.

After final image integration, lint, typecheck, and production build passed again. Browser checks confirmed all three new covers loaded in the catalogue, the creative-play interior illustration loaded at full article width, and all three article hero crops remained readable at 390×844 without horizontal overflow. Article social-preview metadata points to its generated cover. No browser warnings or errors were observed. Final catalogue screenshot: `assets/review/blog-generated-gallery.png`.

Latest layout revision: lint, typecheck, and build passed. At 1600×1000, the catalogue remains two columns and cover/prose/writer panel each measure 880px. At 390×844, image and author gutters align without overflow. Dropdown filtering, empty combined results, clearing filters, keyboard radio-chip selection, and mobile sorting/type selection were verified. Updated screenshots: `assets/review/blog-sidebar-two-column.png` and `assets/review/blog-writer-reading-width.png`.
Split hero revision: full lint, typecheck, and production build passed. Browser checks at 1280x900 and 390x844 confirmed all three hero compositions, loaded covers, mobile stacking, and no horizontal overflow. Small keyboard scroll steps confirmed the hero stays pinned while the white chapter rises and expands. Browser warning/error logs were empty. Screenshot: assets/review/blog-split-hero-rise.png.
Current visual revision: user-supplied illustrations replace all served blog teddy images (see assets/landing/blog/supplied-images.json). All article heroes use sampled peach #ffe0c4 with a soft seam blend and stronger metadata. Author portrait uses the ID-card image with its sampled grey background #dcdcdc and a hair-to-chest crop. The author biography now shares the exact introduction and three heading/paragraph chapters with About through src/content/founder-biographies.ts.
Latest adjustment: hero seam now blurs the image side with no peach overlay. Articles finish chapter expansion over exactly 35% of the viewport scroll range using direct scroll mapping; About and catalogue retain their defaults. At 1280x900, after 324px scroll the chapter measured full 1268px viewport content width with identity transform while the hero remained pinned. The interior illustration has four blurred, feathered edges. Writer copy contains only the introduction and final education/vision paragraph, without chapter headings; its fresh portrait URL includes folded hands. Desktop and 390x844 writer layouts were verified without overflow or console warnings/errors. Build and lint passed. Proof: assets/review/blog-full-width-35-percent.png and assets/review/blog-author-two-paragraphs.png.
Hero hierarchy revision: borderless rounded All posts button with dark treatment on white article headers; larger editorial heading; separate bold author, date/read-time, and topic/format rows. The hero portrait is a dedicated hair-to-upper-chest rectangular crop. Article pinning now ends only when the white chapter reaches the viewport top, retaining full-width expansion at 35%. At 1440x1000 the hero remained pinned while the chapter top was 36px, and released after the chapter top passed -44px. Interior illustration uses the homepage teddy bottom transparency mask (opaque through 72%, fading to transparent at 100%), with no edge blur layer. Desktop and 390x844 layouts were verified with no horizontal overflow or browser warnings/errors. Build and lint passed. Screenshot: assets/review/blog-hero-large-stacked-author.png.
