# P1 frontend and contract reconciliation

13 October 2026 (Asia/Calcutta). Status: core product Q&A resolved. The consolidated authority is [P1 revised requirements](P1-REVISED-REQUIREMENTS.md); interim pending notes below are chronological records superseded by its final decisions. No P2, database changes, provider changes or deployment are authorized. P1 implementation/design verification remains pending.

## Confirmed owner decisions

### Username

- A member can change their INFIRALS username once every 90 days after the last successful change, replacing the previous one-month frontend rule and immutable-username contract. This is an elapsed-day cooldown, not three calendar months.
- The updated username is the same canonical identifier used for username-based login and the profile. Do not maintain separate account and profile usernames.
- The previous username is rejected for login and its old profile link becomes unavailable; there is no redirect to the new username.
- The owner delegated the old-username reuse decision. Selected policy: permanently reserve previously used usernames to their original account, preventing another member from claiming them. Reservation is not a login alias or redirect. Whether the original owner can reclaim a reserved name after cooldown remains pending.

### Appearance

- Keep the current frontend appearance: square profile photo, selected character, two-colour gradient and Light/Dark theme.
- Remove the old banner/cover concept from the revised profile requirements and contract. No database or stored-media deletion is authorized here.
- A separate manual status-message field is absent from the current UI. Its removal still needs explicit confirmation; banner removal alone is not confirmation of status removal.

### Identity

- Replace Full name with required Display name, used to show the member's name across the product. Username remains the distinct login/profile identifier.
- Display name: required, 1–60 characters, spaces/Unicode and duplicate names allowed. Username remains globally unique.
- Add optional First name and Last name beneath Display name, 60 characters each and owner-only. Public member-name presentation uses Display name.
- Bio, pronouns and location are optional.
- DOB is required for planned birthday features and age eligibility for features/events.
- Full DOB stays private. Birthday wishes are opt-in; no public birthday display is selected. Minimum account/event ages are TBD. Do not assume DOB declaration proves age.
- Pending clarification: age assurance requirements, DOB correction rules and birthday notification channels.
- Display name limit is confirmed at 60 characters. Existing Bio 100-word/500-Unicode-code-point and location 80-character limits still need explicit final confirmation.

### Profile photo

- Use the Google/Discord provider photo as the initial default when available; otherwise use initials.
- Allow custom upload/replace with the current square crop.
- Removing the photo selects the initials fallback rather than restoring the provider photo.
- Pending clarification: provider-photo import/refresh behavior, upload limits and explicit restoration controls.
- Confirmed custom photo input: JPG/PNG/WebP up to 10 MB; square crop and optimized 512×512 output. Remove selects Display name initials.
- Custom character: PNG/WebP up to 15 MB, transparency allowed. Default character is No character.
- Server decode/dimension validation and normalization remain required; these input-size decisions do not authorize unrestricted decoded images or retention of originals.

### Social and gaming connections

- Social providers: YouTube, Instagram, X, GitHub, Discord, LinkedIn, Website, Twitch and Kick. One entry per provider is the proposed current structure, pending explicit final limit confirmation.
- Gaming providers: Riot, Steam, Epic, Xbox and PlayStation.
- Both social and gaming entries support manual details and an account connect/verification option.
- Successful verification displays a green verification icon. A pasted manual link is not ownership proof.
- Verification means external-account ownership proven through supported provider authorization. Failed/unavailable verification does not grant a badge. Editing the verified handle or URL removes verification until ownership is proved again.
- Owner delegated provider research and a practical rollout recommendation. Actual first-release provider coverage remains pending research; provider support is not assumed or promised.
- Ownership verification and automatic data/stat synchronization are separate requirements. Game-sync scope is unresolved.

### Visitor profile and music

