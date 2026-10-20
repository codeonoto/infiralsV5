# Guides and News implementation phases

20 October current status: the owner authorized public release, byline/media permission, Git and deployment. Six Guides and the BMSD News article are now live. See [the actual release and verification record](RELEASE-20261020.md). The 19 October preparation-only status below is historical. Browser visual acceptance and the manual multi-tab reproduction remain unverified.

18 October 2026 plan; updated 19 October 2026. Current authority: C1 five designs approved; C2 foundation owner-reviewed and accepted per the current C3 request. C3 six private revision-2 drafts and exact-revision review packets prepared; owner editorial text approval received for all six exact revisions; contributor/disclosure/workflow evidence gates pending. C3 seed-draft phase COMPLETE under revised owner scope; manual checks owner-deferred and credits TBD. C4 COMPLETE for the owner-selected private BMSD news story and lean operations; C5 COMPLETE for local seed acceptance, including final authorized browser closure. C6 release preparation COMPLETE; actual publication/deployment remains unauthorized. See [C6 release packet](C6-DELIVERY.md) and [C5 delivery](C5-DELIVERY.md) and [C4 delivery](C4-DELIVERY.md) and [C3 delivery](C3-DELIVERY.md), [source ledger](C3-SOURCES.md), [effort](C3-EFFORT.md) and [testing gaps](C3-TESTING.md). Earlier pending/not-started statements below are historical and superseded by this current status.

Authority: [confirmed requirements](REQUIREMENTS.md), [owner design reference](references/pastel-editorial-reference.jpg), root `AGENTS.md`, and later explicit owner instructions. The earlier workbook and C-phase proposal are background only. This is a new content project; old profile phases do not apply.

## Fixed first-release scope

- English content for India-first beginners, with global readers welcome.
- Minecraft server/SMP setup, plugins, performance and crossplay; creator OBS/YouTube/thumbnail/editing workflows; selected multi-game esports education and major India/global event reporting.
- Six guides: two per topic, plus one useful verified news/results roundup when real material is available.
- Public/free reading. No account required. Actual contributor attribution, source links, meaningful dates and testing claims that match real evidence.
- Existing Discover menu gains separate Guides and News links. No standalone `/discover` landing page is required. Preserve existing `/blog` and `/blog/{slug}` URLs.
- Owner supplies briefs; Codex can also research on request. Owner approves guides. Verified news has delegated editorial approval within the future agreed publishing workflow. This does not authorize deployment or unattended publication now.
- Owner + Codex availability is about 5–10 hours/week. Output count is batch scope, not a weekly deadline.
- Resources, tools, CMS/admin/team editing, comments/submissions, live score feeds, new analytics, email signup and scheduled automation are outside the first release.

## Phase map

| Phase | Work | Concrete output | Stop point |
| --- | --- | --- | --- |
| C0 | Content and route blueprint | Route registry, six briefs, evidence needs, content schema and publication rules | Blueprint review |
| C1 | Pastel visual prototype | Local representative guide listing, topic listing, guide article and news layouts | Owner visual approval |
| C2 | Content foundation | Shared content registry/renderers, route handling, draft visibility, search/filtering and navigation integration | Functional local checks |
| C3 | Guide batch | Six original researched guides with evidence and actual bylines | Owner editorial approval |
| C4 | News and operating workflow | Verified first roundup when warranted, story/corrections template and lightweight weekly routine | Factual review and operational checks |
| C5 | Full local acceptance | Integrated content, responsive/accessibility/regression verification and release inventory | Local acceptance report |
| C6 | Release preparation | Exact change inventory, migration-free release instructions, rollback and post-release checks | Ready for separate release authorization |

One phase at a time. Finishing a phase is not permission to begin the next. Record completion, evidence, remaining issues and the next gate in this file when work is authorized and actually performed.

## C0 — Content and route blueprint

Purpose: har page ka role aur har guide ka actual content pehle clear karna.

Deliver:

