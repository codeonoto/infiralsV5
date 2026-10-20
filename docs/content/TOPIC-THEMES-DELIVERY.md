# Topic colors and collection controls — 20 October 2026

The owner requested matching topic colors throughout Guides/News, count badges inside filter buttons, themed sorting, clean pointer focus, bordered author credit and a simpler Guides hero. Implemented on the existing canonical localhost:3001 surfaces.

## Changes

- Shared topic palette: Guides/Minecraft green (#255b56, card #d9e8d7), Creator blue (#315f85, card #d4e4ef), Esports/News red (#9d4935, card #f1d1c6). Cards keep their own topic colors wherever they appear, including related reading and sidebars. Featured topic cards and decorative Guides hero cards use the same palette.
- Filter buttons use their corresponding card backgrounds and a circular numeric badge. Initial guide counts are All topics 6, Minecraft 2, Creator 2, Esports 2; News has All topics 1 and Esports 1. Counts reflect the current search across topics so switching filters stays predictable. The separate visible result line is removed; its live screen-reader announcement remains.
- The native visible sort dropdown is replaced by the existing Radix Select library, with a styled topic-colored menu, selected checkmark, keyboard navigation and focus return. No package installation was needed.
- Pointer focus adds no extra search outline or sort-trigger outline. Keyboard focus remains visible and topic-colored. Search clear/reset, empty results and sorting still work.
- Article headings, prerequisites/code surfaces, contents rail/progress/active links, scrollbars and primary reading links follow the topic palette. By and contributor name share a padded rectangle with a 12px corner radius and matching border.
- Removed the Guides hero sentence “Browse guides for Minecraft, gaming videos and esports.” and its “Read a guide” button. The Browse guides action remains.

Humanizer was applied to website-facing strings; existing control labels were retained and no article facts were rewritten. The React component check covered client/server boundaries, accessible names, keyboard behavior, live result feedback, stable keys and portal theme inheritance.

## Verification

- 82 relevant content/navigation code tests passed, including search/topic/sort/reset handlers and query-specific badge counts.
- ESLint: zero errors; one pre-existing unused-variable warning in scripts/import-profile-game-catalog.mjs. Typecheck and isolated webpack production build passed (.next-profile-p4; dev output preserved).
- 26 canonical local HTML/RSC checks passed for collection/topic pages and all seven articles.
- 120 isolated production checks passed: private content/media remain unavailable, Blog paths remain intact, and public client bundles contain no private editorial payload.
- Browser checks at 1280px desktop and 390px mobile: matching badge/card backgrounds, search “thumbnail” giving 1/0/1/0 counts, Creator filter yielding two creator guides, reset, keyboard Title A to Z sorting, red News menu and pointer/keyboard focus distinction. The mobile menu stayed within x=40–335px and the viewport had no horizontal overflow. Fresh browser console had no errors.
- All three article topic accents and byline border/radius were measured; all had no horizontal overflow. Guide hero removals were confirmed.

Screenshots and observed values: [evidence/topic-themes](evidence/topic-themes/). Start reviewing at [Guides](http://localhost:3001/guides) or [News](http://localhost:3001/news).

## Boundaries

Original article records, source ledgers, revision fingerprints, publishedAt:null and release:null remain unchanged. This is a presentation update to the owner-authorized local site. Manual article-workflow tests remain owner-deferred; no manual pass, contributor consent or public publication is inferred. No staging, commit, push, deployment, public listener, provider change or new phase was started. Stop at owner visual review.

### Follow-up: lighter filter and sort styling

Removed the selected topic button's inset stroke so it has a single 1px border. Sort trigger and dropdown text now use regular Arial/Helvetica at weight 400; the Sort by label uses weight 500. Browser measurements confirmed 1px/no-shadow filter styling and 400-weight trigger/menu text on localhost:3001/news. Screenshot: evidence/topic-themes/filter-refinement.png. CSS-only refinement; the prior build/code-test evidence remains historical, and lint was rerun.
