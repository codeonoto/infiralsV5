# P1 preview completeness audit

Update after authorized fixes, 13 October 2026: the missing preview items below are now addressed. Progress is directly below Overview in navigation, with explicitly sample XP/level, editable manual achievement percentages and the restored calendar/drawer. Introduction renders in Overview. Favourite artwork opens the game editor; drag/keyboard ordering has explicit Save/Cancel. Empty/Loading/Error states render and preserve parent drafts. Both game editors share the library state. Expanded backend-contract reconciliation and real services remain later work. The table below is the historical pre-fix audit, not the current missing list. See PHASE-LOG for fresh verification.

13 October 2026 (Asia/Calcutta). The owner accepts the current preview appearance for now and defers further visual changes. Audit only: no application code, database, provider settings or deployment changed.

## Phase conclusion

Original P1 contract/design-study scope is closed under the revised owner-first sequence. Interim appearance no longer awaits approval. The expanded dashboard is not fully covered by the current preview or frozen data contract. Resolve or explicitly defer the gaps below before claiming complete coverage. P2–P7 remain unstarted; this audit does not authorize them.

## Current inventory

Current source and running page show Overview, Connections, My Games, Edit profile, Customization, social statistics, character artwork, Spotify queue/progress preview, category/playtime/completion graphs, gaming-account details, favourite-game cards, friends/chat samples and utility previews. My Games includes add/edit/remove, favourites, five Overview slots, sorting/filtering, manual playtime and rank/completion, and linked-stat pending mode. Customization includes characters/local image preview, quote, gradient and light/dark controls. This is preview functionality, not persisted or verified provider data.

## Gaps to carry forward

| Item | Current evidence and follow-up |
| --- | --- |
| INFIRALS XP/member level | No XP, current level or next-level progress component/model in active dashboard. POST-LOGIN-SERVICES proposes progression; the profile-first README excludes XP/coins services. Game rank badges are different. Record a future XP/level display; earning rules, thresholds and server authority need separate scope. This is not an original profile-only P1 blocker. |
| Achievement progress | Requested 0–100% slider remains in the old parent modal, but active ProfileMyGames editor has playtime and rank/completion only; LibraryRecord has no achievement field. Browser confirmed Cyberpunk editor lacks the slider. Restore/reconcile if retained; never infer unlocked/total counts from percentages. |
| Empty/Loading/Error review states | reviewState is only used by its select, not active rendering. Browser selecting Empty left the populated hero/five favourite games intact. Loading/Error likewise have no render branches in this composition. Wire current states before claiming their coverage. Earlier state tests are historical. |
| Introduction and identity | Display name reaches current components. Saved about stays in parent local state without visible use. Active editor has no avatar/cover crop/replace/remove or manual profile-status controls. Decide introduction/status placement; retain later upload/editor requirements. Character artwork is separate from avatar/cover. |
| Activity history/calendar | ProfileActivityCard and sample calendar remain in source but are not mounted by current OwnerDashboard/Overview. Current graphs summarize game category/playtime/completion, not dated/monthly activity. Decide whether the new graph intentionally replaces earlier history; do not assume old screenshots show current composition. |
| Favourite-card interaction | Overview cards have no per-game click handler; edits are in My Games. Immediate slot assignment replaces earlier drag ordering with explicit Save/Cancel. Reconcile the earlier in-card editing/order requirement with this newer interaction before persistence. |
| Expanded contract | Frozen P1 contract has cream/mono, names-only favourites, four game providers and a fixed social allowlist. Preview adds library/rank/manual hours, quote/custom colours/character uploads, playlist, counts, PlayStation and LinkedIn. Twitch from the original allowlist is absent in Connections. Reconcile deliberate fields/providers before P2/P3. Preview URL validation is less restrictive than frozen public-link rules. |
| Publication/privacy | No publish/unpublish, visitor preview, section audience/order or real upload/save failure flows in active owner-first composition. Historical split mockup is separate. Intentionally later under owner-first sequencing; preserve release requirements in P3–P5. |
| Real services | Profile/library/connection/customization state resets on reload. Spotify simulates progress without audio; linked stats await integration. Social counts/friends/chats are samples; cart/notifications are previews; top-up/redeem are Coming soon. Persistence/uploads have later profile phases; other services require separate scope. |

## Verification today

- Inspected current requirements, frozen contract, source composition/models and historical phase evidence.
- Loaded running fixture in the in-app browser; inspected Overview and My Games.
- Opened Cyberpunk editor: playtime/completion present; achievement control absent.
- Selected Empty: populated hero and five game cards remained. Restored Populated.
- Opened Edit profile: display-name/introduction fields present. Missing introduction display was established by source inspection, without saving a test biography.
- No build, regression suite, responsive sweep, live-auth, persistence, permissions or provider checks rerun. Prior checks do not prove completeness of the newer composition.

Current appearance remains accepted for now. No automatic redesign or next-phase work follows this audit.