- Review current routing/header/sitemap/blog behavior and the dirty checkout without resetting unrelated work. The cleanup is already complete; do not repeat it.
- Define `/guides`, `/guides/minecraft`, `/guides/creator`, `/guides/esports` and a stable canonical URL for each selected article. Use subtopic paths only where useful; reserve category names to avoid article/category collisions.
- Define `/news`, populated news desk routes and `/news/{desk}/{story-slug}`. Avoid empty categories and invented event URLs. A multi-game roundup can use the Esports desk.
- Specify the actual Discover dropdown additions on desktop/mobile while preserving About/Our Team and existing Blog access. Do not blindly append to an unverified menu model.
- Produce six article briefs: reader problem, scope, outline, version-dependent claims, sources, required testing/screenshots, contributor and related guide/Discord destination.
- Define one content record model: ID, type, canonical path, topic, title/summary, blocks, real contributor, publication state, actual timestamps, sources, media/alt text, related IDs and tested-version/evidence fields where relevant.
- Define draft/review/ready/published/correction behavior. Drafts and unapproved guides must not enter public listings, search, sitemap or directly accessible production routes. A release timestamp is set at actual publication, not invented while drafting.

Acceptance: every launch page has a purpose; every article has an evidence plan; existing Blog URLs have an explicit preserve rule; schema and status rules cover both guides and news. Contributor names and unavailable testing remain visibly pending rather than fabricated.

Stop: deliver blueprint for review. No application code, new dependencies, provider changes or deployments.

## C1 — Cheerful pastel visual prototype

Purpose: reference ki feel ko real content layouts par approve karna.

Deliver:

- Use the supplied reference for soft blue-grey page background, rounded white surfaces, restrained pastel blue/mint/yellow/pink/peach panels, dark readable text and soft shadows. These are visual directions; select exact tokens during prototype work.
- Retain compatible About typography and existing functional icons. Isolate all new palette/spacing/shadow tokens to Guides/News. Preserve homepage/navbar styling and root SiteFooter behavior.
- Show a representative guide home/topic listing, long guide article, news listing and news article. At least one layout must use a complete article outline so heading/code/image density can be judged.
- Build one shared card treatment with colourful artwork/media area and white text area. Define image cropping, long title wrapping, empty/loading behavior and accessible control states.
- Keep article reading mostly white, with clear byline, dates, source links, contents, steps, warnings where useful and related reading. News makes actual date/context especially clear.
- Use existing permitted/original media or clearly marked development placeholders. New generated imagery needs an agreed asset plan; do not copy the reference's brand or illustrations.

Acceptance: owner approves representative desktop/mobile layouts, palette and article reading experience. Record whether this is a local prototype or browser-verified UI. Browser checks/captures occur only when separately requested/authorized under the owner's browser preference; do not label source inspection visual verification.

Stop: no public navbar rollout or release. No need to design all eight original workbook hubs.

## C2 — Repository-managed content foundation

Purpose: ek content source se pages, categories aur useful discovery chalna.

Before coding: read the relevant installed Next.js guides in `node_modules/next/dist/docs/`. Choose the actual route/file pattern from those guides and existing repository conventions.

Deliver:

- Implement shared typed content records and reusable blocks for prose, steps, code, images, sources and related reading. Keep repository editing simple; do not introduce a CMS merely for future team support.
- Implement the approved Guides/News routes, topic/desk listings and article templates. Unknown slugs return real 404s. Enforce publication visibility on both direct routes and every derived listing.
- Provide useful topic filtering/search without a search service or indexable filter-page explosion. Preserve filter keyboard behavior, clear reset and honest empty states.
- Derive listings, related links, breadcrumbs, metadata/canonicals and sitemap eligibility from the same published content registry. Preserve existing Blog metadata, content and routes.
- Integrate separate Guides/News entries into the existing Discover menu at the approved point, with matching mobile behavior. Do not redesign the shared header or drop existing destinations.
- Make current content statically/server-rendered as appropriate. Keep client behavior limited to necessary controls. No login gate or account/profile changes.

Acceptance: sample local records exercise all page types; drafts cannot leak by direct URL or through derived data; slug/category collisions are rejected; listings, metadata and 404 behavior work. Appropriate lint/typecheck/build and meaningful publication/route tests pass. Any sample content stays development-only and cannot be mistaken for a real news story.

Stop: working local foundation, not a public launch or six approved articles.

## C3 — Six-guide first batch

Purpose: templates ke andar real useful content lana.

Candidate briefs for C0 review:

