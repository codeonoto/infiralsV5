# Local canonical content view — 20 October 2026

Owner requested production-style reading at localhost:3001, without Git publication or deployment. This is the current local view and supersedes the earlier 3003 review-link handoff and the earlier teaser, standings-text and TBD esports-guide presentation.

## Delivered

- All six guides and the SOUL story are available at their canonical Guides/News paths below. Direct loads, HTML/RSC responses, card links, breadcrumbs, topic collections and local Discover navigation use those paths.
- Article metadata shows only the contributor byline. Status, Unpublished draft and Evidence/documentation-only metadata labels are removed; cards no longer show an unpublished label.
- The top yellow evidence notice is removed from guides. Prerequisites and factual workflow limitations remain in the article and sources; no manual test is represented as completed.
- SBlock / Deepanshu Sahu is assigned to all six guides, including both esports guides. Beastwyy / Priyanshu Sahu remains assigned to the SOUL story. Names are owner assignments, not invented human-review or individual publication-consent records.
- SOUL retains the original standings image and BMIC dates/graphic. The standings text accordion, official teaser and its added source entry are removed from the reader presentation.
- Six main news sections are numbered in both headings and contents. The original roundup heading selector is overridden with guide typography and measured 48px/18px desktop section margins (38px top on small screens). Related cards use a rust/red tint with white Read text and circular arrows.
- Placeholder This week/Last week cards are omitted from the canonical site because no real additional editions exist. There is no visible preview/draft toolbar or development indicator.

## Local URLs

- [Guides](http://localhost:3001/guides)
- [News](http://localhost:3001/news)
- [Java SMP server](http://localhost:3001/guides/minecraft/java-smp-server-setup)
- [Paper plugins](http://localhost:3001/guides/minecraft/paper-plugin-installation-troubleshooting)
- [OBS recording and stream preparation](http://localhost:3001/guides/creator/obs-first-gaming-recording-stream)
- [YouTube video and thumbnail](http://localhost:3001/guides/creator/first-gaming-youtube-video-thumbnail)
- [Tournament entry](http://localhost:3001/guides/esports/amateur-tournament-entry-checklist)
- [Team practice](http://localhost:3001/guides/esports/beginner-team-practice-routine)
- [SOUL BMSD story](http://localhost:3001/news/esports/soul-win-bmsd-2026)

## Publication and preservation

The known-route rewrite and independent destination guard require development mode and an exact localhost/127.0.0.1/[::1] host on port 3001. Other hosts, other ports and production fail closed. Non-visible noindex/no-store protection remains. Local navigation is enabled only under the same guard. The existing loopback dev server in the selected a3c0 checkout was reused; no new public listener or provider setting was introduced.

The public registry still has zero eligible paths and navigation remains disabled in production. Sitemap/search/public metadata do not list these records. All seven records retain draft state, publishedAt:null and release:null. Original article records and exact revision fingerprints were not changed. A local presentation projection replaces drafting phrases with reader wording while retaining factual limitations; it does not invent tests or dates. Generated/source assets remain in guarded development storage.

The original 2422-file baseline and preservation report are in [evidence/local-canonical](evidence/local-canonical/). No reset, clean, deletion, staging, commit, push or deployment was performed. Earlier release-packet hash inventories are historical and must be regenerated for any separately authorized real release.

## Verification

- 81/81 relevant content/navigation tests passed, including proxy rewrite host/mode/path restrictions, independent destination denial, all seven clean renderings, canonical card links, contributor assignments and original publication gates.
- 46 live local HTTP checks passed: canonical HTML/RSC, invalid paths, raw HTTP host spoofing (forwarded host ignored), private artwork and sitemap exclusion.
- 120 isolated production HTTP/client-bundle checks passed, including canonical routes and direct internal local destinations denied, private media denied, Blog URLs preserved and no private editorial payload in client JavaScript.
- ESLint: zero errors; one pre-existing unused-variable warning in scripts/import-profile-game-catalog.mjs. Typecheck and isolated webpack production build passed in .next-profile-p4, preserving running dev output.
- Browser: 1280px desktop and 390px mobile shared guide/news views, bylines, removed chrome, numbering/spacing, red related cards, working canonical related-card navigation and keyboard-opened Discover Guides/News links. Fresh news load had no console errors. A rewrite-induced navbar hydration mismatch found during verification was fixed by normalizing the internal server path to the canonical client path.
- [Desktop related cards](evidence/local-canonical/local-news-related-desktop.png), [desktop guide](evidence/local-canonical/local-guide-reading-desktop.png), [mobile news](evidence/local-canonical/local-news-mobile.png), [mobile guide](evidence/local-canonical/local-guide-mobile.png), [browser observations](evidence/local-canonical/local-browser.json).

Manual article-workflow checks remain owner-deferred. Full owner editorial reading, individual publication consent, final AI-assistance wording and any real public release remain pending. No new source verification or roster-rights clearance is claimed in this presentation revision. Stop at local owner review.
