# P1 revised profile requirements

Current status, 14 October 2026: **P1 COMPLETE and owner UI approved.** Final maximum-content checks passed. See [final approval record](P1-FINAL-APPROVAL-20261014.md). Earlier pending approval/status descriptions below are historical; P2 remains unstarted.

14 October 2026 visitor amendment: owner explicitly removed the visitor footer, including unavailable views. Development review controls move into a bottom-left overlay; visitor action buttons use compact profile controls. Download is a future-feature tooltip only. Desktop Overview fits available viewport height; mobile remains a readable vertically stacked layout. This supersedes the earlier visitor SiteFooter requirement below.

14 October 2026 amendment: birthday wishes is an opt-in Notifications preference with separate Save/Cancel, outside Public profile Save. Public profile has no birthday toggle. See [current delivery](P1-CLOSURE-20261014.md). Implementation closure items addressed; final owner visual sign-off pending.

13 October 2026 (Asia/Calcutta). Authority: owner's completed profile reconciliation Q&A. This document supersedes conflicting product requirements in README, UX-SPEC, BACKEND-CONTRACT, P1-CONTRACT, CODEX-HANDOFF and historical design/audit entries. Retain their server ownership, validation, concurrency, media safety and privacy principles where compatible. Historical immutable username, banner/cover, separate manual status, explicit Publish/Unpublish, private-by-default optional-section audience controls and split editor layout are not the current selected product.

Status: core requirements agreed; revised local owner/visitor fixture and exact v2 engineering contract implemented. See P1-RECONCILIATION-IMPLEMENTATION.md for current evidence. Final owner visual review is pending; the checklist below records current delivered scope and remaining approval. This is not a completed P1, implemented service, migration or authorization for P2–P7. The earlier closed provisional study is historical.

## Identity and username

| Field | Final product rule | Visitor exposure |
| --- | --- | --- |
| Username | Globally unique, 3–24 lowercase letters/numbers/underscore; first character letter/number. One successful rename per 90 elapsed days. | Current @username and /u/[username] identifier |
| Display name | Required, trimmed 1–60 Unicode code points; Unicode/spaces and duplicate names allowed. Prefill from username at first setup. | Primary member name throughout Overview/friend presentation |
| First name / Last name | Optional, maximum 60 characters each | Owner-only |
| DOB | Required valid date, no future dates; corrections through account support | Owner-only, never in visitor DTO/logs/metadata |
| Bio | Optional plain text, maximum 100 words and 500 Unicode code points | Saved Overview content |
| Pronouns | Optional; retain current allowlisted choices and Prefer not to say | Saved public content when set |
| Location | Optional plain text, maximum 80 characters | Saved public content when set |

Username rename updates the canonical username used by username-based login and the visitor URL in one authenticated operation. Old login names and old profile URLs stop resolving to that member; no redirects/aliases. Reserve old names permanently to the original owner; that owner may reclaim one after cooldown. No duplicate account/profile username sources. Never use the mutable username as the underlying owner/friend/asset identity. Preserve stable internal member IDs, existing sessions and email login. Do not automatically fall back to stale signup metadata for the canonical username.

Existing private account_profiles/onboarding stays intact until a reviewed additive migration defines safe canonical rename/reservation/cooldown handling. Do not rerun the onboarding migration or grant broad direct writes.

## Appearance and media

- Keep current ProfileGlassCard design, theme, typography and approved responsive conventions. No banner/cover or separate status-message editor.
- Square avatar: JPG/PNG/WebP input up to 10 MB, optimized 512×512 output. Use available Google/Discord photo initially; otherwise Display name initials. Custom upload/replace/remove supported. Explicit removal means initials, not automatic provider-photo restoration.
- Character: supplied gallery or custom PNG/WebP up to 15 MB; transparency allowed. Default No character. Custom uploads need decoded validation and normalization, not only MIME/size checks.
- Two validated hex gradient colours and Light/Dark mode; no arbitrary CSS/HTML. Character, colours and mode enter the shared profile draft.
- Preserve saved images until replacement validates and Save succeeds. Track staging and cleanup; do not expose raw storage keys or private media. Provider image ingestion must be server-controlled, not an arbitrary remote-URL fetch.
- Browser input limits do not replace server decode, dimensions/pixel limits, metadata removal, moderation and storage checks. Exact processing budgets are engineering prerequisites, not invented guarantees.