| Topic | Guide 1 | Guide 2 |
| --- | --- | --- |
| Minecraft | Set up a Java SMP server | Install and troubleshoot Paper plugins |
| Creators | Beginner OBS recording/stream setup | Publish a first gaming YouTube video, with thumbnail basics |
| Esports | Enter an amateur tournament: eligibility, rules and preparation | Build a useful beginner team practice routine |

Deliver:

- Finalize titles/outlines in C0. Check current official sources when writing version/policy/event-specific advice; do not rely on the workbook title as factual research.
- Begin with two representative pilot guides and measure real research/test/write/review effort before estimating the remaining four.
- Test feasible steps, capture actual results and record exact versions. For inaccessible game/hardware workflows, obtain owner evidence or clearly use documentation-based advice without a false tested claim.
- Use original screenshots/assets, real contributor identity, useful headings, practical troubleshooting, relevant sources and valid related links. Keep synthetic examples clearly examples.
- Submit each guide for owner approval. Drafts stay private until approved and included in an authorized release. An approval record does not silently enable deployment.

Acceptance: six complete guides, two per topic, with evidence appropriate to their claims, working media/links, real attribution and owner editorial approval. If testing/approval is missing, report that article pending rather than marking the batch complete.

Stop: do not fill the rest of the 189-idea bank or add later formats.

## C4 — Selected news and repeatable operations

Purpose: content ko maintain karna aur relevant return visits ka reason dena.

Deliver:

- Define owner-brief and on-demand Codex research workflows. Cover selected major India/global events and useful Minecraft/creator changes. No automated scheduling or 24/7 coverage promise.
- Use primary announcements/results for core facts. Distinguish event dates from publication dates and include timezone/region where material. Avoid copied patch notes and unsourced scores.
- Prepare the first useful multi-game news/results roundup from real material near the intended release. Recheck time-sensitive facts before release; a draft written weeks earlier is not a fresh roundup.
- Define visible corrections, significant updates, cancellation/completed status and source attribution. Decide when to update one existing story rather than create duplicates.
- Add a lightweight queue/checklist for story sources, writer/reviewer, status, actual publication and next review. Do not create a separate admin backend.
- Set a sustainable 5–10-hour weekly routine: brief/source scan, guide work, relevant corrections, related linking and a roundup when useful. Log actual effort before assigning quotas. Distribution drafts are separate from sending/posting to external channels.

Acceptance: real facts are traceable, original reporting/explanation adds value, dates/bylines are accurate, and corrections can be handled in the file workflow. Verified news has delegated editorial approval; any deploy, external posting or automation remains separately scoped.

If no useful verified event material exists, keep News out of public navigation until populated, report the launch-roundup condition pending, and do not fabricate or mark the phase fully complete. Return for a scoped launch decision if that condition persists.

Stop: no automatic research job, scraped news feed, live-score backend, email campaign or social posting.

## C5 — Full local acceptance

Purpose: reader ka complete flow check karna, sirf build pass dekhna nahi.

Verify:

- Discover menu entry to listing, topic/filter, article, related guide and relevant community link. No dead end or required sign-in for reading.
- Existing Blog, Home, Realms, Creators, Esports, account flows and footer rules are preserved within the touched dependencies. Preserve unrelated working-tree changes.
- Long titles, code, images, empty results and 404s; mobile reading, keyboard/focus, reduced motion and adequate contrast. Perform browser work only with user authorization; otherwise record the visual gate pending.
- Direct draft URL exclusion, canonical paths, unique titles/descriptions, accurate breadcrumbs, published-only sitemap and appropriate article structured data. Eligibility/current structured-data details are checked against official docs during implementation.
- No invented author/review, game result, timestamp, testimonial or testing evidence. News receives a final freshness check.
- Meaningful content/routing regressions plus npm lint/typecheck/build. Do not run live DB/provider mutations as a documentation/content acceptance check.

Acceptance: evidence matrix labels each check as passed, pending or unavailable with its actual scope. All required local gates must pass before C6. Build success alone does not establish visual or production acceptance.

Stop: report issues and resolve in-scope failures; do not deploy.

## C6 — Release preparation and separate launch decision

Purpose: exact ready change ko reviewable release packet banana.

Deliver:

