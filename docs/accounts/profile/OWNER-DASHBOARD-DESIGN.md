# Owner dashboard design preview

12 October 2026. Authorized request: start the designing part using the saved references and owner-only requirements. Current review URL: [local design preview](http://localhost:3001/dev/profile-design). Status: **design study ready for owner review**, not approved final product UI and not a persisted account dashboard.

## Latest refinement: shared reference cards and social rail

The owner supplied a sidebar/social-rail sketch, a contribution-calendar card image and React source. Saved all three in `references/social-rail-sketch.png`, `references/activity-card-reference.png` and `references/activity-card-source.txt`. The paste is reference material; its GitHub demo fetches, unprovided font, Lucide/Unsplash instructions and missing Squircle import do not override this project's requirements.

`src/components/ui/profile-card-component.tsx` exports the reusable **ProfileCardComponent** now used by the dashboard sections and social groups. Its cream/yellow/charcoal/sage surfaces use layered gradients, smooth corner paths and restrained shadows. Only the paint is clipped, so character artwork/focus rings can extend outside. Added exact `figma-squircle` 1.1.0, using its [documented path API](https://github.com/phamfoo/figma-squircle); `motion` was already installed. Resize observers disconnect on unmount and hidden cards retain a rounded fallback.

Activity now includes the reference-inspired gaming calendar and dark Top games drawer, alongside the existing monthly graph/library design. Its fixed 364-day sample spans 12 October 2025 to 10 October 2026, totals 342 synthetic sessions and fits recent weekly columns to available width. This activity illustration is independent of manually entered progress/playtime buckets. Arrow keys/Home/End navigate days through one tab stop; mouse/focus/click displays a date detail. Opening the drawer makes the covered calendar inert; Escape closes and returns focus. Selecting a top game uses the existing manual game editor.

The fixed desktop right rail has sample friends/status dots and recent-chat avatars, as drawn. Friend/chat popovers explicitly identify sample presence/conversations and unconnected services. Below 1024px, the same groups are accessible through a header button; no friendship, presence subscription or messaging backend exists. Avatar initials are synthetic; no real member/contact data is used. Temporary Preview controls are icon-only and avoid content/actions, with a reduced-motion preview checkbox. The reduced branch honors `useReducedMotion`: the browser's actual `prefers-reduced-motion: reduce` media value was true, and the widget stayed reduced with the preview override off. Drawer/keyboard interactions were verified in that mode; the OS preference was not changed and normal-motion timing was not separately measured.

Current evidence: [desktop cards and rail](evidence/profile-cards-overview-desktop.png), [activity card](evidence/profile-cards-activity-desktop.png), [mobile activity](evidence/profile-cards-activity-mobile.png). Review remains at `/dev/profile-design`, development-only/noindex. Final owner approval and data-contract reconciliation remain pending; this visual follow-up does not start another phase.

## Earlier refinement: typography, branding and copy

The owner explicitly requested the anti-slop skill, fewer unwanted/tiny labels, the real navbar logo with its wordmark, and About/Cookie Preferences typography. Applied the relevant copy, typography and preservation rules from `.agents/skills/design-taste-frontend/SKILL.md` to this existing dashboard. This is a targeted refinement: design variance 5, motion intensity 0, visual density 3. The owner's supplied cream/yellow gaming direction and fixed workspace take priority over the skill's generic landing-page presets.

- Reused the navbar's `BrandLogo` component and INFIRALS wordmark as a home link. Removed PLAYER SPACE branding, welcome taglines, navigation eyebrows, repeated privacy sentences and decorative footer copy.
- The artwork card names its game/character, without the generic adventure slogan. Removed repeated genre subtitles from favourites and decorative playlist/discovery labels. The introduction is empty until entered; no invented biography is supplied.
- Headings use the existing IBM Plex Sans Condensed display family at weight 400 and About's tracking; editorial titles use the existing bold family. Body/forms use Arial/Helvetica. Editors follow Cookie Preferences' cream surface and readable 16px form rhythm. No new font or dependency.
- Normal labels/actions are 14–16px; supporting sample notices are 12–14px. Sample data, manual progress and unconnected-provider/playback notices remain visible where relevant. No measured/verified data is implied.
- Greeting appears only in Overview; other panels have a section heading. Larger mobile text exposed overlap in priority controls, corrected by removing that repeated greeting. Mobile review trigger moved left to keep Save accessible. The playlist panel now explicitly occupies its first grid row instead of leaving an empty row.

Current screenshots: [clean desktop](evidence/owner-workspace-clean-desktop.png), [clean mobile](evidence/owner-workspace-clean-mobile.png). Browser checked 1440×900, 768×850, 320×720 and 320×650; final visible text scans found no text below 12px in the checked normal views. Existing phase/auth/data limitations remain unchanged; this is a development-only study, with final owner approval still pending.

## Earlier refinement: fixed workspace and switched panels

The owner's subsequent refinement removes the inset outer container. The shell now fills the viewport edge to edge, with no outer border, rounding or shadow. The left sidebar meets the page edge, including its mobile drawer; inner section cards keep their shapes. Current evidence: [full-page desktop](evidence/owner-workspace-full-page.png) and [full-page mobile](evidence/owner-workspace-full-page-mobile.png). Browser measurements at 1440×900 and 320×720 confirmed shell bounds `(0, 0, viewport width, viewport height)`, zero outer border/radius/shadow, and document dimensions matching the viewport. Desktop/mobile My games navigation switched panels successfully. Lint and production build (including TypeScript) passed for this CSS refinement.

Owner requested removing the profile's site navbar/footer, locking the left sidebar, switching right content on sidebar clicks instead of scrolling, removing the top design-preview label and moving sample-state controls to a temporary overlay.

The current fixture is a full-viewport fixed workspace. SiteHeader/SiteFooter omit only `/dev/profile-design`; Home, About, existing account/auth and Realms behavior retain their existing treatment. Header effects also skip the absent preview header. This is an explicit owner exception to the default shared footer, scoped to the fixture.

Overview shows the featured artwork, game shelf and selected overview cards. My games switches among Favourites/Library/Discover within the right panel. Activity and My music have their own panels. No sidebar scroll-to-anchor action remains. Mobile sidebar is a fixed drawer with backdrop/Escape/focus return; compact cards keep Save order within the viewport. Temporary floating Preview controls contain Populated/Empty/Loading/Error and the sample-data explanation. No top OWNER DASHBOARD / DESIGN PREVIEW strip remains.

- Current screenshots: [fixed desktop](evidence/owner-workspace-desktop.png), [fixed mobile](evidence/owner-workspace-mobile.png), [preview-controls overlay](evidence/owner-workspace-preview-controls.png). Earlier screenshots below show the historical scrolling study.
- Browser checked panel switching at 1440×900, 768×850, 390×850 and 320×850. Document dimensions matched viewport, no document scrolling; wheel scrolling at 1440×900 left `scrollY:0` and sidebar top at 17px. Profile DOM has no site header/footer.
- Priority Save stayed reachable at 320px width with 850/720/650px heights. Mobile sidebar Escape returned focus to its toggle. Preview controls changed sample state and Escape returned focus to the floating trigger. Games Library/Discover switched in place.
- HTTP checks: preview 200 with no site chrome; Home/About 200 with their shared navbar/footer still present. Lint/typecheck/build passed; 21 account/dashboard tests passed after the chrome/panel change. Final build includes mobile Escape/focus correction.

Dialogs may scroll internally to keep their forms usable; the dashboard/right workspace itself does not scroll. Real saving, providers, cloud catalog, visitor design and deployment remain outside this design-only change.

## Scope and direction

The owner clarified that this dashboard is private to the account owner. Visitor design follows later. The new study replaces the old editor/visitor split at the development-only fixture URL, while preserving its old source and screenshots as historical evidence. There is no new real `/account` dashboard or visitor route. No P2 migration, provider configuration, public-account enablement or deployment was started.

Use the supplied light dashboard references for cream/grey-to-yellow gradients, left icon tiles/navigation, coordinated section cards, restrained charcoal contrast and thin, modern headings. Use the gaming references for game-cover cards, artwork extending beyond the hero card, library stats and game discovery. The About shared page module remains the root; scoped heading styling adapts to the owner's explicit reference direction. No global fonts/styles/navbar/footer were changed.

Colours: cream/yellow full-page shell gradient; #f4ca43 featured artwork; #2c3029 activity card; sage playlist. The latest owner refinement uses About's existing display/editorial headings with Arial/Helvetica body and controls. No new font or theme dependency. Rounded sidebar tiles, 23px cards, native form controls, static charts and no continuous local animation.

## Delivered design and sample interactions

- Left Overview/My games/Activity/My music navigation, private-workspace identity and Edit profile/artwork/playlist actions. Mobile navigation expands into the same section controls.
- Greeting and profile edit dialog, original-brand workspace identity and a featured favourite-game artwork area.
- Game artwork picker: actual catalog samples for Killjoy/Jett, plus no-character choice. Character artwork overlaps beyond the featured card. Owner explicitly prohibited new image generation; no generated file is used. The future multi-game cloud library is not configured. See [asset provenance](../../../assets/profile-design/SOURCES.md).
- Favourite game edit icon enables native drag/drop and explicit earlier/later controls. Save commits the order to component state; Cancel preserves the prior order. Keyboard reorder retains focus within the moved game's controls and announces feedback.
- Clicking a game opens an accessible dialog: status, 0–100 completion for non-ranked games, manual rank where supported, numeric playtime and clear/not-set. These are labelled manual/self-reported. No unlocked/total counts are inferred from percentages.
- Steam/Epic/Xbox buttons explain the integration is unconfigured; they do not initiate OAuth or claim verified game support.
- Playing/Played library tabs; completion/playtime card design; sample library counts; monthly illustrative activity chart and month selection. Sample monthly hours are an independent illustration, not a sum inferred from manual buckets.
- Spotify playlist name/link editor with bounded URL-shape feedback. No playback, embed, login, tracking or imported Spotify data. Record art is CSS.
- Sample game discovery, Empty/Loading/Error review states. No recommendation engine or actual activity collection.

All content is synthetic, identified in the preview controls and relevant data cards. Preview changes reset on reload. The production guard returns not-found before rendering the component. That guard protects the development fixture; real owner authorization still needs to be implemented and tested in later phases.

## Evidence and actual checks

- [Desktop full page](evidence/owner-dashboard-desktop.png), [desktop context](evidence/owner-dashboard-review.png), [320px mobile](evidence/owner-dashboard-mobile-320.png).
- [Game edit dialog](evidence/owner-game-editor.png), [artwork picker](evidence/owner-artwork-picker.png).
- Lint/typecheck/build passed; 21 tests passed (17 existing account checks plus four focused reorder/bounds tests). Existing module-type warning remains.
- Browser checked native drag/drop, Save and Cancel, keyboard reorder/focus, slider Home/End, provider-placeholder copy, artwork selection, Spotify wrong-host rejection, Escape/focus return and mobile navigation.
- Responsive checks at 320/390/768/1440px: no horizontal page overflow, zero broken loaded images, one shared footer. Reduced-motion preference was active; zero local CSS animations observed. No physical touch-device or 200% zoom claim.
- Development HTTP 200/noindex; temporary local production HTTP 404, no owner-design content/noindex. Production server stopped; development server left on 3001 at owner's request.
- Powercut interrupted verification. Saved files survived; local server restarted. Browser reconnect first received a protocol-policy rejection. After owner manually reloaded the tab, normal browser connection and fresh checks succeeded. No bypass or alternate browser surface was used.

This evidence does not prove backend persistence, authenticated owner filtering, account sync, cloud catalog integration, public-view privacy, or Spotify playback. Final visual approval remains with the owner.

## Next authorized work must reconcile the data plan

The old P1 contract's names-only favourite list, fixed self-added game handles, separate edit route and public-first rendering do not define the new owner dashboard's game progress, playlist or artwork catalog fields. Amend the actual data/API contract before persistent implementation; do not treat this fixture's local model as a reviewed database schema. Owner-first functionality and visitor-later sequencing override the old visual study. Preserve existing auth/onboarding/consent and all deferred live-write/deployment gates.
