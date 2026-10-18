# Current Phase 1 review

Follow-up: the implementation closure items identified below are addressed in [P1 closure](P1-CLOSURE-20261014.md). This audit is the historical before-fix record; final owner visual sign-off remains pending.

14 October 2026. Current source and running development fixture reviewed against the owner Q&A and subsequent UI changes. No implementation/backend advancement during this audit.

## Result

Owner frontend and local interactions are substantially delivered. P1 remains open for the design gaps below and final owner visual approval. The fixture is not a live public-member service.

## Delivered

- Required Display name/private DOB; optional private First/Last name, Bio/pronouns/location; local DOB lock and correction state.
- Separate local 90-day username rename; global Public profile Save/Cancel, owner draft/visitor snapshot, internal draft retention and exit warnings.
- Avatar crop/removal, characters, gradients/theme, six favourite display slots and separate My Games interactions.
- Nine social/five gaming manual provider choices, verification editor review states; Spotify link and official player/fallback.
- Local friend request/accept/decline/cancel, private groups, block/unblock and visitor friend-state designs.
- Saved visitor Overview with adapted homepage navbar/footer and no dashboard rails.
- Current card arrangement, centered empty states, aligned utility/avatar edges and writing-field focus shade.

## P1 closure items

1. First Save copy does not explain that Overview becomes publicly accessible. `profile-public-profile.tsx` only says to save changes. Add a concise first-setup explanation.
2. Verified green badges are shown only as editor examples in `profile-connection-settings.tsx`. `ProfileConnection` and the public projection have no verification presentation field, and Overview social/gaming cards render no badge. Design owner/visitor badge presentation with explicit synthetic proof; future real proof must remain server-owned.
3. Visitor header avatar in `profile-visitor.tsx` is conditional on an image. No initials fallback appears after photo removal, although the owner rail has it.
4. Birthday control was removed by the owner's later UI instruction. Earlier opt-in requirement and `birthdayWishes: false` model remain, but no control enables it elsewhere. Reconcile its new location or explicit deferral; do not restore the removed Public profile control without direction.
5. Refresh current acceptance documentation after corrections, then rerun populated long-content and full visitor flows on narrow screens. Today's narrow check covered the current Appearance panel, not every populated state. Final owner visual approval remains separate.

## Later-phase services

Database persistence, private storage/uploads, canonical username/login reservation, actual `/u/[username]`, real friend delivery/block enforcement, provider callbacks/photo import and DOB support delivery remain later backend work. XP/rewards/chat/2FA/coins/billing are intentionally deferred. Screenshots and model tests do not prove RLS, persistence or external-account ownership.

## Fresh verification

- Typecheck and production build passed, Next.js 16.4.0.
- Full lint: zero errors, one existing unused `source` warning in `scripts/import-profile-game-catalog.mjs`.
- Profile test files: 23 passed; owner-dashboard interaction tests: 4 passed; account-navigation tests: 2 passed. Total 29 selected checks passed. These are helper/model checks, not live service integration tests.
- Current editor inspected at 1280×720 with no document horizontal overflow. Current Appearance panel at 320×720 had document width 320.
- Build inventory contains no `/u/[username]` route. Development/noindex guard inspected; no fresh served-production 404 probe.
- Earlier detailed owner/visitor interaction evidence remains recorded in P1-RECONCILIATION-IMPLEMENTATION.md; it was not all rerun in this audit.

Next step: finish P1 closure items and owner review. No P2 authorization is inferred.