## Owner editor, saves and library

- Public profile section owns one global Save profile button and Cancel. Identity/photo, social/gaming details, character, gradient/theme, favourite display slots/order and Spotify selection share one draft and save boundary.
- Add Spotify music editor within Public profile. Remove competing per-card commits for these profile fields. Connect/verify and disconnect are separately authenticated operations; their server-owned proof must not be forgeable as profile input. Cancelling profile edits does not pretend to undo external consent. Revalidate connection identity on Save.
- Owner Overview renders live profile draft preview. Visitors render only successful saved profile content. Internal dashboard section switches preserve the draft; Cancel restores saved profile; dashboard exit shows Stay/Discard, reload/tab close gets a best-effort warning. Reload loads saved data; never persist DOB/private drafts in browser storage.
- Save validates all submitted profile fields and commits atomically. Failures retain the draft and last public version. Revision conflicts offer review/reload, never silent overwrite. Disable Save while unchanged or submitting; announce result without surprising focus.
- My Games is separately saved. Start real libraries empty; no fixture seeds in product accounts. Retain add/edit/remove, Favorites, Story/FPS classification/filter/sort/pagination and manual hours/completion/rank/status. Aggregate stats derive from the saved library.
- Public profile selects at most six unique existing library games as displayed favourites, with pointer/keyboard order controls. Library deletions remove corresponding slots and cannot be undone by saving a stale profile draft. Keep current Favorites-based chooser. Statistical values remain visibly self-reported until actual sync exists.
- Username rename, security actions and notification preference saves stay outside global Save profile.

## Connections and verification

Social providers: YouTube, Instagram, X, GitHub, Discord, LinkedIn, Website, Twitch, Kick. Maximum nine, one per provider. Gaming providers: Riot, Steam, Epic, Xbox, PlayStation. Maximum five, one per provider.

Manual entries hold bounded display handle/name and validated profile URL. Platform links must match the supported platform/profile path; Website accepts validated HTTPS URLs. No user-supplied embeds or fetched HTML. Exact per-platform path/length rules must replace the historical allowlist in the revised engineering contract.

Offer ownership verification where official provider access is supported and configured. Green icon means connected account ownership, not real-world identity, provider endorsement or verified stats. Stable provider account ID must match the shown link; arbitrary typed links must not inherit an unrelated login's badge. Editing verified identity invalidates proof. Failed/unavailable verification gives no badge.

Disconnect removes proof, retaining manual details; remove deletes the profile entry. Neither removes a sign-in identity. One external account can be verified on only one INFIRALS member; conflicts fail without merging accounts. Server owns proof/tokens/revocation, never public DTO/client-assigned flags. Follow the [practical rollout research](P1-PROVIDER-FEASIBILITY.md); provider support/app approvals are not assumed. OAuth configuration and paid access remain separately gated.

## Spotify

Optional one Spotify track or playlist reference, edited within Public profile and saved with the global profile action. Visitor and owner saved view use the same selection. Use official visible Spotify player and Open in Spotify fallback; playback begins through visitor interaction. No guaranteed full tracks or autoplay. No visitor access to the owner's Spotify tokens. Custom full streaming and account-connected playlist picker are deferred. Current local audio uploads/sample tracks are not the selected first-release music service.

## Visitor Overview