- Exact application/content/asset inventory and current diff. Reconcile the dirty checkout and existing production/source snapshot history without resetting, staging or uploading unrelated files.
- Confirm required guide approvals, accurate news timestamps, attribution/media permissions and current route preservation. No schema migration is expected for this file-managed first release.
- Document deployment steps, rollback target/strategy, the exact post-release read-only checks and content refresh ownership. Any provider/account verification or live action needs its separately authorized scope.
- Inspect existing measurement setup only within an authorized scope. Specify useful search/reader measures without adding new tracking, paid services or fictitious baselines.
- Present the concrete release packet for explicit commit/push/deployment authorization. Do not perform those actions just because C6 passed.

Acceptance: exact release is reviewable, rollback/check instructions are concrete, local gates are complete and unverified production claims are clearly absent.

Stop: ready for authorization. Actual release and post-release verification are separate work.

## Practical pacing

Do not promise calendar dates before C0 briefs and the two-guide pilot establish effort. The 5–10-hour weekly budget includes testing, drafting, reviewing and maintenance. If a news week is busy, reduce new guide work instead of skipping evidence/review. The six-guide batch can take multiple weeks.

## Current status

Latest approval supersedes earlier pending-owner-review wording in the refinement-history rows below. Historical test/screenshot results retain their original limits; see [C1 owner approval](C1-OWNER-APPROVAL.md).

| Item | Status |
| --- | --- |
| Owner Q&A | Complete for initial scope |
| Pastel reference | Received and direction approved |
| Project cleanup | Completed; see [cleanup record](../CLEANUP-20261018.md) |
| C0–C6 plan | Phase boundaries documented; current C1 approval/C2 handoff recorded. No later implementation started. |
| C0 implementation | Documentation complete on 19 October 2026; blueprint approved as C1 prototype basis only, without article/publication/release approval. See [blueprint](C0-BLUEPRINT.md), [six briefs](C0-GUIDE-BRIEFS.md), [schema/workflow](C0-SCHEMA-WORKFLOW.md), [acceptance and gaps](C0-ACCEPTANCE.md). |
| C1 implementation / owner visual gate | COMPLETE as prototype delivery; all five current page designs owner-approved on 19 October 2026. Latest code/HTTP checks passed; current-revision agent desktop/mobile evidence remains pending due disabled browser access. This is not full browser verification, article approval or production acceptance. See [closure/limits](C1-OWNER-APPROVAL.md). |
| C1 Guide Article refinement | Approved asset plan implemented: original hero/trail, scoped article Nunito Sans, left contents/center reading/right next-guide path; earlier curve/scroll/navbar fixes browser verified. Final refinements code-checked; owner visual approval received. Agent browser evidence limits recorded in [delivery](C1-GUIDE-ARTICLE-DELIVERY.md). |
| C1 request/copy refinement | Owner clarified design/email template only; backend/DB later. Static paths replaced with request form, proposed ideas@infirals.in inbox, shared-brand green/cream email preview; no sending. Humanizer imported/applied to all current C1 page prose; permanent website-writing rule added to AGENTS.md. Research Paper Writing imported for later, not applied. Code checks complete; fresh browser, owner visual/copy/inbox-name review pending. See [delivery](C1-GUIDE-REQUEST-DELIVERY.md). |
| C1 compact request + listings | Request card now full-width with email/topic buttons left, message right, divider and centered actions. Minecraft and News listings redesigned in Guides-home family; two real Minecraft briefs and one illustrative roundup only. 36 tests/typecheck/lint (one existing warning)/isolated build passed; HTTP verified. Fresh browser/screenshots and owner visual review pending. See [delivery](C1-LISTINGS-REFINEMENT-DELIVERY.md). |
| C1 Minecraft topic refinement | Latest owner direction implemented: compact sage topic header, dominant first-server preview and smaller next-plugin brief. Large repeated hero, filters/pagination and extra closing section removed from this route. 36 existing checks/typecheck/lint (one existing warning)/isolated build passed; HTTP verified. Fresh browser/screenshots and owner visual review pending. See [delivery](C1-MINECRAFT-TOPIC-DELIVERY.md). |
| C1 broader News desk + Minecraft control | Latest owner direction implemented: unique compact News masthead, Minecraft/Creators/Esports coverage, Latest stories empty state and smaller roundup-format preview. Calendar hero/archive/extra CTA removed. Minecraft topic label is an outlined working section anchor. 36 existing checks/typecheck/lint (one existing warning)/isolated build and local HTTP passed; fresh screenshots/visual review pending. See [delivery](C1-NEWS-DESK-DELIVERY.md). |
| C2–C6 implementation | Not started |
| Guide Article owner visual gate | Approved: owner said “yeh page toh done hai”. No article/publication/release approval. |
| C1 Guides home redesign | Latest refinement implemented: warm butter hero/library, stronger hero copy, featured-world section removed, six preserved pastel cards, design-only member request form/email preview, themed local search/topic/availability/sort controls and six-card pagination. 33 tests, typecheck, lint (one existing warning) and isolated build passed. Exactly six actual briefs: default arrows disabled; larger sets verified with test-only fixtures. Owner visual approval now received for all five pages; fresh browser verification/screenshots remain unavailable in Work settings. C2 production foundation not started. See [delivery](C1-GUIDES-HOME-DELIVERY.md). |
| C1 Roundup Article refinement | Orange-red/blush layout with curved surfaces, calendar badge, progress contents, seven button samples, mini-window cards and straight footer join implemented/code-checked. Owner approved: “done kardo is page ko bhi perfect hai abhi ke liye”. Fresh agent browser verification/screenshots remain unavailable; approval is the owner's visual decision. See [delivery](C1-ROUNDUP-ARTICLE-DELIVERY.md). |
| Commit, push, deployment, automation | Not authorized by this planning request |

