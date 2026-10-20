# Content schema aur editorial workflow — C0 contract

19 October 2026. Documentation model only; no TypeScript/schema/backend/CMS implemented. [Route registry](C0-BLUEPRINT.md), [briefs](C0-GUIDE-BRIEFS.md). Repository-managed files are first-release storage; precise file format/module choice C2 mein installed Next.js docs aur repo conventions ke baad. Internal review/evidence fields must not be blindly serialized to public pages or client bundles.

## Shared record

| Field | Contract |
| --- | --- |
| id, revision | Immutable globally unique ID; increment revision for editorial changes. Approval binds to an exact revision/content fingerprint. |
| type, format | type `guide` or `news`; news format `story` or `weekly-roundup`; guide format `how-to` or `checklist`. |
| topic, desk | Guide topic required: minecraft/creator/esports; news desk required from same allowed keys. Other field absent; no implicit topic inference from title. |
| slug, canonicalPath | Exact path from registry, unique across all states/aliases. No arbitrary externally supplied canonical. |
| language, audience, region | English `en`; beginner intent and India-first context; global applicability/region limitations stated where relevant. |
| title, summary, body | Accurate original English title/summary; nonempty structured blocks and stable heading IDs. No filler stories. |
| contributors | Actual display name, role (writer/researcher/tester/editor), optional consented public profile; internal identity/evidence reference. No arbitrary default founder byline. Codex assistance recorded honestly; not a fictional human author or first-hand tester. Public AI-assistance wording needs owner decision. |
| state | draft, review, approved, published, correction, withdrawn. Unpublished approval is not public release. |
| createdAt, reviewedAt, approvedAt | Actual internal ISO timestamps with timezone when actions occur; null before action. C0 doc date is not an article date. |
| publishedAt, updatedAt | publishedAt null until actual authorized publication, immutable thereafter; updatedAt actual substantive public revision, not build time. Render dates from fields. No future timestamp to simulate release. |
| approval | Exact revision/fingerprint, actor's actual identity/role, editorial decision, actual timestamp and record pointer. Guide requires owner; news may use delegated Codex verification in future agreed workflow. |
| sources | Each: ID, exact title/URL, publisher, source published/updated date if available, actual accessedAt, supported claims/sections, primary/secondary label, verification notes. Unknown source date null, never guessed. |
| media | Local asset/ref, alt text (empty only if decorative), creator/rights/license/permission, caption, actual capture date, redaction status, evidence ID where applicable. No source-site screenshot assumed reusable. |
| relatedIds, community | Ordered related IDs; optional relevant community URL/label, relevance and last checked date. Published-only link resolution; no dead draft links. |
| evidence | Claim/step → actual procedure, environment/OS/hardware/software versions, tester identity, performedAt, result, artifact ref, limitations. Status tested/documentation-only/owner-evidence-needed/not-applicable. No boolean tested hiding scope. |
| testedVersions, lastVerifiedAt, reviewTrigger | Exact versions actually checked, real verification time and trigger such as software change/rule change. Unavailable setup stays null/pending. Manual queue, no scheduler. |
| corrections, revisionHistory | Actual change date, before/after factual issue, reason, source refs, responsible contributor/reviewer and old/new revision. Public note for material corrections; internal private details excluded. |
| seo | Derived canonical, truthful description, permitted image and public author/date fields; do not invent structured-data credentials. C2/C5 verify applicable official guidance. |

Block vocabulary proposal: paragraph, heading, ordered/unordered list, step, code (language + copyable text), image, callout, table, source reference and related reading. Sanitize links/content; no executable arbitrary HTML from an article. Code samples clearly examples unless actually tested. Public projection omits private logs, names without consent, owner review notes, tokens and unpublished content.

## Type-specific fields and publish gates

Guides: prerequisites, reader outcome, scoped steps, troubleshooting, version-dependent claim map, evidence limitations and owner approval for exact revision. Actual tests wherever feasible; unavailable branches explicitly documentation-based and owner-reviewed. A screenshot does not prove the whole procedure.

News: event/change name, region, event dates separate from publication date, original timezone + IST where useful, status announced/ongoing/completed/postponed/cancelled where supported, `factsAsOf`, exact primary announcements/results and uncertainty notes. Roundup adds real period start/end and per-event game/organizer/results/source rows. Scores, placements, winners and prize/eligibility claims require direct official evidence. No sources or no useful verified material means no roundup, not a placeholder.

Publication validation must reject: missing real contributor; missing required approval/evidence disclosure; duplicate ID/path; wrong topic/desk; empty body; invalid source links/attribution; fabricated dates; news without factsAsOf/primary factual support; material unsupported claim; media without rights/alt treatment; self/duplicate/unresolvable related IDs. Related records may be unpublished in internal planning but must be filtered from public output. Later route tests must verify draft exclusion from HTML/RSC, metadata, generated params, search data and sitemap, not just listing cards.

## Draft → review → approval → publication

1. **Draft:** owner brief or explicitly requested Codex research; reserve ID/path, collect primary sources and evidence gaps. No production route, listing, search, sitemap, related-card or metadata exposure. No team editor or public preview built; review via repository docs/files.
2. **Review:** Codex performs source/claim, originality, date, media-rights, link and evidence checks. Owner supplies missing hardware/contributor evidence. Failed checks return to draft; state change alone is no proof.
3. **Approved:** owner approves each guide's exact revision. Future news delegated approval requires completed verification and recorded Codex decision under agreed workflow; sensitive/disputed/unresolved claims return to owner. Substantive edits invalidate approval and repeat review. Record editorial approval separately from release authorization.
4. **Publication:** only an explicitly authorized release can expose approved records. Actual publication timestamps recorded at that event; published registry drives routes/listings/search/related/metadata/sitemap consistently. Do not use a draft's timestamp as release date. No publication/deploy authorized in C0.
5. **Maintenance/correction:** new information is checked on demand/manual weekly routine. Keep original public revision while correction candidate is privately reviewed, unless unsafe/materially wrong enough to withdraw. Correction candidate inherits no approval automatically. Guide substantive revisions require owner approval again; verified news uses delegated editorial gate. Release still separately authorized.
6. **Corrected publication:** update same canonical/ID, retain original publishedAt, set real updatedAt, show clear material correction note (what changed/when/why), retain internal history and sources. Typo-only change can be logged internally without a misleading fresh news timestamp. Corrected scores/event cancellations must be visibly labelled; never silently overwrite a material error.
7. **Withdrawal:** record reason/actor/time, remove body from public registry/search/related/sitemap; later choose explicit 410 withdrawal notice for formerly published URL, with safe public explanation. Never-published/unknown URLs return 404. No redirect to unrelated story. Runtime behavior is a C2/C5 contract to implement/test, not current functionality.

## Lightweight operation, within 5–10 hours/week

One file-based editorial queue: ID/path, brief owner, actual contributor, revision/state, source/evidence gaps, approval pointer, actual effort, next manual review trigger and release inclusion. No new CMS/team tool, DB, external service, tracking or automation. Prioritize corrections and useful guide work; roundup only with relevant official results. Record effort for first two pilots before setting throughput. Weekly roundup describes coverage format, not a promised automatic weekly post.

Owner sources: verify exact linked claims even when brief is trusted; flag missing/context-conflicting evidence. On-demand research: only when asked in scoped future work; use official results/announcements first, secondary sources for context, resolve conflicts with primary correction/version. Distinguish announcement/event/publication times; summarize originally and avoid reproducing full patch notes. Final freshness check close to authorized release; stale drafts return to review. External distribution can be drafted separately but never sent without authorization.
