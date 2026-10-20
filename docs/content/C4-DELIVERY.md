# C4 delivery — complete under owner seed-content scope

19 October 2026. **C4 COMPLETE:** one source-verified BMSD 2026 news draft and the lean file-based posting/correction workflow prepared. This follows the owner's selected event-story scope in place of the original broad multi-game roundup. C3 remains complete under the revised seed-draft scope; its six approved texts are unchanged. C5/C6 not started.

Latest scope/evidence: revision-2 addendum below supersedes the earlier podium-only scope and international-qualification exclusions.

## Read the story

[SOUL win BMSD 2026 with 155 points](c4-review/N-ES-BMSD-2026.md), ID N-ES-BMSD-2026, revision 2. [Exact fingerprint and source manifest](c4-review/manifest.json). Existing route reservation: /news/esports/soul-win-bmsd-2026.

Story includes the verified winner, date, podium, top-three score breakdown, calculated gaps, event-calendar context and organizer's standings-adjustment caveat. Original English prose; Humanizer mark/rewrite/claim check applied. No invented quotes, match attendance, player performance narrative or media. No images copied/generated. No Research Paper Writing skill used.

## Primary verification

Sources actually read on 19 October 2026:

- [Champion announcement](https://www.instagram.com/p/Deop6D0zouX/): verified KRAFTON India Esports account, co-posted with Team SOUL. Original caption confirms champion. Post time element 18 October 2026 12:15:27 UTC, i.e. 17:45:27 IST. Caption is marked edited; this is the observed source publication time, not the match finishing time or an INFIRALS publication date.
- [Grand Finals standings](https://www.instagram.com/kraftonindiaesports/p/DeosFIRE6Of/): original caption plus visible official table. SOUL: 18 matches, 103 finishes + 52 position points = 155. GDR: 18, 83 + 58 = 141. 8BIT: 18, 89 + 51 = 140. Totals/gaps independently checked. Graphic warns negative-point adjustments may change the table.
- [Runners-up](https://www.instagram.com/kraftonindiaesports/p/Deoq-8BE19Q/): original organizer caption identifies Gladiators Esports and iQOO 8BIT. No names expanded from an unauthenticated fan comment.
- [KRAFTON event announcement](https://www.linkedin.com/posts/kraftoninc-india_kraftonforindia-gamingforindia-bgmi-activity-7485252349389643776-GtHg): official publisher post specifies 22 September–18 October 2026, 48 invited teams. These are calendar dates; exact match-start/end instants were not established, so eventStart/eventEnd remain null.

[Recorded claim/source evidence](evidence/c4/source-verification.json). Web fetch could not read Instagram; normal public browser pages succeeded without login, account modification or external posting. Social mirrors/media reports were discovery leads only. The older BMSD 2025 rulebook was excluded. Comments, prize amounts, awards, qualification places and purported on-site observations are not evidence for this story.

Facts-as-of: 19 October 2026 12:03 UTC / 17:33 IST. Re-open official standings/penalty notices immediately before a future release; do not present an old seed draft as newly reported news merely by changing its publication date.

## Workflow and queue

[C4 operations](C4-OPERATIONS.md) contains the brief → original-source check → original writing → private record → revision verification → separately authorized release sequence, one-row real queue, correction/update/withdrawal rules and a manual 5–10-hour budget boundary. No content quota or automation. Same-story corrections preserve ID/canonical and original publishedAt; significant released changes need visible corrections. No correction fabricated for this seed record.

Delegated factual/editorial verification is completed by Codex for this exact current revision, based on the four primary sources. This is recorded in the manifest, not as a fabricated human byline. Contributor/reviewer assignment remains TBD under the owner's instruction; final AI credit line and owner manual read can follow later. They are not added as blockers to this seed-preparation phase. Machine approval/release dates remain unset until an actual complete publication packet exists.

## Validation

- 64/64 relevant tests passed: preserved 61 checks plus three C4 groups covering exact guide-fingerprint preservation, primary-source mappings/podium arithmetic, draft privacy and failed naive publication.
- npm run typecheck passed. npm run lint passed with the existing unrelated scripts/import-profile-game-catalog.mjs:35 unused source warning, zero errors.
- Isolated npm run build -- --webpack with MEMBER_PROFILE_ISOLATED_TEST=yes and MEMBER_PROFILE_TEST_DIST=yes passed: 44 static pages in .next-profile-p4; existing .next and loopback dev process preserved.
- [54 development HTTP checks](evidence/c4/development-http.json) passed, including new news URL: empty HTML/RSC 404 + noindex, hidden Guide/News navigation, existing Blog canonicals/sitemap and old preview isolation.
- [60 isolated production checks](evidence/c4/production-http.json) passed, including new news URL and 132 client JS files without C3/C4 unique private-payload sentinels. Checker used loopback port 3002 and stopped its own server. Original port 3001 remains.
- Browser work in C4 read official primary posts and scoreboard. No public article rendering, full C5 reading/interaction pass or manual guide workflow test claimed. The owner deferred final manual reading. No extra real-content preview endpoint added.

## Changes and preservation

New: src/content/editorial/c4-news.ts; private c4-review packet/manifest; C4 operations/delivery/evidence; scripts/content-c4-review.mjs, scripts/check-content-c4-http.mjs; tests/content-c4.test.mjs.

Existing records.ts now includes the one news draft. C2 count assertions now check six guides plus one news record. C3 tests/exporter filter guides; shared Markdown formatter exported for reuse. C3 guide bodies, fingerprints, approval ledger and generated guide packets were not rewritten. C2 renderers/schema/policy/routes and the five C1 designs unchanged. PHASES current status updated.

Dirty baseline and [preservation comparison](evidence/c4/preservation.json) record non-C4 file hashes. No reset/clean, staging, commit, push, deployment, auth/DB/provider/email/CMS/tracking/backend change, automation, public port exposure, live streaming or external upload/posting.

## Boundary

There are now **six guides and one news story**, all private seed drafts; publicContent has zero articles and new public navigation remains hidden. Credits TBD; publishedAt=null, release=null. C4 complete for the agreed private seed-story/operations scope. C5 remains the next separately authorized phase; C6 and release remain separate.


## Revision 2 — full standings and international pathway

2026-10-19T12:26:37.670Z. Owner requested all 16 teams plus BMIC/PMGC context. Current private story is r2; exact fingerprint 1739261c91a9f7c14e91d3e6c0bab920be9e7ee7a93fc4e43a4310a22698a389. [Updated review](c4-review/N-ES-BMSD-2026.md).

- Original KRAFTON scoreboard re-read directly: all 16 rows, total/finish/position points, Chicken Dinners and six-team BMIC qualification bracket transcribed. Organizer codes retained below the podium. OR 123 versus V1BA 122 explains the one-point cutoff.
- BMIC section: six BMSD qualifiers, 30 October–1 November in Mumbai, based on official standings and existing KRAFTON event announcement. Six BMIC places are not six PMGC places.
- [SOUL official team post](https://www.instagram.com/soulesportsofficial/p/DeoscvnuFQd/) confirms PMGC **Gauntlet** participation. [Level Infinite publisher release](https://press.levelinfinite.com/ar-AR/S2G-ESPORTS-TAKE-THE-2026-PUBG-MOBILE-WORLD-CUP-TROPHY-IN-NAILBITING-F) confirms PMGC 2026 host country Türkiye. No direct Grand Finals berth, unverified exact PMGC dates/venue or slot-cascade predictions claimed.
- [Revision-2 claim/source data](evidence/c4/revision-2-verification.json); previous fingerprint baseline retained. Original six guide fingerprints still match owner approval. Copy revised using Humanizer; credits TBD, article private, publishedAt/release null.

Revision-2 validation: 28 focused C2/C3/C4 checks passed, including every score sum, 16 sequential rows, exactly six BMIC qualifiers, Chicken Dinner total and precise PMGC-stage wording. Typecheck and scoped lint both passed for revision 2. Earlier full build/HTTP evidence above belongs to revision 1; no fresh build/browser layout pass is claimed for this text/table update. No C5, release, provider or external-posting action.

