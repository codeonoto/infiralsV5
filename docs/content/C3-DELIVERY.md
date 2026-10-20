# C3 delivery — private drafts for owner review

19 October 2026. C2 foundation owner-reviewed/accepted per the current request. **C3 COMPLETE under revised owner seed-draft scope; manual checks owner-deferred, credits TBD.** Owner has now approved all six delivered revision-2 editorial texts; exact fingerprints are recorded in [owner approval](C3-OWNER-APPROVAL.md). Contributor/disclosure/evidence gates remain pending. All six remain private drafts with publishedAt/release unset. C4+ has not started.

## Owner review queue

| Guide | Exact revision packet | Evidence still pending | Approval |
| --- | --- | --- | --- |
| G-MC-01 — Java SMP setup (pilot) | [Review r2](c3-review/G-MC-01.md) | EULA/operator decision, exact Paper/client build, local join/whitelist denial and real-world restore | Text approved; acceptance pending |
| G-CR-01 — OBS recording (pilot) | [Review r2](c3-review/G-CR-01.md) | OS/GPU/mic/operator context, isolated capture, listening/playback/remux evidence | Text approved; acceptance pending |
| G-MC-02 — Paper plugins | [Review r2](c3-review/G-MC-02.md) | Exact compatible LuckPerms release, ordinary-player action, benign failure and rollback | Text approved; acceptance pending |
| G-CR-02 — YouTube video/thumbnail | [Review r2](c3-review/G-CR-02.md) | Owned footage/rights, editor/version, real edit/export/playback and permitted thumbnail | Text approved; acceptance pending |
| G-ES-01 — Tournament entry | [Review r2](c3-review/G-ES-01.md) | Owner-selected current competition/stage/region, captain walkthrough and client timing; penalty conflict unresolved for affected accounts | Text approved; acceptance pending |
| G-ES-02 — Team practice | [Review r2](c3-review/G-ES-02.md) | Owner game/team choice and consent, actual session/build/review evidence | Text approved; acceptance pending |

Each packet and [manifest](c3-review/manifest.json) contains the full SHA-256 editorial fingerprint from the existing C2 contentFingerprint function. Owner decisions must name guide ID, revision and that exact fingerprint. A later substantive change needs a fresh decision. Review does not authorize release, publication or deployment. No guide or batch is marked complete.

Owner requested contributor assignment **TBD** until a team meeting. Review packets say TBD; contributor arrays remain empty so a placeholder cannot become a real byline. Attribution and AI-assistance wording flags remain false. Proposed wording awaits approval: “Prepared with AI assistance; reviewed by [confirmed contributor].” No reviewer is credited before an actual review and consent.

## What changed

- Existing six IDs, canonical paths, C2 schema, renderers, publication projections and navigation gates retained. No new route or preview endpoint. No changes to the five C1 designs, shared header/footer, auth, DB or provider behavior.
- Two pilots prepared first in c3-pilots.ts. Remaining four in c3-guides.ts after the pilot effort/estimate note. Shared typed helper constructs structured steps, code, tables, troubleshooting, prerequisites, primary sources, disclosures and valid paired related IDs.
- Original English instructional prose; Humanizer mark/rewrite/claim-check applied. Removed staged openers, generic closers, unsupported quality/growth promises and first-hand claims. Necessary evidence disclosures retained. Research Paper Writing not applied.
- No procedural screenshots or new media, no copied vendor assets, no image generation. media=[] and heroId=null. mediaCleared=true covers the absence of included media, not permission for future assets. Original blank entry/session sheets are code blocks, not fabricated completed records. Community links omitted because current channel relevance was not checked.
- Every guide stays draft with checks.claimsSupported=false until the final claim/evidence scope is accepted. No fictional author, date of publication, benchmark, result or test claim.

## Research and versions

[Source ledger](C3-SOURCES.md) and per-guide typed source records capture exact successfully read official URLs, actual access date, supported stable anchors and policy/version limits. C0 links were not treated as verified. Source publication timestamps remain null when no exact timestamp was established; displayed date-only information is retained in notes.

Paper docs currently pair 26.1+ with Java 25, and 1.20–1.21.11 with Java 21. No Paper binary was selected/tested. Local Java query reports 26.0.1+8-34; OBS executable metadata reports 32.2.2, without claiming either as the newest release. Exact plugin/editor/game builds remain pending. VALORANT 12.10 is the official source version for the custom-replay pre-game option, not an installed/current client claim. YouTube eligibility/thumbnail/audience limits are scoped to the retrieved help pages; no older thumbnail numeric limits were copied from memory.

Riot's newer joining page and older team-management page differ in account-penalty duration wording. Draft flags the conflict, avoids a fixed cooldown and requires current client/support resolution. No current tournament opening/deadline/player eligibility is asserted. No news/roundup reporting performed.