- /u/[username] is available to signed-out visitors and signed-in members after the first successful required profile Save. No separate Publish/Unpublish action. Explain on first Save that public Overview content becomes accessible; private fields stay private.
- Show saved Overview composition: Display name/@username/photo, Bio, character/theme/gradient, social/gaming connections, favourite cards, Spotify, actual library Stats/Game activities. Website XP card is Coming soon until real service exists; never show invented rewards/tasks as earned.
- First/Last name, DOB, email/consent/login methods, tokens, account controls, coins/billing and friends/groups are excluded from visitor responses. Public content uses an explicit safe projection; owner DTOs are never passed to visitors. Unknown/uninitialized/unavailable profiles return unavailable/404; data outages remain distinct failures.
- Omit both owner sidebars and utility controls. Reuse homepage navbar with profile-route-only theme/background/transparency adaptation and readable text. Reuse shared root SiteFooter; no duplicate or newly invented footer.
- Share profile copies/shares the current canonical saved URL with fallback when unsupported. No speculative URL before first save.
- Add friend: signed-out click leads to login then returns for explicit send; logged-in nonfriend can send; outgoing pending has Request sent/Cancel; incoming has Accept/Decline; friends/self hide Add friend. Respect blocks and duplicate request races server-side.
- Preserve conservative noindex/sitemap exclusion for initial release. No section visibility/order UI is currently selected; public content follows the fixed Overview composition.

## Friends and deferred services

- Real accepted friendship, request/cancel/accept/decline, private owner contact groups and blocking are first-release scope. Groups contain accepted friends only; no shared group chat/invitations. Right rail uses accepted friends and pending requests.
- Block removes friendship/requests, prevents future requests/messages and denies the blocked authenticated member's profile access. Public signed-out availability means blocking cannot prevent logged-out viewing; do not promise otherwise.
- Preserve existing real sign-in/password workflows. Notifications may save preferences; actual delivery, additional account/security/session services, XP earning/perks, chat, 2FA, coins/top-up/redeem/billing remain later. No fake service success.
- DOB birthday wishes opt-in; age thresholds and age assurance remain TBD for affected features/events. Do not treat declared DOB as verified age. Support-based DOB correction is the selected first mechanism; admin tooling later.

## P1 completion checklist after Q&A

| Item | Current result |
| --- | --- |
| Product decisions | Agreed and consolidated; Q&A record preserved |
| Names/DOB | Required Display name, private optional First/Last name, required/private DOB and locked correction design delivered |
| Username | 90-day local rename/reserved-name design delivered; actual login/database rename is later backend work |
| Shared profile draft/save | One Save/Cancel, live owner preview, saved visitor snapshot, dirty validation and exit warning delivered |
| Connections | Twitch/Kick and manual edits; unavailable/pending/green verified example/collision/revoked/disconnect designs delivered; no live proof claimed |
| Defaults/media | Empty library/No character, photo removal to initials and normalized transparent custom art delivered; provider import remains a server prerequisite |
| Spotify | Editor/global save, canonical reference, official visible player and fallback delivered; full playback availability delegated to Spotify |
| Visitor design | Saved anonymous/member Overview with shared adapted navbar/footer, no rails, Add friend/Share and request/block review states delivered |
| Friends/groups/blocking | Local request/accept/cancel/decline, accepted-friend private groups, block cleanup and Unblock designs delivered; real services later |
| Deferred services | XP/Progress and chat Coming soon; no seeded real-account game/XP statistics |
| Exact contract | P1-CONTRACT-V2 defines field/DTO/request/error, rename/projection/library/friend/group/block/media/proof rules; v1 historical |
| Validation | Build/TypeScript, 29 focused tests, lint, 1440 desktop/768 fine-pointer/320 mobile checks and saved-state/privacy/request evidence recorded |
| Owner review | Final current owner/visitor visual approval pending |

See P1-RECONCILIATION-IMPLEMENTATION.md for concrete evidence, limitations and screenshots. No code/UI evidence proves live persistence, permissions, auth/provider ownership or real member request delivery. Those remain authorized later-phase work. P1 must not be marked fully approved or advance P2 automatically before final owner review.


## 14 October 2026 owner amendment: DOB help and regional location

DOB remains required/private. Replace the inline purpose paragraph with an information icon beside the required marker, using the profile tooltip theme and hover/click/keyboard/touch access to the same explanation/privacy link. Location remains optional but is selection-only: searchable city/state/country suggestions replace typed text with a canonical label. Bhopal resolves to Bhopal, Madhya Pradesh, India; MP resolves to Madhya Pradesh, India. Never save arbitrary street-address text. New Save validation must apply in both API and database; preserve existing owner data without automatic rewrite. No deployment/public launch follows from this amendment.
