# C1 — Pastel visual prototype delivery

19 October 2026. **C1 prototype implementation complete; all five current page designs owner-approved.** See [owner approval and remaining evidence limits](C1-OWNER-APPROVAL.md). Approval is visual/design only; no finished-article, publication or release approval. C2 implementation not started.

Earlier browser captures apply to earlier layouts. Latest code/HTTP checks passed, but fresh agent desktop/mobile inspection/screenshots are still unavailable because local browser use is disabled in Work settings. Owner approval does not change that evidence limit. Older pending-owner-review wording below is historical and superseded by the approval record.

Latest News desk + Minecraft outline control: [delivery](C1-NEWS-DESK-DELIVERY.md). News now covers planned Minecraft/Creator/Esports stories, with a small roundup preview; calendar hero/archive/closing CTA removed. Existing checks passed; fresh visual review pending.

Latest Minecraft topic refinement: [focused topic delivery](C1-MINECRAFT-TOPIC-DELIVERY.md). Compact sage header and two guide choices replace the repeated Guides-home layout, filters and extra closing CTA. Code/HTTP checks passed; fresh visual review pending.

Latest compact request/Minecraft/News listing redesign: [delivery](C1-LISTINGS-REFINEMENT-DELIVERY.md). 36 checks passed; fresh browser/screenshots and owner review pending.

Latest Guides home redesign: [delivery](C1-GUIDES-HOME-DELIVERY.md). Warm butter hero/library, layered topic-card hero, preserved pastel cards, member request-form/email design, themed local search/filters/sort and six-card pagination implemented/code-checked (33 regression/interaction/rendering tests passed). Latest [request and Humanizer copy pass](C1-GUIDE-REQUEST-DELIVERY.md); sending/backend deferred by owner. Featured-world section and extra closing action removed. Fresh browser verification/screenshots and owner visual approval pending; earlier Guides home captures below are historical.

## Local preview

Run `npm run dev -- --webpack` from the workspace. Verified working origin: `http://localhost:3001`. On owner-authorized retry, the stalled workspace Next process was identified and restarted outside the sandbox. The background webpack server remains running on port 3001. Direct 127.0.0.1 requests timed out in this environment; use the verified localhost URL.

| Layout | Local path |
| --- | --- |
| Guides home, six C0 briefs | `/dev/content-c1` or `/dev/content-c1/guides` |
| Minecraft topic, two briefs | `/dev/content-c1/minecraft` |
| Complete nine-section G-MC-01 outline | `/dev/content-c1/guide` |
| News listing and honest empty state | `/dev/content-c1/news` |
| Esports roundup article layout | `/dev/content-c1/roundup` |

All article-facing text English. Byline TBD, no publication date, no claimed testing, no selected event/result/quote. Java guide uses all nine C0 sections with research-oriented prose, step hierarchy, version/troubleshooting tables, non-executable code-density sample, two screenshot-evidence placeholders, source starting points, testing disclosure, corrections slot and related reading. It is not a researched or usable finished guide. Official source links are C0 research destinations, not claims of freshly read documentation. Unwritten related briefs have no misleading article links.

## Design and media

Scoped blue-grey `#e5eaf1`, charcoal `#28323c`, secondary `#515e6a`, white reading surface, blue `#d5e5fa`, mint `#dcefdc`, butter `#faf2c9`, blush `#f7dfe5`, peach `#f7e1ce`; soft shadows and rounded media/copy surfaces. Shared About page class reused, Arial/Helvetica body, existing display/editorial headings and Phosphor SSR icons. Reference artwork/branding not copied. No generated/downloaded media. Clearly labelled icon-based development placeholders only.

Shared card has a pastel media region, overlapping white copy area, untruncated wrapping title and flexible bottom link/status. Reserved future images use centered `object-fit:cover`; actual raster cropping is not exercised because no image asset is supplied. Cards become two columns then one. Empty and static loading appearance samples are available in a native details disclosure; no data request or search foundation added. Reading columns collapse with in-flow contents on mobile; tables and code scroll inside focusable named regions. No prototype animation; reduced-motion rule removes descendant transitions/animations.

## Isolation and change inventory

- `src/app/dev/content-c1/[[...view]]/page.tsx`: five-view allowlist, independent development + loopback host gate, noindex/nofollow/noarchive metadata, no canonical or article structured data.
- `src/components/dev/content-c1/content-prototype.tsx` and its CSS module: local layout fixtures only. No production content registry, content schema, publishing workflow, CMS or C2 discovery/search.
- `src/proxy.ts`: narrowly adds C1 matcher and early branch. Development + loopback required; all production/test requests 404. Both allowed and denied responses get private/no-store and X-Robots-Tag. Existing auth/profile branch code untouched; preview does not call auth.
- `tests/content-c1-isolation.test.mjs`: exercises actual transpiled proxy with mocked response/import boundaries, no provider calls.
- This delivery record and `PHASES.md` status update.

Existing preview convention inspected: `/dev/profile-design`, its access helper and proxy branch. C1 follows `/dev` namespace and server-side guard convention, with a stricter development-only restriction and no local-production opt-in. Shared SiteHeader/SiteFooter remain root-rendered; no duplicate footer or menu changes. Home, Realms, Blog routes/design, sitemap and search registry unedited. Existing dirty cleanup/profile changes preserved; no cleanup/reset/staging/commit/push/deployment/DB/provider/external posting performed. No full pre/post fingerprint comparison claimed.

## Actual verification

