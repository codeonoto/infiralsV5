# Historical pre-release pending list — 20 October 2026

This snapshot is superseded by [the authorized release record](RELEASE-20261020.md). It records what was pending before the owner authorized completion; it is not the current launch status.

Scope: Guides, News, Blog, shared article reactions/sharing, recent navigation/footer changes. This is a local read-only release audit and implementation handoff, not permission to publish, apply hosted migrations, commit, push or deploy.

## Completed in this update

- Shared article actions: feedback left, sharing right, soft-edged divider; single-column on narrow screens.
- Removed the horizontal line below Yes/No. Controls use the page's filled primary pill palette, with circular icon inset, pressed state and keyboard focus.
- Copy link, LinkedIn and X sharing available on canonical Guide/News/Blog articles. Review/account/external/query-string paths cannot become share URLs. No third-party requests until a reader follows a share link.
- Removed the lower Blog author biography and its contents link; header byline remains.
- Blog topic chips have explicit wrapping gaps. Clear filters is right-aligned.
- Blog article-type and sort controls use the same Radix Select primitives, menu styles, topic tokens and check indicator as Guides. Existing search/topic/type/sort and clear/focus behaviour preserved.
- Website messages continue through the shared toast component.

## Current evidence

- Current registry audit: six guides and one news story are draft; all seven have publishedAt null, approval null, release null and no release-bound contributors. Public registry paths: 0.
- Local byline assignments exist separately. They must be connected to final consented publication records; this does not require inventing or reassigning names.
- Covers/illustrations/organizer graphics are served through development-only asset routes and reader overlays. Registry media arrays are still empty. A plain production deployment will not publish these articles or serve those private illustration URLs.
- Feedback migration was applied only to the durable loopback database. Hosted provisioning/configuration was not performed.
- At the read-only audit snapshot, the checkout was detached HEAD with 775 Git status entries including existing unrelated profile/account work and deletions. That number is all worktree status entries, not this update's change count. Do not stage the whole tree.
- Public privacy copy has no anonymous article-feedback disclosure yet.
- C6 preparation packet exists and is complete for its older candidate. Its inventory/hashes precede the new article artwork, Blog redesign, shared footer and feedback migration; refresh it for this candidate.
- Local browser automation is disabled in Work settings. Recent desktop/mobile visual acceptance, real dropdown keyboard smoke, clipboard UI/toast placement and the reported multi-tab refresh reproduction are unverified.

## Before a public release

| Work | Next concrete step | Boundary |
| --- | --- | --- |
| Final UI acceptance | Review desktop/mobile filter gaps, menus/keyboard, actions row, primary colours, sharing/toasts, footer height/fonts; reproduce manual refresh across two tabs | Current source/HTTP/render checks do not substitute for this browser pass |
| Publication records | Select exact articles for release; bind assigned bylines and consent, final AI-assistance/evidence wording, exact-revision approvals and truthful date/release fields | Six guide text approvals from earlier phases exist; final changed release records still need exact binding |
| Sources and evidence | Refresh BMSD official result/penalty/qualification notices and resolve changes; preserve documentation-only limits for unperformed guide workflows | Owner-deferred manual tests remain deferred for seed preparation; never mark them passed |
| Public artwork | Prepare optimized public exports, approved attribution/rights/permission fields and final media references | Do not enable development/review artwork endpoints on production |
| Production feedback | Provision/apply reviewed SQL migration using the intended hosted DB, restricted writer login, stable private secret, canonical origin and verified TLS; validate guest save/change/remove/rate limits there | Separate hosted apply authorization; keep counts private |
| Feedback privacy text | Add accurate guest-cookie purpose/lifetime, stored hashed-vote data and removal/retention wording to public privacy documentation | Describe actual behaviour without claiming one-person deduplication |
| Git/release candidate | Reconcile the verified current production source with a clean candidate/branch, preserve unrelated dirty work, refresh candidate hashes/diff and run checks on that exact candidate | Current detached HEAD is not proof of production parity |
| Preview and production | On authorization, deploy a protected preview, verify responsive output, SEO/canonicals/sitemap, public article eligibility and media/API flow, identify rollback, then release the reviewed artifact | No Git write, hosted apply or deployment occurred in this update |

Source references: C6-DELIVERY.md, ARTICLE-FEEDBACK.md, current policy/registry/editorial records, private artwork maps and latest local source changes. Old C6 “no migration needed” instructions apply to its foundation-only candidate; the new feedback feature adds a separate database apply step.

## Validation of this UI update

107 focused/content regression tests passed (60 article/theme/feedback/sharing checks plus 47 foundation/phase/library/navigation checks). Scoped ESLint, TypeScript and isolated webpack production build passed. Local HTTP confirmed shared actions on Guide, News and Blog, no lower Blog bio, and custom Blog combobox triggers. These are source/render/HTTP checks; browser visual/keyboard acceptance remains pending because local browser use is disabled.