C0 was completed as documentation only. Its historical verification remains in the C0 acceptance record. On 19 October 2026 the owner explicitly approved the blueprint as the basis for C1 and authorized only the local pastel prototype and browser evidence. This is not finished-article, publishing or release approval.

C1: Guides home, Minecraft listing, complete nine-section Java SMP outline, News listing and illustrative esports roundup implemented inside /dev/content-c1. Shared typography/root footer reused with scoped pastel CSS and labelled development placeholders. No new generated images, public Discover integration, content registry, publishing workflow or C2 implementation. Production/test and non-local requests are denied by the preview gate.

Verification: 19 isolation tests, typecheck and final isolated webpack production build passed (42 static pages); lint zero errors with one existing unrelated warning. Five layouts captured at desktop 1440x1000/mobile 390x844, plus 320px overflow checks. Mobile article media overflow found and fixed. Keyboard TOC/focus, native empty/loading disclosure and scrollable table checked. No new prototype animation; loaded reduced-motion rule inspected, system emulation unavailable. Ten full-page screenshots, review/focus captures and JSON results are linked in [C1 delivery](C1-DELIVERY.md). Real local production HTTP/RSC exclusion and sitemap absence passed; temporary production server stopped. Dev server remains available at http://localhost:3001/dev/content-c1. Earlier environment/review failures resolved by owner-authorized retry.

**All five current C1 page designs owner-approved; prototype implementation and owner visual gate complete. Latest complete agent desktop/mobile proof remains pending and must stay explicit.** C2 was subsequently authorized and implemented as recorded below; earlier C1 verification remains historical. No later phase, commit, push, deployment, external posting, automation or live DB/provider change performed.

## C2 implementation and current review gate — 19 October 2026

C2 file-managed typed registry, publication validation/public-safe projections, reusable blocks/templates, Guides/News route families/404s, correction/withdrawal/alias contract, local search/filter/reset, metadata/sitemap and eligibility-gated desktop/mobile integration implemented. Five approved C1 designs preserved. Real registry contains six private draft path reservations and zero eligible articles; public indices/desks/articles remain 404 and new nav links hidden. No briefs or illustrative news published.

Functional evidence: 56/56 C2 + regression tests; typecheck; isolated webpack production build (44 static pages); 52 development HTTP checks; 58 local production checks including HTML/RSC zero-body exclusion, legacy Blog/canonicals/sitemap, and 132 client JS sentinel scans. Final lint and evidence details: [C2 delivery](C2-DELIVERY.md).

Fresh complete browser acceptance **pending**: two initial accessibility snapshots worked, then Work settings disabled local browser use. No current desktop/mobile captures, rendered keyboard/focus/menu/TOC/overflow/cropping/reduced-motion pass claimed. Owner design approval is separate. C2 foundation is at owner functional review; full visual acceptance remains open. C3–C6 not started. No request backend/auth/DB/email/CMS/tracking/automation, staging/commit/push/deploy/live/provider changes. Preserve all unrelated dirty/recovery work. Stop here.
### C2 final local closure — 19 October 2026

