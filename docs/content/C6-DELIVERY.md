# C6 release-preparation delivery

19 October 2026. **C6 COMPLETE as a local release-preparation packet. Public article launch remains pending; no release authorized or performed.** C0-C6 preparation is complete under the accepted seed scope. This document does not claim the seven drafts are publicly releasable today.

## Exact candidate and dirty-tree reconciliation

Selected worktree: C:/Users/onoto/.codex/worktrees/a3c0/infiralsV5. Git HEAD: ae026a74bde21e33f5a9366c24bd669038ebb57e, detached. HEAD is an ancestor/source reference, not proof of the currently deployed source. No commit or branch created.

- [Candidate inventory](evidence/c6/candidate-inventory.json): 246 pre-C6 content-related files with SHA256: 50 application, four shared integration files, six development-artwork files, 13 validation tools/tests and 173 editorial/design/evidence files. Documentation/evidence is review material, not a public asset directory. C6 packet files are listed separately below.
- [Current shared integration diff](evidence/c6/shared-integration-review.diff): review only. Layout passes public-navigation booleans; header adds eligible Discover/mobile links; sitemap includes eligible content paths; proxy denies private and preview paths before streaming. **Proxy also contains an unrelated visitorStatus/profile optimization: exclude that hunk from a future content-only transfer.** Preserve all existing profile/auth matchers and behavior.
- Application inventory includes six App Router public routes, guarded local preview/artwork routes, editorial records, content policy/registry/metadata/renderers, and existing C1 CSS/components imported by the renderer. Do not omit the C1 modules just because their directory is named dev. Do not copy the entire src/components/dev tree indiscriminately.
- Six asset files include originals/exports/manifest under assets/content/c1-guide. Existing generated art approval/provenance is in its manifest. Art remains development-endpoint-only; it is decoration, not testing evidence. Seven real articles have no procedural screenshots or newly generated media. No public asset export is prepared.
- [Dirty baseline](evidence/c6/baseline.json) and [full path status](evidence/c6/dirty-status.txt) identify 260 excluded unrelated paths. Existing deletions/recovery documents, profile changes, migrations, provider configuration, generated game catalog and vercel.json are outside this candidate. No broad git add, root upload, reset, clean or restore.
- C2 recorded preview parity compared 538 files across this worktree and S:/CoreProjects/infiralsV5, with one Realms AGENTS difference. C5 HTTP/build evidence belongs to the selected worktree and its checker; browser smoke used the existing loopback preview process. These are local evidence, not production-source equivalence.

C6 packet: this file, updated PHASES.md, candidate/editorial inventories, review diff, dirty baseline/status and final preservation record under evidence/c6. Inventory hashes freeze the pre-C6 candidate; any later file change requires regeneration and revalidation. The packet deliberately does not include its own recursive hash.

## Editorial, rights and launch state

[Exact article inventory](evidence/c6/editorial-inventory.json) binds all seven revision-2 fingerprints. Six guide text approvals are recorded in C3-OWNER-APPROVAL.md and c3-review/owner-editorial-approval.json; these supersede the earlier manifest's approval-pending snapshot. C4 delegated factual review and the r2 news manifest remain authoritative for the story. Machine approval/release fields are still null because the records remain drafts; do not fill them with invented actors/dates.

| Launch input | Current state | Required before public article release |
| --- | --- | --- |
| Guide text approval | Six exact r2 texts owner-approved | Contributor/disclosure/evidence changes alter the fingerprint: review and approve each final exact revision again |
| News facts | r2 reviewed; sources/access dates in C4 manifest; original standings/team posts refreshed in C5 on 19 October | Refresh official result/penalty and qualification notices at release; record actual cutoff and resolve any change |
| Contributors and consent | TBD; empty contributor arrays | Owner assigns actual names and consent references after team meeting |
| AI-assistance wording | Actual AI preparation disclosed internally; public wording TBD | Owner confirms final wording; no invented human review credit |
| Workflow evidence | Owner-deferred for seed preparation | Owner manually reads/tests later, or explicitly accepts truthful documentation-only evidence per article; never mark unperformed tests passed |
| Media | No article procedure media; approved development decoration only | Preserve permission boundary; any future public media needs rights/permission and appropriate alt/caption |
| Publication | All seven draft; publishedAt/release null; zero eligible public entries | Separate explicit publication/deployment authorization and actual action dates |

Current canonical paths are fixed in the registry: two /guides/minecraft articles, two /guides/creator articles, two /guides/esports articles and /news/esports/soul-win-bmsd-2026. Existing /blog and article URLs stay unchanged. Current foundation-only candidate intentionally keeps /guides, /news, all topics/desks and all seven article URLs at empty 404/noindex, with Guides/News navigation absent. No route is opened by C6.

## Future release procedure - instructions only

