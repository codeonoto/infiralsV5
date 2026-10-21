# Profile image download and studio

Visitors can download a 2700 × 3600 PNG of the saved public profile. The owner can arrange that image in **Public profile → Arrange download image**. The studio and export share a 900 × 1200 composition, rendered at 3× resolution. Opening Download refreshes the complete public snapshot before rendering, including social counts that may not have finished loading on the visitor page.

## Artwork

Unset layouts use the exact positions, rotations, surfaces and back-to-front order of the owner-approved 21 October poster screenshot. Existing saved arrangements retain their positions. The supplied anime-dashboard reference governs the composition: a large display name, the selected character, overlapping rotated cards, the transparent INFIRALS PNG logo and the owner's gradient. The identity card contains avatar, display name, username and bio. It omits pronouns, location and the repeated URL. The large display name has no outline. The bottom profile URL stays centered.

One favourite-games card holds up to six rows. The poster reuses `ProfileLibraryGameCard`, `ProfileStoryStats`, `ProfileWebsiteLevel`, `CategoryRadar`, `ProfileGlassCard`, brand logos and the visitor's social count font. Titles and body text are larger and use medium/semibold weights. Each card has its own circular icon badge.

Social profiles include at most four eligible accounts. One account gets a narrower card; two share one row; three use two accounts above one centered account; four use two rows of two. The second row increases the card height. There is 26px of space below the last account row. Legacy layouts move the enlarged card inward when its previous right/bottom edge was visible. Card dimensions also govern the studio's selection handle. Hidden counts stay hidden, zero stays zero, and manual/verified indicators remain visible.

The background repeats the visitor page's gaming/creator icons at the same 336 × 252 tile size. Poster-only SVG copies remove the original baked-in opacity so **BG icons** can adjust it from 0–100%; the default is 9%. The visitor's original SVGs remain unchanged.

## Studio controls

The studio uses dark chrome, a fitted canvas and a compact layer inspector. Desktop controls fit at 1440 × 900 and 1366 × 768 without scrolling. Mobile uses **Layers / Properties** tabs and fits at 390 × 844 and 375 × 667.

- Drag cards or use X/Y fields. Arrow keys move 1 px; Shift moves 10 px.
- **Move up / Move down** changes the selected layer by one stack position.
- The eye button beside each lock hides/unhides that card or character. Hidden layers keep their positions and settings. Empty favourites, socials, music, levels and activity/stat cards are automatically omitted, with their eye control disabled until data exists. Adding data later restores the automatic card unless the owner hid it manually.
- Lock a layer to disable its drag, position, rotation, opacity and reorder controls. Unlock it in the layer list.
- **Card background** changes only the surface opacity, preserving readable text.
- **Profile / Light / Dark** sets the banner theme. Profile follows the saved public theme; Light and Dark are independent poster overrides.
- **Gradient** opens a poster-only two-color picker with Random and Use profile. With no override, it follows the saved public gradient. Theme and gradient inheritance are independent, and these controls do not mutate public appearance.
- **BG icons** changes the background pattern's opacity.
- Reset one position or reset the complete layout.
- **Export PNG** downloads the current draft directly, without opening a second dialog.
- **Save layout** persists the arrangement for visitor downloads. **Discard** restores the saved choice; closing retains the draft.

Layout saves remain separate from automatic, identity, character and music saves. Existing revision/conflict handling, dirty navigation protection and exact-request retries apply. Branding, headline and URL remain fixed outside the nine editable layers.

## Export and music

JioSaavn and SoundCloud selections load public title, artist and artwork through `/api/profile-poster/music`. Already-loaded metadata for the same saved selection can be reused. Metadata failures offer retry rather than silently exporting a generic provider label. No player is mounted or started for capture. PNG playback controls and the midpoint seek marker are decorative.

Public raster artwork from fixed game/music CDN hosts passes through `/api/profile-poster/artwork`, resolving CDN CORS failures during capture. The server allows only HTTPS raster paths on named hosts, rejects credentials/ports/query strings/redirects, bounds bytes and pixels, and normalizes the response with Sharp. Protected profile media keeps its existing authorized route and never enters that public proxy. Other external image fetches omit credentials. Images are inlined before capture; lazy images become eager. Font faces and SVG paint attributes are preserved before `html-to-image` clones the scene. Closing cancels capture and releases object URLs.

