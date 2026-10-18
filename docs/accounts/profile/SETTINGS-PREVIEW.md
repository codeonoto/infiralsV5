# Public profile and account-settings preview

Latest controls revision, 13 October 2026: UI and local interactions only, confirmed by the owner. Public profile now uses Full name/Bio/private DOB/pronouns/location plus centered square photo crop; username moves to Account. Character gallery is one row of three; Socials/Gaming connections are paired and independently paged. Account combines username, pending sign-in setup/security and sessions; Account preferences, Sessions navigation and Organizations are removed. Socials adds local friends/groups, Notifications uses animated toggles, and scoped Save buttons enable only after edits. User-facing example/preview labels are removed while unavailable services remain truthful. See [current revision and validation](PROFILE-UI-REVISION-20261013.md). Backend work remains next phase; older field/sidebar/sample-playback records below are historical.

Latest owner simplification, 13 October 2026: the current sidebar has six settings destinations: Account, Notifications, Billing, Sessions, Organizations and Blocked users. Account includes the read-only sample username moved out of Public profile, email preferences/sign-in email, and password/authentication controls. Billing contains payment methods/history on one page, without a submenu. Additional billing details, SSH/GPG, Credentials and Enterprises are removed. The older fourteen-section mapping below describes the preceding version.

Current visual refinements: theme-coloured thin scrollbars on internal lists/forms; a fixed ProfileCardComponent sidebar paint layer with a separate item scroller; No character/Reset to the left of pagination arrows; borderless character search with background focus feedback; extra bento/footer shadow space and unclipped outer panel wrappers. Mobile footer controls fit at 320px (bottom 666px in a 720px viewport), and the collapsed mobile menu no longer needs a scrollbar. Evidence: profile-refinements-desktop-20261013.jpg, profile-refinements-mobile-20261013.jpg and account-consolidated-20261013.jpg under evidence/. These remain preview-only changes.

13 October 2026. Owner explicitly requested this development preview revision. The interim visual treatment uses the current Overview glass surfaces and Poppins profile-card font. It is not a new public-profile route or production account-settings service.

## Navigation and layout

- Dashboard: Overview, Progress, My Games.
- Public profile replaces the separate Edit profile, Connections and Customization destinations. The owner/avatar action opens Public profile.
- Bento: tall identity/form card on the left; character library across the upper right; Connections below, alongside stacked gradient and theme cards. Profile quote belongs in the identity form.
- Mobile: Profile, Character, Connections and Appearance panel buttons expose one readable editor area at a time. Desktop/tablet use the bento arrangement. The document stays within the viewport; long forms/provider lists/sidebar menu can scroll internally. Mobile Overview retains an internal panel scroll for its existing content.
- Progress is reserved for future INFIRALS games and displays centered Coming soon. It does not use the external-game library, sample XP or calendar. Earlier Progress source/evidence is retained as historical work, not mounted on the current page.
- Progress, Top up and Redeem remain Coming soon for Populated, Empty, Loading and Error. Other state messages are centered with transparent background, no border or card shadow.

## Settings mapping

The supplied navigation image excludes red-crossed items. Kept: Account; Notifications; Billing overview, Payment information, Payment history, Additional billing details; Emails; Password and authentication; Sessions; SSH and GPG keys; Credentials; Organizations; Enterprises; Blocked users. Public profile and Appearance are combined in the Public profile bento. Accessibility, plans, usage, budgets/alerts, licensing/other crossed rows, and interaction/code-review limits are not added. Unshown GitHub repository/Codespaces/Copilot settings are not inferred as INFIRALS requirements.

Read the owner's existing GitHub tab for sidebar grouping and Account, authentication, sessions, key and credential headings. Billing submenu links were inspected. The tab was returned to its original interaction-limits URL. No GitHub settings were saved or changed. GitHub-specific product details are adapted, not claimed as INFIRALS services.

| Section | Preview content | Persistent implementation status |
| --- | --- | --- |
| Public profile | Local Save/Cancel for name, introduction and quote; character selection/local artwork preview; gradient/light-dark; Social/Gaming connection tabs and local profile details | No database/publication/OAuth connection |
| Account | Language/time-zone draft preferences; account-data action description | Export/deletion disabled; no account mutation |
| Notifications | Account/security, community, INFIRALS games and rewards preference drafts | No email/browser subscriptions changed |
| Billing overview | Unconnected service state | No subscription, invoice or charge data |
| Payment information | Unconnected payment-method state | No payment details collected; adding a method disabled |
| Payment history | Unconnected transaction/receipt state | No fake purchase history |
| Additional billing details | Local invoice-name/country drafts | No billing service or invoice generation |
| Emails | Local email-privacy/optional-update drafts; unloaded sign-in email explanation | Adding/verifying email disabled; no real address loaded |
| Password and authentication | Sign-in methods, two-factor/recovery integration descriptions | Actions disabled; no passwords, passkeys, tokens or recovery codes collected |
| Sessions | Unconnected device/session state | No invented devices or session-revoke action |
| SSH/GPG keys and Credentials | Separate unconnected developer-service states | Key/credential actions disabled; no secret collection |
| Organizations / Enterprises | Separate membership/invitation states | No fabricated memberships or organization creation |
| Blocked users | Unconnected community-permission state | No real blocking action |

Local preference forms use explicit preview Save/Cancel. Changes reset on reload. The sidebar and appearance alone do not establish authorization, persistence, notification delivery, billing, credentials, session security or moderation. These expanded settings need reviewed contracts and separate implementation scope.

## References and evidence

Owner references: `references/settings-navigation-exclusions-20261013.png` and `references/public-profile-bento-20261013.png`. Final evidence: `evidence/public-profile-bento-desktop-20261013.jpg`, `evidence/public-profile-bento-mobile-20261013.jpg` and `evidence/profile-centered-state-20261013.jpg`.

Build/typecheck/lint and 12 existing regression checks passed; lint has one pre-existing import-script warning. Live browser checks include all 14 retained settings destinations, all 12 Coming soon/review-state combinations, centered cardless Error, combined profile Save to Overview, notification Save/Cancel, connection-dialog Escape/focus return, mobile panel/theme controls, and fixed document dimensions at 1440x900, 1440x650, 768x850 and 320x720. Actual reduced-motion preference was on. Short-screen gradient controls fit inside their card after adjustment. No physical touch, exhaustive screen-reader/zoom audit or live backend/settings checks claimed.