Owner enabled browser access and authorized all remaining C2 work. Current-worktree local acceptance complete: 35 page/viewport combinations (1440/390/320), keyboard/focus/menu/search/reset/TOC/progress/overflow and loaded-picture checks. Fixed TOC fractional anchor selection, C2 News feed inheritance/column density and C2 Read-link contrast. Five approved C1 designs preserved. Final 57/57 tests, typecheck, lint (one existing warning), isolated build (44 static pages), 52 dev and 58 production HTTP checks passed. [Closure, screenshots and exact evidence limits](C2-BROWSER-CLOSURE.md).

Current rendered OS reduce=true plus existing owner data-motion=on policy verified. System preference emulation unavailable; no override/policy changed. This capability limit is documented; no remaining known C2 implementation defect from available checks. Earlier browser-pending statements above are historical and superseded for C2. Owner foundation review is next. C3–C6 not started, zero real articles published, new public navigation stays hidden. No release authorization or release action.
## C3 current owner editorial review gate — 19 October 2026

C2 owner foundation acceptance received with the explicit C3-only instruction. Six original English drafts use existing C2 records/blocks and preserve five C1 designs. Both pilots were prepared before the remaining four and their effort/estimate note. No C4+ work or release action.

| Guide | Draft/revision | Sources and testing | Effort | Missing inputs / owner approval |
| --- | --- | --- | --- | --- |
| G-MC-01 | Private draft r2; [exact review](c3-review/G-MC-01.md) | Paper/Minecraft official pages; installed Java query only; server/client/restore pending | Shared pilot interval, no fabricated individual split | EULA/operator evidence, exact builds, contributor TBD; approval pending |
| G-CR-01 | Private draft r2; [exact review](c3-review/G-CR-01.md) | OBS/YouTube official pages; OBS file version only; recording/listening pending | Shared pilot interval | Hardware/operator evidence, contributor TBD, AI wording; approval pending |
| G-MC-02 | Private draft r2; [exact review](c3-review/G-MC-02.md) | Paper + maintainer LuckPerms wiki; exact release/install/failure/rollback pending | Shared remaining-four interval | Compatible build, player action, contributor TBD; approval pending |
| G-CR-02 | Private draft r2; [exact review](c3-review/G-CR-02.md) | Shotcut project + YouTube Help; no actual edit/export/thumbnail/upload | Shared remaining-four interval | Footage rights, editor/device/tester and contributor TBD; approval pending |
| G-ES-01 | Private draft r2; [exact review](c3-review/G-ES-01.md) | Riot Premier framework; IST arithmetic only, no event/player certification | Shared remaining-four interval | Selected stage/client timing/captain evidence; contributor TBD; approval pending |
| G-ES-02 | Private draft r2; [exact review](c3-review/G-ES-02.md) | Riot custom-replay documentation; routine illustrative/untested | Shared remaining-four interval | Game/team consent, session evidence, contributor TBD; approval pending |

Actual URLs/access dates/claim support: [C3 source ledger](C3-SOURCES.md). Actual observed effort/uncertain allowances: [effort](C3-EFFORT.md). Workflow evidence and limitations: [testing](C3-TESTING.md). Validation and preservation evidence: [delivery](C3-DELIVERY.md). Every guide has publishedAt=null, approval=null, release=null; zero public registry entries and hidden navigation. No guide/batch complete claim. Owner asked TBD until team roles are agreed; machine contributor arrays remain empty. AI disclosure wording still requires confirmation.

Stop at each guide's exact-revision owner editorial review. Editorial approval is not publication/deployment permission. C4–C6 remain unstarted and unauthorized.


### C3 owner editorial approval received

Recorded 2026-10-19T11:46:11.685Z: owner approved all six delivered r2 texts. [Exact fingerprints and decision](C3-OWNER-APPROVAL.md). Earlier approval-pending rows describe the delivery snapshot and are superseded for text approval only. C3 acceptance remains pending actual contributors/consent, final AI wording and workflow evidence or explicitly accepted documentation-only scope. Drafts remain private; publishedAt/release null. C4+ and publication/deployment remain unauthorized.


## C3 closure under revised owner scope