| Check | Result / limit |
| --- | --- |
| Installed Next docs | Read dynamic routes, async headers, notFound, metadata and environment guides before implementation |
| TypeScript | `npm run typecheck` passed |
| Full lint | `npm run lint` passed with zero errors; existing `scripts/import-profile-game-catalog.mjs:35` unused `source` warning, file not edited |
| Isolation tests | `node --test tests/content-c1-isolation.test.mjs`: 19 passed; 54 request combinations across 3 paths/environments/6 hosts plus source integration assertions. Mocked boundary evidence, not production HTTP proof |
| React review | Server components only, no new hooks/effects/timers/client bundle state, stable keys, semantic links, scoped CSS, decorative icons hidden; source review only |
| Contrast | Token calculation: normal text/secondary/placeholder ink against used light surfaces checked; minimum ratios: charcoal 10.11:1, secondary 5.16:1, placeholder ink 6.95:1 and focus blue 5.60:1 across tested surfaces. Browser confirms Arial/Helvetica body and existing display headings; token contrast calculated, not a full automated accessibility audit |
| Default dev start | Initial Turbopack mapped-drive junction failure; use webpack fallback for this local session |
| Webpack dev fallback | Resolved on authorized retry: stale workspace process restarted. Browser and HTTP verified at localhost:3001, 200 with no-store and noindex/nofollow/noarchive |
| Production build | Final `npm run build -- --webpack` PASS with existing isolated output option `MEMBER_PROFILE_ISOLATED_TEST=yes`, `MEMBER_PROFILE_TEST_DIST=yes`; 42 static pages. Initial sandbox DNS/EPERM failures resolved under authorized execution. Dev output kept separate |
| Elevated retry | Earlier automatic review capacity failures were transient; later owner-authorized retry executed successfully |
| Desktop/mobile captures | All five layouts captured at 1440x1000 and 390x844. Additional 320x800 browser checks. Final captures follow idle shared route transition, not loader frames |
| Keyboard/focus | Browser verified Tab focus with 3px blue outline, Enter TOC navigation to #step-2, ArrowRight table scrolling (40px), Enter native details expansion. Evidence: guide-focus-mobile.jpg and empty-loading-mobile.jpg |
| Responsive/overflow/reduced motion | All five views fit at 1440/390/320px; no title clipping. Found/fixed article media overflow with scoped width:100% and min-width:0. Tables/code stay horizontally scrollable inside focusable regions. Browser observed zero CSS animations in prototype and loaded reduced-motion suppression rule. System-level reduced-motion emulation unavailable in supplied browser capability; no new prototype motion exists. Actual raster cropping remains unexercised because placeholders are used |
| Production exclusion | Real local built production on temporary port 3002: preview root/guide/roundup HTTP 404; Minecraft/News/Guides RSC requests 404 with empty body, noindex/no-store. /guides and /news remain 404; sitemap excludes C1. Temporary server stopped after checks; no deployment |

## Browser evidence

- [Desktop review](evidence/c1/review-desktop.jpg), [mobile review](evidence/c1/review-mobile.jpg).
- [Guides desktop](evidence/c1/guides-desktop.jpg) / [mobile](evidence/c1/guides-mobile.jpg).
- [Minecraft desktop](evidence/c1/minecraft-desktop.jpg) / [mobile](evidence/c1/minecraft-mobile.jpg).
- [Guide desktop](evidence/c1/guide-desktop.jpg) / [mobile](evidence/c1/guide-mobile.jpg).
- [News desktop](evidence/c1/news-desktop.jpg) / [mobile](evidence/c1/news-mobile.jpg).
- [Roundup desktop](evidence/c1/roundup-desktop.jpg) / [mobile](evidence/c1/roundup-mobile.jpg).
- [Viewport results](evidence/c1/browser-checks.json), [production HTTP](evidence/c1/production-http.json), [production RSC](evidence/c1/production-rsc.json).

Browser viewport override reset after checks; working preview tab left open. Browser tests are local UI evidence, not guide-procedure testing. Shared footer count exactly one across all fifteen view/size combinations. No public navigation changes.

## Owner visual review gate

**Ready for owner visual review; approval pending.** Local prototype and representative browser evidence complete with stated limits above. No owner approval inferred from verification. Actual article research/testing/editorial review remains later-phase work. No new raster generation without asset-plan approval.

Stop after C1. C2 or later phases require separate explicit instruction. No commit, push, deployment, live DB/provider change or external posting.

## Owner refinement: floating preview controls

Development notice and five layout links moved into a bottom-left C1 preview disclosure, closed by default. This removes the review toolbar from page layout while retaining the development notice inside the panel. Native keyboard Enter opens/closes it; mobile 390px panel bounds verified inside viewport with no document overflow. Desktop clean-view and mobile open-panel captures: evidence/c1/clean-preview-desktop.jpg and evidence/c1/overlay-mobile.jpg. Focused lint and typecheck passed. Production isolation unchanged; C2 not started. Earlier full-page captures predate this toolbar refinement.


## Owner refinement: Apple-inspired full-width surface

Owner superseded the outer pastel-container treatment: removed outer rounded shell, blue-grey canvas and shell shadow. White full-width page, centered spacious listing hero, subtle dividers, restrained pastel media, neutral controls; compatible About fonts and shared navbar/footer retained. C1 overlay retained. Browser checked all five views at 390px: white surface, outer radius 0, document width 378 within viewport 390. Desktop and mobile evidence: evidence/c1/apple-review.jpg, evidence/c1/apple-desktop.jpg and evidence/c1/apple-mobile.jpg. Previous pastel-shell screenshots are historical. Owner visual approval pending; C2 not started.

