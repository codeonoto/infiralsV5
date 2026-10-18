# Profile card default

Save-flow amendment, 15 October 2026: Profile details and avatar drafts use Save profile/Cancel. Character choices and custom uploads use separate Save character/Cancel controls, immediately before No character, visible only when the character differs from the saved choice. Connections, profile gradient/theme and favourites save automatically after a short debounce. Music uses its own Save changes, Cancel and Remove song controls; music drafts are excluded from all other saves. Each save builds from the saved snapshot and changes only its own fields; automatic saves exclude unsaved identity/avatar and character drafts. Failed automatic submissions do not repeatedly submit the same draft. Uploads stage assets; they do not attach a character or avatar until its matching Save succeeds. The shared photo editor also supports character crops (9:16, 2:3, 3:4, 4:5, 1:1 and original), with character crops encoded as static WebP before the existing server normalization and moderation checks. Upload/rate-limit errors use the shared toast, never a message inside the character card.

Frontend parity amendment, 15 October 2026: the owner selected `/dev/profile-design` as the visual reference for the real owner dashboard. Both `OwnerDashboard` and `PersistentOwnerDashboard` now use `ProfileWorkspace` and `ProfilePanelStack` for the same font lifecycle, theme attributes, viewport fit and panel geometry. Keep this shell shared; do not add a second outer layout to the persistent page. Real backend controls remain connected, and appear when changes need saving. Development-only View controls stay exclusive to the fixture.

Owner-approved default, 13 October 2026: use Overview's Game Activities card as the visual baseline for every existing and future profile card. Overview's Hello hero and Spotify card retain their own approved treatments.

Use `ProfileGlassCard` from `src/components/ui/profile-glass-card.tsx`. Its default variant is `standard`; do not add a new card theme. Only the Hello and Spotify cards currently use `variant="custom"`.

- Content inset: desktop canvas uses 14px top, 16px left/right, 10px bottom; mobile uses 16px. Match Game Activities within the same layout.
- Titles: existing `--font-profile-card`, fallback Arial/Helvetica; weight 500; line height 1.2; tracking -0.035em; left-aligned; sentence case. Desktop canvas uses 16px before its viewport fit scaling; mobile uses 15px.
- Text: `--profile-text-color`, fallback #30372a. Supporting copy uses `--profile-muted`.
- Surface, border and shadow: shared `--profile-glass-background`, `--profile-glass-border`, `--profile-glass-shadow`. Controls use `--profile-control-bg` and `--profile-control-border`.
- Use the current profile theme variables for light and dark modes. Keep internal layout and interactions appropriate to the card's content.
- Profile tooltips and popovers follow the same palette, typography, rounded corners and control borders. Portal content must explicitly support the current profile theme.

The shared component and `owner-dashboard.module.css` enforce these tokens. Any future page-specific exception requires an explicit owner instruction.

Responsive layouts retain the desktop composition above 768px, scaling to fit both window dimensions. Touch devices up to 1023px use the mobile layout. Mobile uses readable controls, one content scroll area, fixed glass navigation at the bottom and content-specific tabs. Navigation arrows browse all section icons; mobile has no top menu toggle. Character filters move above a single-column character gallery. The avatar shows the current website level below it in both layouts. Empty collections retain their cards with centered titles and editor actions. Loading uses the corresponding card geometry with visibility-aware skeleton animation and reduced-motion support.

Desktop and mobile navigation share `profile-navigation-model.ts`: Dashboard (Overview, Public profile, Progress, My Games), Community and profile (Socials), Account settings (Account, Notifications, Blocked users), Coins and rewards (Billing, Top up, Redeem). Desktop dividers separate these groups; mobile arrows browse the same groups. Mobile reuses the sidebar's `ProfileCardComponent` paint, icon buttons and active style, with 16px side/bottom clearance and safe-area support. Keep the mobile coins control 36px high and separated from the avatar by 20px.

Mobile navigation supports horizontal pointer drags to browse groups without selecting a section. Only the current section receives the dark fill; arrows, hover and holds remain transparent. Icon labels use the Game Activities card font.