Recorded 2026-10-19T11:59:34.114Z. Owner explicitly accepted the six approved seed drafts as C3 complete, requested contributor/reviewer credits remain TBD, and deferred manual article/workflow checks until after the phases. This supersedes earlier C3 acceptance-pending wording.

C3 COMPLETE for seed-draft preparation and owner editorial approval. Manual workflow testing is OWNER-DEFERRED, not tested/passed. Contributor identities/consent and final AI credit wording remain TBD for later completion. Existing automated results retain their actual scope. All six articles remain private drafts; publishedAt and release remain null. This closure neither authorizes publication/deployment nor begins C4. Future new posts retain source verification and appropriate evidence requirements.

C4 topic supplied by owner: BMSD 2026 / BGMI Showdown, with an owner-reported Soul win and event described as yesterday. These are an unverified brief, not confirmed news facts. Exact event identity, result and event date must be checked against official sources during separately scoped C4 work.

## C4 closure — owner-selected BMSD seed story

19 October 2026. C4 COMPLETE under the revised seed-content scope: one focused verified BMSD 2026 story replaces the original multi-game roundup for this initial batch. [Delivery](C4-DELIVERY.md), [private story](c4-review/N-ES-BMSD-2026.md), [lean operations](C4-OPERATIONS.md), [exact revision/source manifest](c4-review/manifest.json).

KRAFTON original champion/podium/standings posts and official event announcement checked directly. News ID N-ES-BMSD-2026, r1, /news/esports/soul-win-bmsd-2026. Codex delegated factual verification complete; real contributor/reviewer remains TBD, owner manual read deferred per current seed instructions. No invented tester/byline/publication or release authorization. All seven seed records private; public nav gates unchanged.

64 tests, typecheck/lint (one existing warning), isolated build, 54 development and 60 production privacy/legacy checks passed. Source evidence and preservation scope are in delivery. The six owner-approved C3 text fingerprints remain unchanged. No C5/C6, commit/push/deploy, automation or external posting. Earlier C4-unstarted/multi-game-roundup expectations are superseded for this explicitly chosen seed story, not silently fulfilled with fabricated extra events.



### C4 news refinement — r2

Owner-requested full 16-team standings, six BMIC berths and SOUL PMGC Gauntlet qualification/Türkiye context added. Six original guides unchanged; one private news record now r2. [Latest delivery/source evidence](C4-DELIVERY.md). Credits TBD; no publication/release or C5 start.

## C5 current acceptance status — 19 October 2026

C5 local verification implemented and code/HTTP gates passed: 67 tests, typecheck, lint (one existing warning), isolated 44-page build, 61 development and 66 production HTTP/client privacy checks. Added development+loopback-only real-draft reading views with TBD/unpublished labels. Editorial fingerprints unchanged. Actual 21 draft/viewport observations covered widths 1440/390/320; identified an 8-column mobile-table squeeze and added readable minimum widths inside scroll regions.

**C5 COMPLETE for local seed acceptance.** Owner restored browser permission; final table readability/keyboard scroll, TOC and related navigation, collection search/filter/reset/sort, desktop/mobile menus and responsive fixture images passed. Existing reduced-motion/owner-override policy was observed without personal-setting changes; no full OS emulation or WCAG certification claimed. Original KRAFTON standings and SOUL PMGC Gauntlet posts refreshed successfully. Earlier browser-pending wording is superseded. [Exact evidence and scope limits](C5-DELIVERY.md). Manual editorial/workflow testing remains owner-deferred and credits TBD under the agreed seed scope. C6 not started; no release/publication action.



## C6 closure - 19 October 2026

C6 COMPLETE for release preparation only. [Concrete release packet](C6-DELIVERY.md), hash inventories, shared integration review diff and dirty-tree reconciliation delivered. Current candidate retains all seven private revision-2 drafts, zero eligible public records and hidden Guides/News navigation. Six guide text approvals retained; contributors/consent and final AI wording TBD; manual workflow checks owner-deferred. These remain public-launch inputs, not invented passes.

67/67 content regressions freshly passed with the documented plain Node command; C5 lint/typecheck/isolated build/HTTP/browser evidence retained because C6 is documentation-only. Actual active production source and rollback ID require the separately authorized release preflight; historical manifests are not presented as current. No commit/staging/push/deploy, publication, migration, provider/measurement change or automation. Stop at owner release-packet review. Earlier C6-unstarted statements are historical and superseded.

