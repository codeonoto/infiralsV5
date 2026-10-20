# C5 local acceptance — complete

19 October 2026. **C5 COMPLETE for local seed-content acceptance.** Browser permission was restored and the remaining supported checks passed. C6 has not started. Owner manual article/workflow testing stays deferred and credits TBD, as explicitly requested; neither is reintroduced as a seed-preparation blocker.

## Changes

- Added `/dev/content-c1/review` and `/dev/content-c1/review/{record ID}` inside the existing development + loopback-only preview guard, with an independent guard in the review component. All seven real draft texts can be read locally using the existing article renderer. No public routes or publication gates opened.
- Review projection excludes internal contributor identities/consent references, source verification notes, approvals, release decisions and private notes. Empty publication values are labelled “Unpublished draft”; empty bylines display TBD. No fictional publication/reviewer date. The real registry records and their fingerprints are unchanged.
- Actual 8-column standings squeezed into a 260px container on the 320px browser check. Added a per-column minimum table width inside its existing keyboard-accessible horizontal scroll region. The 8-column table now requests 800px; three-column tables request 580px. Final browser recheck passed: the standings region is 260px wide with 800px scroll width at a 320px viewport; ArrowRight moves scrollLeft to 40 and keeps focus on the region. At 390px the table remains 800px inside the page without document overflow.
- Added C5 tests and extended existing preview environment/host test cases to review paths. No design rewrite, account/backend/DB/provider change, media generation or release.

## Evidence matrix

| Check | Status | Actual evidence / limit |
| --- | --- | --- |
| Exact seven article revisions | PASS | C5/C4 tests compare all guide approval fingerprints and current news manifest. No editorial text changed in C5. |
| Content/route/metadata/navigation/filter/SSR regressions | PASS | 67/67 tests. Includes publication gates, projection allowlists, aliases/withdrawal/corrections, real TOC/related/source integrity and draft review guard ordering. Synthetic eligible states stay test fixtures. |
| Typecheck | PASS | npm run typecheck; final isolated build also runs TypeScript. |
| Lint | PASS with existing warning | npm run lint: zero errors, existing scripts/import-profile-game-catalog.mjs:35 unused source warning. |
| Isolated production build | PASS | webpack, 44 static pages, .next-profile-p4. Existing .next and original loopback dev process preserved. |
| Development HTTP/RSC + review labels | PASS | [61 checks](evidence/c5/development-http.json). All seven private public URLs denied; local review pages 200 + noindex with unpublished labels, no Invalid Date/identityRef. Old previews and Blog retained. |
| Local production HTML/RSC/client exclusion | PASS | [66 checks](evidence/c5/production-http.json). Public drafts and review subpaths empty 404/noindex; nav hidden; Blog/canonicals/sitemap retained; 132 client JS scanned for unique private payload sentinels. Temporary checker-owned port 3002 stopped. |
| Actual seven drafts at 1440/390/320 | PASS before table fix, with found issue | Earlier in this C5 session: 21 page/viewport combinations. Every page had one H1, one root footer, no document overflow, no invalid date, no empty time attribute and no broken in-page contents anchors. News table had 16 rows/8 columns; practice table 6 rows/3 columns. Screenshot revealed numeric wrapping despite no document overflow. Browser measurement output is retained in chat; no saved screenshot artifact claimed. |
| Final table visual/keyboard scroll | PASS | Final browser screenshot shows readable team/numeric columns in the scroll region, with visible focus outline. 320px: document 310px, region 260px/scroll 800px; keyboard scrollLeft 40. 390px: document 380px/table 800px. |
| Final rendered interactions/media/motion | PASS supported smoke scope | Search gives 0 results and clear restores 4; Creator filter gives 1 and keyboard Reset restores 4; title sorting selected. News/guide contents links reach the correct hash; related news link reaches G-ES-01. Code blocks have labelled tabindex=0 and keyboard scrolling works. Mobile dialog and desktop Discover preserve Blog/About and contain no Guides/News entries. Desktop hero-desktop and mobile hero-mobile fixture images load with object-fit:cover. Current OS reduce=true, existing owner data-motion=on override preserved; article main has no running CSS animations. Full OS/preference emulation and full WCAG audit are not claimed. |
| Article structured data | PASS source/module scope | Official Google Article and Breadcrumb docs read during C5. Existing renderer emits Article/NewsArticle JSON-LD only for eligible public records, with real projected author/date fields; absent hero produces no fabricated image. Draft review emits none. No Rich Results submission, indexing or production search eligibility claimed. |
| News freshness retry | PASS scoped original-source refresh | Browser re-opened original KRAFTON standings: caption still SOUL 155, GDR runner-up, 8BIT third; graphic matches 16 rows and six BMIC markers, retaining possible-negative-points warning. SOUL original statement still confirms PMGC Gauntlet. No later-notice exhaustive monitoring claimed; recheck official updates before release. Article revision/factsAsOf unchanged. |
| Existing Home/Realms/Creators/Esports/account flows | Limited preservation | No route/account/provider logic changed. Dirty-file preservation audited separately; focused tests and build pass. No new authenticated-account interaction or live-provider smoke claim. |
| Manual guide procedure/read-through | OWNER-DEFERRED | Per owner seed scope; no false gameplay, mic, export or tournament testing claim. |

## Final browser closure — 19 October 2026

Owner explicitly re-enabled browser permission. Checks used the existing loopback development process and the in-app browser. [Final observation ledger](evidence/c5/browser-closure.json) records the measured scope; screenshots were inspected in this conversation, with no saved screenshot file claimed. Temporary viewport overrides were reset.

Official refresh URLs: https://www.instagram.com/kraftonindiaesports/p/DeosFIRE6Of/ and https://www.instagram.com/soulesportsofficial/p/DeoscvnuFQd/ . Read without sign-in, social interaction or uploads. This verifies the original result/qualification posts, not the absence of every later organizer notice. The before-release refresh requirement remains.

The existing OS reduced-motion preference and explicit site motion override were observed without changing personal settings. The article content has no active CSS animations; global OS emulation and all animation states remain outside this focused smoke check. No full live/account/provider, physical-device or manual gameplay/recording evidence is claimed.

React review: server-first guarded preview, existing narrow catalog/contents client islands reused, no new fetch/effect/timer/observer, labelled regions and local review links, no internal identity data sent to public outputs. Humanizer applied to the few new review/status labels. Manual tests deferred and credits TBD remain accepted decisions.

## Preservation and boundary

[Preservation audit](evidence/c5/preservation.json) compares pre-C5 dirty file hashes, excluding the specifically edited acceptance/preview/rendering/test files and PHASES.md. No reset/clean, staging, commit, push, deployment, public port exposure, provider/DB/email/CMS/tracking/automation or external posting. Original port 3001 remains loopback-only. Approval-review usage-limit failure interrupted a command before execution; resumption after the owner's “continue” succeeded. Browser capability was subsequently restored by the owner and the remaining checks completed.

C5 COMPLETE for the agreed local seed scope; C6 unstarted and separately gated. All six guides and one news story remain private drafts, publishedAt/release null.