## Persistence

The strict v5 allowlist contains `version`, banner `theme`, nullable `gradient` with two six-digit hex colors, `patternOpacity` and nine ordered layers with known `id`, bounded numeric `x/y/rotation`, boolean `locked/hidden` and numeric surface `opacity`. Unknown fields, duplicate/missing layers, arbitrary CSS/URLs, nonfinite numbers and invalid ranges are rejected. V1/v2/v3/v4 inputs gain the Connections layer while retaining the eight existing layers and all their settings. Older versions retain their existing appearance-upgrade behavior. No new table or grant is required.

Applied migrations:

1. `20261021100000_member_profile_poster_layout.sql`: optional ordered layout and existing save/projection wrappers.
2. `20261021140000_member_profile_poster_controls.sql`: locks, surfaces and banner theme.
3. `20261021140001_member_profile_poster_pattern.sql`: background-icon opacity, social-card bounds and v1/v2 compatibility. The CLI-created file was sequenced after the already-applied controls migration because the CLI's UTC filename preceded that existing migration.

4. `20261021140002_member_profile_poster_visibility_gradient.sql`: poster-only visibility and nullable gradient, preserving v1–v3 inputs. Its CLI-generated timestamp was sequenced after the applied predecessors.

Each targeted apply used the configured project, backed up function definitions/ACLs, checked a rolled-back dry run and recorded the exact SQL in migration history. Member rows, existing public fields and release settings were unchanged. The configured runtime adapter verified Save, exact retry and public projection with an authenticated-role RPC transaction that was rolled back. This is not authenticated-browser or deployed-site acceptance.

5. `20261021140003_member_profile_poster_connections.sql`: a ninth Connections layer; older layouts gain it without changing their existing layers.

The current targeted operational script is `scripts/profile-poster-connections-db.mjs`. It accepts only its reviewed predecessor or its own already-applied function body; older operational scripts must not downgrade newer functions. Supabase's security advisor did not flag the poster helper. Existing private-schema RLS notices, intentionally exposed account/profile RPC notices and the existing password-protection setting were outside this change; no grants or auth settings were changed. Advisor explanations: [RLS notices](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy), [public function notices](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable), [authenticated function notices](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable), [password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).

## Verification — 21 October 2026

```sh
node --conditions=react-server --import ./tests/register-typescript.mjs --test tests/profile-poster.test.mjs tests/profile-poster-layout.test.mjs tests/profile-poster-artwork.test.mjs tests/profile-poster-socials.test.mjs tests/profile-poster-visibility.test.mjs tests/profile-poster-connections.test.mjs tests/profile-save-scopes.test.mjs tests/profile-draft-merge.test.mjs tests/profile-category-radar.test.mjs
node --conditions=react-server --test tests/profile-p3-boundary.test.mjs tests/profile-p7-boundary.test.mjs
node --conditions=react-server tests/profile-p2-database.test.mjs --poster-layout
```

38 focused tests, 12 security/API boundary tests, 32 disposable database groups, source-only TypeScript and targeted lint passed. An isolated Next.js production fixture built with the actual poster/editor and both API route handlers. Headless browser checks covered desktop/mobile mouse, keyboard and touch movement; locks; single-step stack changes; surface opacity without text fading; theme/pattern persistence; save/discard/reopen; direct PNG export; no-scroll geometry; Jett/Killjoy; long names; empty/no-character state; missing-artwork retry; font parity and focus return. The actual public profile on port 3001 produced a 2700 × 3600 PNG with six game rows, four social counts and the saved JioSaavn song title, artist and cover, with no export request failures. Screenshots and exported PNGs were visually inspected.

The v7 browser checks additionally cover manual hide/unhide, hiding a locked layer, empty-card omission, random/custom gradients, independent theme/gradient inheritance, save/reopen, centered URL and the exact new default positions. A real public-data export simulates only an unset `posterLayout` in its read response to verify the default without rewriting the member. The hosted runtime Save/public-projection check for visibility and gradient is rolled back.