## Testing and effort

[Testing/evidence checklist](C3-TESTING.md), [disposable results](evidence/c3/disposable-checks.json), [pilot effort and estimates](C3-EFFORT.md).

The only disposable procedure run was a two-file synthetic copy/backup/restore hash comparison. This is not a Minecraft world test. Independent UTC-to-IST example arithmetic passed. No Minecraft/OBS/editor workflow, mic listening or team session is claimed tested. Owner says software/client access exists; details and physical/operator evidence remain pending. No software installed, EULA accepted or personal settings inspected/changed.

Pilot research/writing observed interval: 172 seconds, with shared work and no fabricated per-guide split. Remaining-four research/writing interval and final effort checkpoint are in the effort note. Owner text approval has now been received; actual owner review duration was not measured. Estimates are uncertain work allowances, not calendar promises or a throughput commitment.

## Local validation

| Check | Result and limit |
| --- | --- |
| C3 + preserved C2/C1/library/request/tone tests | 61/61 passed. New tests cover actual draft scope, source-anchor/related integrity, closed publication state, placeholder rejection and exact-review fingerprints. Module/SSR/handler evidence; no game test. |
| npm run typecheck | Passed; final isolated build also runs TypeScript. |
| npm run lint | Passed with one existing unrelated unused source warning in scripts/import-profile-game-catalog.mjs:35. |
| Isolated webpack production build | Passed, 44 static pages, .next-profile-p4. Final build follows the loopback-before-start correction. Existing .next and dev process preserved. |
| node scripts/check-content-c3-http.mjs | 52 development checks passed: private/dormant/unknown routes return empty HTML/RSC 404 + noindex; legacy Blog and local previews preserved. [Evidence](evidence/c3/development-http.json) |
| node scripts/check-content-c3-http.mjs --production | 58 checks passed against temporary loopback port 3002: empty denied HTML/RSC, sitemap/canonical/nav exclusion, old Blog preserved, unique C3 IDs/summaries/body sentinels absent from all scanned client JS. [Evidence](evidence/c3/production-http.json). Checker stopped its own server. |
| Browser | Existing Blog renders; desktop Discover has Blogs/About us/Our Team; 390px mobile menu retains BLOGS/ABOUT US/CAREER and has no Guides/News links. Closed menu settles to zero dialogs; viewport override reset. [Observations](evidence/c3/browser-checks.json). |
| C3 article rendering | No public article rendered, by design. Initial direct empty draft URL produced browser ERR_BLOCKED_BY_CLIENT; no HTTP/visual inference from that error. Actual denial is established by HTTP checks. Real-content full desktop/mobile reading acceptance remains pending. |

Initial production scan matched the title “Set up your first Java SMP server” inside the existing C1 dev-preview JS chunk. Inspection confirmed the approved brief already has that same title. C1 was preserved. Final client scan uses unique C3 IDs, summaries and body text; public response checks still include titles. This false positive was a checker issue, not evidence that a C3 body was public. No failed run is represented as a passing run.

## Preservation and stop point

Dirty baseline saved before edits. 335 pre-existing files matched their saved SHA-256 values, with zero unexpected content changes. [Hash comparison](evidence/c3/preservation.json) verifies pre-existing non-C3 dirty/recovery files against the baseline, excluding only the intentionally changed records.ts and PHASES.md. No reset/clean, staging, commit, push, deployment, public exposure, live streaming, external upload/posting, request backend, auth/DB/migration, email/mailbox, CMS, tracking, automation or provider change performed.

**Owner editorial text approval received for all six exact revisions.** Remaining contributor/disclosure/evidence decisions are pending; stop at this acceptance gate. C3 is not accepted/complete; C4+ remains unauthorized. Editorial approval and publication authorization remain separate.



## C3 closure under revised owner scope

Recorded 2026-10-19T11:59:34.114Z. Owner explicitly accepted the six approved seed drafts as C3 complete, requested contributor/reviewer credits remain TBD, and deferred manual article/workflow checks until after the phases. This supersedes earlier C3 acceptance-pending wording.

C3 COMPLETE for seed-draft preparation and owner editorial approval. Manual workflow testing is OWNER-DEFERRED, not tested/passed. Contributor identities/consent and final AI credit wording remain TBD for later completion. Existing automated results retain their actual scope. All six articles remain private drafts; publishedAt and release remain null. This closure neither authorizes publication/deployment nor begins C4. Future new posts retain source verification and appropriate evidence requirements.

C4 topic supplied by owner: BMSD 2026 / BGMI Showdown, with an owner-reported Soul win and event described as yesterday. These are an unverified brief, not confirmed news facts. Exact event identity, result and event date must be checked against official sources during separately scoped C4 work.