## Post-C6 approved cover integration - 19 October 2026

Owner approved seven covers and requested placement on article pages/cards. [Cover delivery](COVERS-DELIVERY.md) records private review integration, optimized assets, current checks and rights limits. Historical editorial text fingerprints unchanged; artwork approval tracked separately. All drafts remain private with publishedAt/release null. Current local preview: http://localhost:3003/dev/content-c1/review . No deployment/publication; refresh the exact release inventory before any separately authorized release.


### Post-C6 owner-requested editorial polish — 19 October 2026

Shared guide spacing, Copy controls, India-format dates and bulleted sources are implemented. SOUL news now uses guide typography, a compact tree-free rust header, a 16-team logo table, guide-style related cards and explicitly labelled This week/Last week layout previews. Owner-supplied contributor assignments are recorded for four guides and the news story; G-ES-01/G-ES-02 remain TBD. Exact article-body fingerprints and private publication gates are unchanged.

75 tests, lint (no errors; one existing unrelated warning), typecheck, isolated webpack build, 84 development and 112 production HTTP checks passed. Desktop/mobile UI and clipboard/table keyboard behavior were checked. Manual guide workflow evidence, full owner reading, individual publication consent and release wording remain pending. Stop at owner visual/editorial review; no deployment. [Delivery and evidence](EDITORIAL-POLISH-DELIVERY.md).


### Owner-requested news media revision and primary Read controls

This supersedes the prior inline-logo/standings-table presentation: names now have no inline logo images, original KRAFTON standings replace the news table, and BMIC has verified dates/city/field details, a click-to-load official teaser plus original link, and an Imagegen adaptation of the owner-supplied lineup reference without esportsamaze branding. Shared card Read links use white text and a circular arrow in each page's primary theme. The seven original body fingerprints and private publication gates are preserved.

78 tests, lint (zero errors; existing unrelated warning), typecheck/build, 86 development and 116 production checks passed. Desktop/mobile layout and iframe loading are verified; sustained inline Instagram playback remains unconfirmed. Full foreign-roster verification and release permissions remain pending. Stop at owner review. [Delivery, assets, exact prompt and evidence](NEWS-MEDIA-REFRESH-DELIVERY.md).


### Owner-authorized canonical local website view — 20 October 2026

The current review surface is now http://localhost:3001/guides and http://localhost:3001/news with all seven canonical article URLs, clean bylines/cards and no visible temporary/preview toolbar. This supersedes the earlier 3003 review handoff. SBlock is assigned to all six guides; Beastwyy remains on the SOUL story. SOUL now has numbered sections, guide-like spacing and red related cards; its standings text accordion and official teaser are removed. Guide top yellow notices and status/evidence metadata labels are removed.

This is local presentation authorization only. Development plus exact loopback port 3001 gates are enforced at proxy and destination; production still has zero eligible public records, no Guides/News navigation and no private payload exposure. All seven original body fingerprints, publishedAt:null and release:null are preserved. Manual workflows remain owner-deferred; editorial/release inputs remain pending. 81 tests, lint/typecheck, isolated webpack build, 46 local HTTP and 120 production-isolation checks passed; desktop/mobile browser proof saved. No staging/commit/push/deploy. [Delivery and current URLs](LOCAL-CANONICAL-DELIVERY.md).


### Owner-requested topic themes and collection controls — 20 October 2026

Canonical local Guides/News now use owner-selected topic colors: Guides/Minecraft green, Creator blue, Esports/News red. Cards, filter count badges, article contents/navigation accents and bordered contributor credits follow those colors. Search/sort pointer outlines are removed while keyboard focus remains visible; the sort menu is themed. The separate visible result count and requested Guides hero sentence/secondary action are removed. This supersedes earlier mismatched card/filter colors and parent-page overrides.

82 code tests, lint/typecheck, isolated build, 26 local HTML/RSC checks and 120 production-isolation checks passed. Desktop/mobile interactions and appearance were checked; evidence and current review links are in [delivery](TOPIC-THEMES-DELIVERY.md). Original editorial fingerprints and local/public gates remain intact. Manual article workflows are still owner-deferred; no Git publication or deployment. Stop at owner visual review.