1. Obtain an explicit release decision naming **foundation with drafts private** or a reviewed exact list of public article revisions. C6 completion alone authorizes neither. Public launch needs the inputs above; foundation-only release can preserve the current closed gates.
2. At that authorized execution, read the actual active production deployment/source manifest and capture its deployment ID, URL, immutable source snapshot and rollback eligibility. Compare the intended content candidate with that source. Do not assume local HEAD or a historical deployment is the production base. Resolve mixed-file hunks in a separate clean candidate directory; include only reviewed content inventory plus already-deployed dependencies. Preserve the dirty checkout.
3. Keep existing providers, environment configuration and package lock. No content migration, Worker deployment, auth/DB change, tracking or new dependency is required. Do not copy local env files or private review/evidence material into public assets.
4. Re-run the eight-file content suite below, lint and typecheck on the exact candidate. Build with the existing isolated environment: MEMBER_PROFILE_ISOLATED_TEST=yes and MEMBER_PROFILE_TEST_DIST=yes, then npm run build -- --webpack. This writes .next-profile-p4; preserve the running .next process. Restore any process-only variables afterward. Do not run concurrent builds against the same dist directory.
5. For the unchanged private candidate, node scripts/check-content-c5-http.mjs --production owns a temporary 127.0.0.1:3002 server and stops it; check the port is free first. Development checker expects the intended loopback process on 3001. These scripts write local C5 evidence; save the previous acceptance output before a future rerun. A public-article candidate requires an explicit eligibility-aware checker: the current checker intentionally expects every draft URL to stay 404.
6. Prepare a protected preview of the exact candidate only after deployment authorization. Verify read-only HTML/RSC, navigation, related links, metadata, sitemap and responsive rendering in the appropriate mode. Never enable the dev review/artwork endpoints on a production preview.
7. Promote only the reviewed artifact after separate authorization covering production. Record actual deployment ID, source/inventory hashes and time. Do not set publishedAt to a scheduled or guessed date. A material last-minute article change invalidates approval and requires the new exact revision to be reviewed.

Content regression command (67 tests currently passing):

~~~powershell
node --test tests/content-c1-isolation.test.mjs tests/content-c2.test.mjs tests/content-c3.test.mjs tests/content-c4.test.mjs tests/content-c5.test.mjs tests/guide-library.test.mjs tests/guide-request-email.test.mjs tests/navbar-panel-tone.test.mjs
~~~

Use this documented plain Node command: adding --conditions=react-server to the whole suite breaks the C2 react-dom/server SSR harness. C6 initially hit that runner mismatch; the corrected command passed 67/67 without source changes. C5 lint/typecheck/build and 61 development / 66 production checks remain the latest code verification; C6 changes documentation/evidence only, so those expensive checks were not repeated.

## Rollback and post-release read-only checks

**Actual rollback target: TBD until authorized live preflight.** Historical local performance-production-rollout-20261018.json records dpl_5x1CGkX7M7R1Pk1b4YqAb4SdWRfv and a rollback handle; later local icon/hearts manifests describe subsequent source snapshots. Earlier CLI git metadata was explicitly not the uploaded source provenance. None is asserted to be the current active or safe rollback deployment. No live/provider lookup was performed in C6.

Before promotion, record the verified active deployment as the rollback target and ensure it can be re-promoted. If privacy leakage, broken Blog/core routes, incorrect news or navigation regression appears, stop further rollout and restore that recorded known-good artifact through the existing provider workflow under release/rollback authorization. Recheck the domain afterward. No DB rollback/migration or destructive worktree operation is involved. For one bad released article, an authorized file-managed correction/withdrawal is available; do not silently rewrite its history.

Read-only smoke after an authorized release:

- Home, /realms, /creators, /esports, /blog and one existing /blog/{slug}: preserve expected content/status, canonicals and footer rules. Account paths only to the separately authorized read-only scope; no signup, mailbox or profile write as a content check.
- Foundation-only mode: /guides, /news, seven canonical draft URLs and unknown/nested content URLs must be empty 404 in HTML and RSC with noindex. Inspect page source/Flight and client assets for private titles/body/identity/approval notes; confirm no Guides/News links in desktop/mobile navigation or sitemap/search inventories.
- Published mode, only if separately authorized: eligible directories/articles 200 with correct H1, breadcrumb, byline/date, sources, related links and JSON-LD; all unreleased records remain denied. Verify canonical/OG/sitemap entries refer only to eligible records. Search/filter stays client-local and reading works signed out.
- All production /dev/content-c1 paths, including review IDs and artwork, must remain empty 404/noindex. At desktop and 390/320px check one guide code block, news standings scroll, menus/keyboard, TOC/related links and root footer. Respect current motion preference.
- Record actual responses and screenshots with time/deployment ID; hosted indexing and field performance remain unverified until measured on that deployment. HTTP success is not Core Web Vitals.

## Lean ownership and measurement

Owner remains the decision contact. Named per-article contributor/reviewer/refresh owner stays **TBD**, per team-meeting instruction. Codex researches/updates on explicit request; no monitor or automation created. Owner supplies manual findings later; Codex records corrections against the then-current exact revision. Use C4-OPERATIONS.md for the lean routine; no calendar publication promise.

Source-only inspection: existing SiteInsights renders Vercel Analytics and Speed Insights in production, suppresses notification URLs and strips query/hash before sending. It was not changed. Installed/configured code does not prove dashboard availability, live collection, consent behavior or current search-console ownership. No new tracking/event instrumentation or dashboard access in C6. When access is separately authorized, use existing aggregate content page views and measured performance; use Search Console impressions/clicks/index coverage only if its property is confirmed. Completion rate, scroll depth, related-link clicks and search terms are **not currently established measures**; no invented baseline or zero-value claim. A low-cost manual question is whether a guide let the reader finish its stated task.

## Acceptance and stop point

C6 preparation complete: exact local inventory/diff, editorial/rights limits, source-history reconciliation, isolated validation instructions, rollback procedure, read-only smoke plan and ownership/measurement limits delivered. [Final preservation](evidence/c6/preservation.json) confirms only PHASES.md changed among pre-C6 paths; C6 docs/evidence are new. Publication prerequisites remain pending by the owner's seed scope, not falsely passed.

**Stop at owner release-packet review. No commit, staging, push, deployment, publication, new public asset, migration, provider change, external posting or automation performed.**