- Remove the proposed explicit Publish/Unpublish workflow. The owner wants saved Overview profile content to be visible when another member visits their profile.
- Visitor presentation mirrors saved Overview appearance/content: Display name, character, social profiles, gaming connections, gradient, favorite games and theme. Owner editing/account controls are not part of the visitor experience.
- Visitor profile is accessible to signed-out visitors as well as signed-in members. Show the saved Overview profile, not the owner dashboard navigation or account controls.
- Omit the owner left sidebar and right social/utility sidebar on the visitor route. Reuse the homepage navbar, adapting its background/transparency and readable text to the profile theme on this route only. Preserve the homepage navbar itself. The repository's shared SiteFooter default remains applicable; no footer exception was requested.
- Add a Share profile action. Signed-out Add friend opens login and returns to the same profile for explicit send confirmation. Logged-in nonfriends send a request; outgoing requests show Request sent and Cancel; incoming requests offer Accept/Decline. Existing friends and self profiles hide Add friend. These request states are confirmed.
- Visitor Overview includes Website level/XP, Stats and Game activities using saved/real values. Favourite cards show self-reported hours/completion/rank; full My Games library and settings remain owner-only. Maximum six displayed favourites is confirmed through the accepted public-card question.
- Pending clarification: profile initialization and optional-section hiding. No new hide/show controls have been selected.
- Each owner wants to select music/a playlist for visitors to play. Spotify connection and visitor playback feasibility are being researched; no full-track streaming or automatic visitor playback is promised.
- Owner selected Spotify link plus official player for first release. Store a selected track/playlist reference; offer visitor-initiated playback and Open in Spotify fallback. Account-connected picker/custom streaming remain later work. See [provider feasibility](P1-PROVIDER-FEASIBILITY.md).
- Owner clarified one global Save profile action applies only within the Public profile editor section. Add a Spotify music section there. Profile identity/photo, social/gaming details, character, gradient/theme, favourite slots/order and Spotify selection share this profile draft/save boundary. Username, My Games and account settings remain separate actions rather than one dashboard-wide Save.
- Owner selected live profile draft preview in Overview; visitors see only successfully saved content. Cancel restores last saved profile. The earlier Stay/Discard wording needs a navigation exception for owner Overview preview; internal draft retention/exit behavior is pending the next answer.

### Games and DOB corrections

- My Games library actions save independently of Public profile. Public profile chooses up to six favourite display games and their order.
- Deleting a library game also removes it from favourite slots. Final save/validation must prevent a stale profile draft from reattaching deleted games.
- Hours/completion/rank stay self-reported until an actual data-sync integration is implemented. Connection verification is not statistics verification.
- Required DOB cannot be a future date. Subsequent changes use a correction request rather than unrestricted self-editing. Request/review process is pending final specification.

### Draft navigation

- Public profile drafts survive internal dashboard section switches, including Overview preview and My Games.
- Explicit Cancel restores the last saved profile. Leaving the dashboard uses Stay/Discard; reload/tab-close uses a best-effort unsaved warning.
- Reload loads saved profile data only. Do not persist private/DOB drafts in browser storage.

### Friends, groups and blocking

- Friend requests/acceptance are real first-release scope, with the confirmed visitor action states.
- Groups are private owner contact organization using accepted friends, not shared communities, invitations or group chat.
- Right rail shows accepted friends and pending requests. Chat remains later/Coming soon.
- Blocking removes friendship and pending requests, denies subsequent requests/messages, and makes the profile unavailable to the authenticated blocked member. Signed-out public access means blocking is not a guarantee that public content cannot be viewed through a logged-out browser.

### First-release scope

- Owner selected profile/friends first; extra services later.
- XP earning/perks, billing/coins, 2FA, chat and additional account services are deferred. Preserve existing real sign-in/password flows.
- Notification preferences may be saved as preferences; actual delivery is a separate later capability. No fabricated notifications or service-success states.
- Earlier public Website level/XP selection defines placement when the service exists, not permission to invent earned values. Current first-release neutral/hidden XP treatment awaits final confirmation.
- Research-recommended connection providers remain candidates; all production verification coverage must be validated against app setup/approval and must retain truthful unavailable/manual states.

## Final round decisions

- First profile setup requires Display name and DOB. Prefill Display name from the canonical username. Use available provider photo as default. Visitor profile is unavailable until first successful Save, then automatically accessible without Publish.
- DOB corrections use account support; a separate admin tool is deferred.
- Disconnect removes verification but retains manual handle/link. Each external account can be verified on only one INFIRALS account; collisions fail without automatic merging. Profile connection removal does not remove a login identity.
- Original owners may reclaim reserved old usernames after the 90-day rename cooldown; other members may never claim them.
- Real library starts empty, with no seeded game statistics. Optional empty content uses the approved empty/omitted treatment.
- XP card shows Coming soon until a real XP service exists.
- Spotify optional one track/playlist. Socials maximum nine, gaming maximum five, one per provider. Bio maximum 100 words and 500 Unicode code points; location maximum 80 characters.

## Remaining implementation prerequisites

- Minimum-age/age-assurance and birthday delivery policies remain explicitly TBD for those later features.
- Provider app eligibility/configuration, supported verification coverage, media moderation/storage budgets and authenticated acceptance tests remain later engineering/release checks.
- Current P1 fixture must be brought into agreement with the final spec and visitor design reviewed; see its completion checklist.

## Review rule

Explicit owner answers supersede historical plan values. Unanswered choices remain pending. Reconcile the canonical UX/backend/frozen-contract documents only after the relevant decisions are settled, and verify the final checklist before closing P1.
