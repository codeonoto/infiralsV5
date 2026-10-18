# P1 reconciliation implementation and review

Current status, 14 October 2026: **P1 COMPLETE and owner UI approved.** Final maximum-content checks passed. See [final approval record](P1-FINAL-APPROVAL-20261014.md). Earlier pending approval/status descriptions below are historical; P2 remains unstarted.

14 October 2026: [P1 closure](P1-CLOSURE-20261014.md) records remaining fixes and fresh checks. Earlier birthday-control and editor-only badge descriptions below are historical.

13 October 2026. Owner authorized implementation of the completed Q&A. Scope: development-only /dev/profile-design, local owner/visitor interactions, shared route-scoped chrome reuse and exact v2 engineering contract. No migrations, storage writes, provider configuration, public-account enablement or deployment.

## Delivered

- Required Display name distinct from username; optional private First/Last name; required valid/private DOB, locked after first local Save with support correction state and opt-in birthday wishes.
- Username local design uses 90 elapsed days, displays reserved previous names and keeps Display name independent. Actual login/canonical database rename/reservation/reclaim are specified in v2, not implemented by the fixture.
- One Save profile/Cancel in Public profile controls identity/photo, connections, character/theme/gradient, favourite slots and Spotify. Owner Overview reads live drafts; visitor view reads the saved snapshot. Internal navigation retains drafts, exit/reload warnings are installed, no private draft browser-storage persistence. DOB and Spotify invalid values reject local Save; Save error/revision conflict/expired session review modes preserve draft/snapshot.
- Empty library/favourites, No character default, photo removal to initials, normalized custom transparent artwork that survives local visitor navigation. Existing square avatar processing remains 512×512. Provider photo import is a future server operation; the design fixture does not read real auth identities.
- Twitch/Kick provider options, strict platform URL validation and draft-only connection edits. Verify opens truthful unconfigured state; explicit example state selector demonstrates pending/green verified/collision/revoked/unavailable without granting actual proof. Verification and public-connection removal do not affect login identities.
- Spotify track/playlist editor within Public profile, canonical reference validation, user-loaded visible official Embed and Open in Spotify fallback. Removed local/sample audio from active profile Overview. Spotify rendered a Preview experience during this check; no full-song playback guarantee.
- Saved visitor Overview with themed homepage SiteHeader/shared SiteFooter, no owner rails, private names/DOB absent, Add friend/Share and signed-out/nonfriend/outgoing/incoming/friends/self/blocked review states. Initial visit is available only after local Save. /u/[username] remains a future route; Share explicitly identifies its copied URL as planned.
- Local Socials request/send/cancel/accept/decline and accepted-friend grouping; block removes friendships/requests/group memberships, Blocked users supports Unblock. Right rail pending-request count and chat Coming soon. Local fixture review requests do not contact real members.
- XP/Progress Coming soon; manual saved-library stats and six favourite slots; deleting games prunes draft slots and visitor projection. Other deferred services remain truthful.
- P1-CONTRACT-V2.md replaces exact field/DTO/request/error requirements and defines additive canonical rename, projection, library, friendship/group/block and connection proof boundaries for later phases.

## Verification

- TypeScript passed; production build passed. ESLint passed with the pre-existing unused-source warning in scripts/import-profile-game-catalog.mjs. Final commands are recorded in PHASE-LOG.
- 29 focused tests passed: revised 90-day boundary; Unicode Bio/crop helpers; malicious Spotify/provider links; explicit visitor projection exclusion of private fields/provider secrets; friend acceptance/block/group cleanup; existing order/category/rank/native-icon/window/account-navigation checks.
- Running in-app browser: desktop 1440×900, fine-pointer 768×850 and narrow 320×720; document widths did not exceed viewport. Profile required-DOB rejection preserved fields; DOB selection/first Save locks date; Display name remains independent after username rename. Global Save disabled when clean and Cancel restored the prior snapshot.
- Unsaved Display name was absent from saved visitor headings; synthetic First/Last name and DOB absent from visitor content. Owner/visitor theme switches, Jett artwork, navbar paint/mobile menu Enter/Escape and focus return checked. The mobile dashboard overlay that covered visitor navbar was removed only for visitor view.
- Twitch/Kick picker; mismatched Github URL rejected for Twitch; manual Twitch applied to draft; verification green example explicitly labelled example-only. Revision-conflict Save preserved saved visitor name. Manual reduced-motion control enabled and existing CSS/motion ownership retained; no FPS/performance claim.
- Story game Hades added/starred separately, selected in six-slot profile draft, saved, then removed from library; stale favourite disappeared and profile save became dirty. Original empty library restored.
- Local incoming request accepted, existing-friend Add friend hidden, outgoing request cancellation and blocked visitor state checked; owner block/unblock removed local accepted friend and updated rail.
- Official Spotify iframe source validated and rendered; playback availability/Preview is delegated to Spotify. No actual member/provider/RLS/persistence proof is claimed.

Screenshots: evidence/p1-reconciled-editor-desktop-20261013.jpg, p1-reconciled-editor-mobile-20261013.jpg, p1-reconciled-visitor-desktop-20261013.jpg, p1-reconciled-visitor-mobile-20261013.jpg. All profile inputs in evidence are synthetic.

## Completion boundary

P1 frontend/contract implementation is ready for owner visual review. Final owner visual approval remains pending; do not mark P1 fully complete or advance P2 automatically. Real permissions, persistent saves/media, global username reservation/login updates, provider ownership callbacks, actual friend delivery/blocks and DOB correction support require authorized later backend work. Gallery artwork/moderation/provider eligibility/storage budget and age/birthday policies remain launch prerequisites as already documented.

