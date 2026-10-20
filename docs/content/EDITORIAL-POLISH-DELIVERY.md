# Guides and SOUL article polish

Owner-requested local review update, 19 October 2026. The seven existing records remain private drafts. Their body revisions, approval fingerprints, publishedAt null and absent release authorization are unchanged. This update applies presentation and owner-assignment overlays to the private review DTO.

## Reader-facing changes

- Shared article spacing now separates prerequisites, callouts, paragraphs, steps, code, lists, tables and references. The prerequisites card includes bottom padding. Paragraphs remain left-aligned for readable word spacing.
- Every code block has a top-right Copy button. It copies the exact text, confirms a completed clipboard write and offers manual selection if clipboard access fails. Nothing executes the code.
- Dates use en-IN and Asia/Kolkata. Timestamp example: 19 Oct 2026 · 5:56 pm IST. Machine-readable time attributes retain ISO values.
- Sources are bullet links. Per-source Accessed labels are hidden in the article UI; original access dates and evidence records remain intact. Meaningful Last verified dates remain visible in the India format.
- The SOUL story uses the guide heading family, Nunito Sans. Its rust header is shorter, the decorative trees and duplicate News/event/facts strip are removed, and the illustration caption is hidden at the owner's request. Artwork provenance remains in the cover delivery records.
- Standings use a bordered, alternating-row table with all 16 team marks, visible totals and six qualifier indicators. Narrow screens scroll the table within its own container. Names in story prose and headings receive inline team badges; table codes display the corresponding verified full names. Scores and qualification claims are unchanged.
- Related reading reuses the guide cards with their approved covers.
- This week and Last week sidebar cards are explicitly labelled layout previews. No additional real roundup, archive edition, date, result or article link has been invented.

## Owner-supplied contributor assignments

| Person | Assigned coverage | Current private records |
| --- | --- | --- |
| Deepanshu Sahu (SBlock) | Minecraft server guides, creator guides, AI/tech updates | G-MC-01, G-MC-02, G-CR-01, G-CR-02 |
| Priyanshu Sahu (Beastwyy) | Esports news: Valorant, Counter-Strike, BGMI, some PUBG Mobile | N-ES-BMSD-2026 |
| Rupesh Anuskward (Rupesh Plays) | Updates for existing games, including Valorant | No current article assigned |
| Piyush Raj (Darkyy) | New games and horror games | No current article assigned |

G-ES-01 and G-ES-02 stay TBD because the owner has not assigned those educational guides. Private bylines say Assigned contributor. An assignment does not establish a completed human review, individual publication consent or approval of AI-assistance wording. Those release requirements remain pending; no invented review credit was added.

## Team assets and source evidence

Exact asset URLs, access timestamps, checksums and crop coordinates are recorded in [team-logo-sources.json](evidence/editorial-polish/team-logo-sources.json).

- [KRAFTON official rankings](https://kraftonindiaesports.com/rankings/allTeams): twelve team-logo image URLs observed directly in the rendered directory. Pagination was read through the full directory. Its Gladiators name contains a directory spelling error; the correctly named tournament result and official standings establish the displayed identity.
- [KRAFTON BMSD 2026 tournament page](https://kraftonindiaesports.com/pasttournaments/6a9f92a2cc2a9084bc21ef31): official SOUL winner logo and the full finalist names/score mapping.
- [KRAFTON original final standings](https://www.instagram.com/kraftonindiaesports/p/DeosFIRE6Of/): exact BLEG, OR and V1BA logo tiles cropped from the organizer's image. Each source tile is only 31 × 31 pixels, suitable for the small inline badge; a higher-resolution replacement remains optional.
- LetsGrowEsports was inspected as the owner suggested; the implemented marks come from KRAFTON's own pages/graphic. No guessed or generated team marks were used.

Team assets stay in assets/content/team-logos and are served only through the existing development plus loopback allowlist. No public image export or inferred brand/publication rights were added.

## Validation and limits

- 75 content, eligibility, registry, rendering, discovery, clipboard, India-date, assignment and asset-boundary tests passed.
- TypeScript and isolated webpack production build passed. ESLint has no errors; the existing unrelated unused source variable warning remains in scripts/import-profile-game-catalog.mjs:35.
- 84 development and 112 isolated production HTTP checks passed, including all 16 team assets. Draft HTML/RSC, navigation, search eligibility, metadata/sitemap and production preview routes remain gated; Blog is preserved. Evidence: [development-http.json](evidence/editorial-polish/development-http.json), [production-http.json](evidence/editorial-polish/production-http.json).
- Browser evidence at 1280 × 720 and 390 × 844: prerequisites-to-paragraph gap 28px, code-to-paragraph gap 24px, actual Copy writes the exact command, keyboard arrows scroll the table, bullet sources show no raw ISO/accessed labels, 16 standings rows have 16 logos, and related items use cards. The desktop rust header measures about 383px, compared with its former 590px minimum. Viewport overrides were reset.
- The browser's initially empty test clipboard was restored after verifying it still contained only the disposable copied command. Clipboard-denial recovery is tested in isolated handlers.
- [Browser observations and screenshots](evidence/editorial-polish/content-editorial-browser.json) record the measured scope. Minecraft/OBS procedural checks and full owner manual reading remain deferred; these UI checks do not replace them.
- Dirty-worktree preservation is checked against a baseline of 2,363 existing files. No reset, cleanup, staging, commit, push, deployment or provider change was performed. Existing normal development output and port 3001 were preserved; preview uses the selected worktree on loopback port 3003 and isolated .next-profile-p5. Build checks use .next-profile-p4; the production checker starts/stops only its own loopback port 3002 process.

## Review links

- [All private drafts](http://localhost:3003/dev/content-c1/review)
- [Java SMP guide](http://localhost:3003/dev/content-c1/review/G-MC-01)
- [SOUL story](http://localhost:3003/dev/content-c1/review/N-ES-BMSD-2026)

Owner visual review is next. Editorial review does not grant publication or deployment permission. Humanizer was applied to the new controls/preview labels; no article research, testing or contributor-review experience was invented.
