# Profile controls and section revision

Owner authorization: UI and local interactions now; real backend next phase. This revision remains in `/dev/profile-design`, development-only, noindex and unavailable outside development. No database, auth provider, migration, bucket or deployment changes were made.

## Delivered

- Public profile identity: Full name, Bio, private DOB, pronouns and location. Username is the displayed identity and is edited in Account. Quote editor is removed and saved Bio appears in Overview.
- Bio is bounded by 100 words and the existing 500 Unicode code-point cap, with both counters visible. Full name 60 characters; location 80.
- Centered photo dialog: JPG/PNG/WebP up to 10 MiB, decoded-image validation, maximum 40 million pixels, 1:1 crop, zoom and horizontal/vertical adjustment, real Reading/Processing states and failure messages. Browser generates a 512×512 WebP; no upload request is made. Avatar changes remain draft until Save profile; Cancel restores the saved avatar. Object URLs are revoked and interrupted work cannot overwrite newer choices.
- Cnippet calendar uses React DayPicker 9 with the custom month/year adapter. INFIRALS dropdown adapts Özer's opening/highlight/check/chevron spring settings with Radix accessibility and collision handling. Source was accessed through the owner's Sblock Chrome profile using its two available free views. See [source notes](THIRD-PARTY-UI.md).
- Rounded animated checkbox and notification switch adapt the requested Uiverse HTML/CSS, including drawn check stroke/bounce and moving switch knob. Inputs remain keyboard-focusable. Motion respects the OS preference and View controls' Reduced motion setting.
- Character library: narrower menu, no menu scrolling, one row of three characters, independent page arrows, No character/Reset in footer.
- Connections: simultaneous 50/50 Socials/Gaming subcards, two rows per page, independent arrows, fixed sizing, provider picker including Website, HTTPS validation, manual edit/remove. No OAuth verification or invented follower totals. Default connections are empty.
- Account: compact username/security/sessions bento; Sessions and Organizations are removed from sidebar. Account preferences is removed. Discord/Google/Email actions add pending setup intents and can remove those intents. Password, 2FA and actual session revocation remain unavailable. Mobile uses internal tabs so the Account canvas does not scroll.
- Notifications: four cards with description subcards, animated switches, scoped Save/Cancel.
- Socials: initially empty, add/remove handles, search, paging, create/edit/remove groups, member selection, shared right-rail list. Removing a friend removes their group memberships. No member lookup, invitations, messaging, presence or actual friendship is claimed.
- Save buttons compare their own drafts with saved values across profile, username, notifications, connections, groups, games, favourite order and playlists. Reverting changes disables Save again. Profile-page user-facing example/sample/preview strings were removed; unavailable services retain truthful product states. Synthetic music playback was replaced with an empty unavailable player and editable public playlist link.
- Scrollbars use approximately 17% thumb colour while idle and full colour on hover/focus. Sidebar paint remains stationary while inner items scroll. Calendar fits all seven columns at 320px, and modal fonts inherit Poppins through scoped body-class lifecycle cleanup.

## Local checks

- Production build passed, including TypeScript. ESLint passed with the existing unused `source` warning in `scripts/import-profile-game-catalog.mjs:35`.
- 16 tests passed across identity/crop/bio/cooldown helpers, favourite reordering, category shares and account/auth navigation.
- Browser checks at 1440×900, 1280×720 and 320×720: document overflow, menu and gallery dimensions, compact Account/security tabs, theme, keyboard month dropdown, leap-day selection, Escape focus restoration, Save change/revert/save states, notification toggles, provider chooser/HTTPS rejection/multiple pages, square photo export, friend/group add/edit/remove and membership cleanup.
- Photo chooser used the repository's existing Killjoy artwork solely as a local test input. Export dimensions were verified as 512×512. No personal file was transmitted.
- Coming soon remains identical across Progress, Top up and Redeem regardless of view state. Other Error state is centered without a card. Reduced-motion dialog animation was confirmed `none`. No performance benchmark or real backend verification is claimed.

Evidence: `evidence/public-profile-controls-desktop-20261013.jpg`, `account-bento-controls-desktop-20261013.jpg`, `socials-controls-desktop-20261013.jpg`, `birthdate-mobile-20261013.jpg`, plus mobile evidence recorded during final review.

## Contracts to reconcile before backend work

These newer owner requirements supersede the fixture's previous display-name/quote controls; they do not silently rewrite the frozen production contract.

- Global username uniqueness must be enforced by a case-normalized database unique constraint and authenticated transaction; concurrent updates must recheck availability. One calendar month per rename requires server-owned last-change time. Current syntax/cooldown is local only and resets on reload.
- Full name and username are distinct. DOB remains private, must not enter public DTOs or logs, and requires an explicit retention/eligibility policy before storage. Reconcile DOB/pronouns/location/full-name lengths and 100-word Bio cap with P1's frozen fields.
- Avatar persistence requires owner-authorized upload API/storage, server MIME/decode/size checks and current-visibility checks. Keep old saved media until replacement validation/storage succeeds. Browser data URLs are only fixture state.
- Login linking requires verified existing session plus reauthentication and proof of the added identity, supported Supabase identity linking, collision handling without email-based automatic merges, and prohibition on removing the final usable login. Pending intents are not linked identities. Different provider emails are valid only after ownership verification; no email/password inputs are simulated here.
- Friendships require server identity lookup, requests/acceptance, bidirectional ownership/permissions, blocking and group membership authority. Current lists/groups are local contact organization only.
- Password changes, 2FA, session revocation, notification delivery and actual billing require their own authenticated services and verification. Do not enable them from fixture success states.

P2–P7 remain unstarted under this design-only authorization.