Evidence: `output/qa/poster-v7-*.log`, `output/qa/poster-v7-*.png`, `output/qa/profile-poster-v7-build.log`, and `docs/accounts/profile/evidence/poster-{controls,pattern,visibility}-*.json`. Fixture save callbacks use local state; SQL persistence has separate disposable/rolled-back hosted evidence. The root typecheck includes older release snapshots under `output/`, so the reported source check uses `output/qa/profile-poster-typecheck.json`. No commit, push or website deployment was performed. The main local dev server remains on port 3001.

## Connections strip — 21 October 2026

The poster now includes a slim vertical pill containing only the logos from the visitor Connections section. Counted social profiles retain their separate card. Shared brand icons supply the marks; there are no visible names, handles, counts or heading. The strip grows with its contents and hides when empty. It has the same position, rotation, stack, lock, visibility and background-opacity controls as other layers. The default sits at the upper right, in front of the artwork. Legacy layouts append this layer and preserve their previous order and settings.

V8 verification: 38 focused tests, 32 disposable database groups, source TypeScript and targeted lint passed. The isolated production fixture built and passed a real PNG export with Discord, GitHub, Steam, Riot and Epic marks, single/empty states, hide/lock/move/rotate, Save/reopen and no-scroll mobile geometry. The actual public profile exported its GitHub logo with its existing saved layout. Hosted Save, exact retry and public projection were verified in a rolled-back runtime transaction. Evidence: `output/qa/poster-v8-*.log`, `output/qa/poster-v8-*.png`, `output/qa/profile-poster-v8-build.log` and `docs/accounts/profile/evidence/poster-connections-*.json`. No member rows were rewritten and no website deployment, commit or push was performed.

## Release candidate — 21 October 2026

The owner authorized Git push and production deployment. The release checkout starts from `origin/main` at `96ec66f` and first reconciles 53 files from the existing live deployment `dpl_GUk4qrvN8sJdsbZvckRCewjmp6Se`, whose source snapshot is `output/teddy-paint-release-20261020`. This preserves deployed font, SEO, avatar and homepage performance fixes without copying unrelated local drafts. The lightweight navbar repository projection is retained.

The Connections strip now uses dark marks on light cards and light marks on dark cards. Raster brand marks use the matching filter, and the X mark in Social profiles follows the poster theme. Browser checks confirmed computed colors and actual 2700 × 3600 PNG exports in both themes.

The complete clean release passes `npm run build`, `npm run typecheck`, targeted ESLint, 38 focused tests, 12 HTTP/security boundary tests and 32 disposable database groups. The five hosted migrations were applied earlier; this release does not reapply them. Deployment status and live checks are recorded separately after the build is published.

## Favorite Music and layer size — 21 October 2026

The poster music heading is now `Favorite Music`. Its selected song, artist, cover and pause icon are preserved. Each selected layer has a Size slider from 60% to 140%, scaling its content and selection handle together around the center. Locked, hidden and empty layers keep their existing edit restrictions. Reset all restores default sizes.

An optional numeric `scale` field extends version 5 layouts. Layouts without it render at 100% without rewriting saved rows. The client and private database normalizer reject nonnumeric or out-of-range sizes. The existing save RPC and public projection preserve valid sizes.

Supabase CLI created `20261021043306_member_profile_poster_scale.sql`; it was sequenced as `20261021140004_member_profile_poster_scale.sql` after the previously applied poster migrations. Targeted dry run, reviewed-hash apply and hosted runtime Save/retry/public-read checks passed. The runtime check was rolled back; member rows, grants and other functions were preserved.

Validation: 39 focused tests, 32 disposable database groups, typecheck, targeted lint and the full production build passed. Browser checks covered 60–140% geometry, matching selection bounds, lock, Save/reopen, PNG export and desktop/mobile panel geometry. Evidence: `poster-scale-db-*.json`, `poster-scale-hosted-runtime-20261021.json` and local `output/qa/poster-size-*` reports.
