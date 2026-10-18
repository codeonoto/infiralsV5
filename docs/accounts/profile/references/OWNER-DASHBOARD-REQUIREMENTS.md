# Owner dashboard requirements intake

12 October 2026. Owner-supplied requirements, initially recorded before implementation. The later owner request explicitly authorized the **designing part**; the design-only hold was lifted. Backend/provider/deployment work remains unauthorized. See [current design study](../OWNER-DASHBOARD-DESIGN.md). This intake is not an implemented service or silently revised P1 API contract.

## Audience and delivery sequence

- The dashboard described in the supplied references is private and visible only to the member whose account it belongs to.
- Complete the owner experience first. Design/build what another person sees when visiting that member afterward, under a separately defined visitor scope.
- Do not expose owner dashboard stats, playlists, linking controls or drafts through the old public-profile projection by default. Later visitor visibility requires explicit decisions and authorization checks.
- Preserve existing login, onboarding, consent and private account boundaries. A visually hidden dashboard is not sufficient ownership protection.

## Editing directly in cards

- Profile/content editing belongs within this dashboard, not solely on a separate editing page.
- A favourite-games card has an edit icon. Clicking it enables priority editing; the owner drags games into their preferred order, then explicitly saves.
- Successful Save changes the card's persisted game order. Until Save succeeds, treat reordering as a draft; failure preserves edits and the prior saved order.
- Provide a Cancel/reset choice and accessible keyboard/touch ordering alongside pointer drag, without changing the requested interaction.
- Keep game priority distinct from section order; reordering favourite games must not reorder dashboard sections accidentally.

## Per-game menu and account linking

- Clicking an individual game card opens a menu/panel for that game.
- Offer a relevant Steam, Epic or Xbox account-linking path only where the platform, game and supported authorization flow actually permit it.
- Desired fetched data: completion percentage, playtime, achievements unlocked and total available achievements.
- Account linking and authenticated provider data import are different from the existing self-added game-account text cards. A typed handle is not a verified connection.
- Platform/game feasibility, permissions, data availability, refresh timing, private profile behavior and safe credential/token handling require research before a provider integration is promised or designed as working.
- Missing/unsupported data must remain unavailable or use an explicitly manual fallback; never fill graphs with invented data.

## Manual fallback

- If linking or a particular statistic is unavailable, allow the owner to set supported stats manually.
- Completion: draggable slider from **0 to 100%**.
- Achievements: draggable slider from **0 to 100%** for manual achievement progress.
- Playtime: draggable range selector with the requested buckets **10+, 50+, 100+, 500+, 1000+ hours**.
- Label manual values as self-reported. Preserve the distinction between a playtime bucket and an exact provider-measured duration.
- Do not infer an unlocked/total achievement count solely from a manual percentage. Manual count inputs, unknown/not-set behavior, below-10-hour handling and initial values remain TBD rather than invented requirements.
- Slider controls must also support keyboard and a clear readable current value. Opening a menu or dragging a slider does not publish or save implicitly.

## Connected visual/content brief

Use the [reference collection](README.md): cream/yellow gradients, left icon-and-label sidebar, coordinated dashboard cards, game artwork/character cutouts, played/current games, monthly activities/graphs, Spotify playlist and new-game suggestions. Data origins and supported integrations are not yet established. The modern/professional gaming visual direction replaces treating the old provisional fixture as approved UI.

## Before implementation

Reconcile this owner-dashboard-first scope with README/UX/API contracts in the next authorized planning/implementation step. The original P1 plan's separate editor route, fixed favourite-games names-only model, provider set and simultaneous public-profile work must not be assumed to cover these new requests. No visitor implementation, provider configuration, OAuth permissions, migration, application code or deployment is authorized by recording this intake.

## Later design authorization and asset correction

The owner authorized starting design, then clarified: do not generate new character artwork. Users will choose their favourite game's assets from a cloud game-asset library. The current study may show sourced catalog samples and an asset-picker interaction; it must not represent the future library, provider sync or persisted owner data as implemented. Visitor design remains deferred.
