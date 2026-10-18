# Profile responsive layouts and review states

Development-only owner dashboard revision, 13 October 2026. The existing profile phase gates remain unchanged.

## Empty and loading behavior

- Overview retains identity and website progress. Empty social links, music, stats, activities, connections and favourite collections keep their card shells and offer relevant add actions.
- My Games retains category cards and routes add actions into its game editor. Socials retains Friends and Groups cards with their respective editors. Blocked users offers a route to Socials.
- Public Profile, Account, Notifications, Progress and Billing remain available because their settings or website progress do not depend on a game collection.
- Coins and Redeem remain Coming soon in all review states.
- Loading renders panel-specific card skeletons. Animation stops offscreen, while the document is hidden, and when reduced effects or reduced motion are enabled. Existing panel components stay mounted to preserve local edits and selected audio.
- Errors retain current cards and show an inline retry alert.

## Responsive behavior

Desktop preserves the approved composition and fits it to the width and height of the window. Mobile uses full-size readable controls, a scrollable content region, fixed glass navigation at the bottom and compact tabs for larger settings sections. Previous/next arrows browse all section icons in groups of four, including Account, Notifications, Billing, Blocked, Top up and Redeem. The top menu toggle is omitted on mobile. Character filters appear above a single-column gallery. Touch screens up to 1023px use the mobile layout, including landscape phones.

The Spotify volume popup is a compact 132px glass panel with light/dark treatments. My Games radar labels use the shared card font at 10px/500. The avatar level badge derives from the same website progress model as Overview and Progress; a preview task reaching 100 XP was verified to update it to LVL 2.

## Validation

- All nine available panels checked at 900x650, 1280x720 and 1920x1080: no page overflow, overflowing card bodies or cards outside the viewport.
- Seven main panels checked at 800x600 with the same result.
- Mobile layouts visually checked at 390x844, including public-profile editor tabs, account sections and notifications. Home and My Games also checked at 320x740.
- Empty favourite action opens the Appearance editor. Coming soon remains visible during Loading. Skeletons animate only while visible and stop under reduced effects.
- Game editor Escape restores focus to its triggering button; Spotify volume Escape restores its trigger.
- Four focused model suites passed 14 tests. Lint had zero errors and one existing unused-variable warning in the game-catalog import script. TypeScript and production build passed.

Screenshots are saved under `output/profile-responsive-*`. These checks cover the local design fixture, not real provider connections, account persistence, billing or deployment.
