# Owner editor refinements, 15 October 2026

Owner scope: update the working site at localhost:3001 and its connected backend/database. The owner will push GitHub themselves. No website/Worker deployment, GitHub push, provider setup or paid service change is authorized or performed.

## Delivered behavior

- Profile avatar diameter is reduced by exactly 2% (48 to 47.04 desktop, 36 to 35.28 mobile). Its center aligns with the social rail. A shared navigation margin that shifted the avatar by 8px is overridden only inside the profile toolbar. Coin, cart and bell heights match, and utilities align to the content edge.
- Desktop and mobile share the order Overview, Public profile, Progress, My Games, then Socials and the existing settings/reward groups.
- Public profile fits the desktop canvas and mobile workspace without an outer editor scrollbar. Detail regions scroll inside their own cards when necessary, preserving keyboard access to all fields. Spotify and confirmation occupy a smaller bottom row; confirmation actions share one row. Mobile Profile uses full available width.
- My Games additions, edits, favourites and removals call the existing authenticated library PATCH immediately. Success updates the saved snapshot and revisions. Failures retain changes with recovery; interrupted outcomes retain the exact request key for retry. There is no routine Save My Games action. Profile favourites and profile content retain their explicit atomic Save boundary.
- Notifications use category cards: Account and profile, Community, Games and rewards. Subcards match their category. Community and games switches persist through the independent preference revision. Birthday preference remains saved but birthday delivery is planned. Releases/rewards are accurately labelled coming soon.
- The authenticated bell loads a private activity feed from successful operation receipts and current incoming friend requests. Account activity remains visible; saved community/games preferences filter optional categories. Each notification opens the relevant section. Entering Socials refreshes current contacts while preserving unsaved groups. This is in-app activity, not an email/push-delivery or complete security-audit system. Receipt-backed activity follows existing receipt retention; it is not permanent notification history.
- Killjoy and Jett have approved database gallery entries and matching supplied WebP assets. Both can be selected, saved, reloaded and included in the safe public projection.

## Database change

Migration: `supabase/migrations/20261015060000_member_profile_notifications_gallery.sql`.

Adds a bounded `notifications` preference object and a four-argument preference RPC with independent revisions, input validation and durable request replay. The three-argument birthday RPC remains compatible. Existing owner-only RLS stays intact; anonymous function execution is denied. Adds the two character IDs without changing existing gallery rows.

The configured hosted Supabase project received this additive update after the disposable database checks and a hosted transaction/rollback dry-run passed. Fingerprints verified existing content, library, state and release settings were unchanged. No member profile or game library was edited to demonstrate the feature on the real owner account.

Evidence:

- [Hosted dry-run](evidence/editor-refinements-db-check-20261015.json)
- [Hosted apply](evidence/editor-refinements-db-apply-20261015.json)

## Verification

- 29 disposable PostgreSQL groups passed, including new preference ownership, malformed-input rejection, replay, stale revision and both character saves.
- 24 authenticated browser groups passed using disposable real Auth/PostgreSQL/PostgREST/Storage/S3 services, including game autosave/reload, notification filtering/persistence, cross-member feed isolation, responsive containment/alignment, dark theme, keyboard/Escape, conflicts and response-loss recovery. Test moderation approval and failure interception remain explicitly injected test cases.
- 27 API/service groups passed. 17 focused model/boundary tests passed.
- Responsive measurements passed at 1920×1080, 1440×900, 900×650, 390×844 and 320×740. Tests use reduced motion. Real signed-in localhost UI was also inspected without saving test changes to that account.
- TypeScript passed. ESLint: zero errors, one existing unused-variable warning in the game-catalog import script.
- Production compilation passed during implementation. A final repeat was blocked by a separate existing `next build` process; that process was preserved. Final TypeScript, lint and full browser/API checks passed after the remaining changes.

[Final verification record](evidence/editor-refinements-verification-20261015.json).

The service harness uses available ports so it cannot replace another workspace service. Older contact-refresh test selectors were updated to the current UI. Failed initial attempts (occupied service port and the measured avatar-margin error) are excluded from the final passing evidence.

![Responsive editor](evidence/profile-editor-refinements-1920.png)

![320px editor](evidence/profile-editor-refinements-320.png)

Production launch gates outside this requested change remain separate. `infirals.in` was not deployed or modified by a website release.
