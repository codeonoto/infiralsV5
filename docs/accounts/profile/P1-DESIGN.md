# P1 profile and editor design review

Historical P1 study. The current fixture has been replaced by the later explicitly authorized [owner dashboard design study](OWNER-DASHBOARD-DESIGN.md), using supplied references and owner-only scope. The original code and evidence remain available as historical artifacts; they are not the current appearance.

12 October 2026. Study route: development-only `/dev/profile-design`. Entry point: [README](README.md). Frozen data rules: [P1-CONTRACT](P1-CONTRACT.md). Owner visual decision: **current direction not approved; final design explicitly deferred**. The owner wants substantial changes toward a modern, professional gaming feel and will supply references after functionality. P1 closes as contract/provisional-study work under this revised scope. Do not turn the fixture into approved product UI or advance phases automatically.

## Visual direction

Reuse `page-design.module.css` and actual root display/editorial/mono font variables; body and controls are Arial/Helvetica. Compact cream account workspace: canvas #f4f1e9, content #fffdf7, border #d4d0c6, text #111, muted #444, yellow #fff100 identity fallback, green #1eaa62 focus from the shared module. Corners: 32px panels, 24px avatar, 14px controls. Form rhythm: 24px label-group gap, 8px label/input gap; 16px inputs; 44px minimum controls. Existing navbar/footer render once via root layout, with no changes to either.

`cream`: cream profile, pale grey-green sample cover placement, dark text. `mono`: #151515 profile, #292929 cards, #333 cover, white text and #bcbcbc secondary text. Both retain yellow avatar fallback and shared fonts. Theme is scoped to profile content; site navigation and editor stay cream. Cover placement and initial avatar are neutral samples, not generated/uploaded images.

Desktop: fluid gutters, editorial title, publication/unsaved status, two-column edit/visitor-preview workspace; right preview stays visible while reading editor. Six editor groups follow UX-SPEC. Visitor page uses one readable column. Mobile ≤700px: 16px account gutters, one-column Edit/Preview buttons, natural-sized text/controls, wrapping actions, no reduced desktop canvas. Order controls stack title above audience and 44px arrow buttons at 320px. No continuous animation; reduced motion disables local transitions. No invented badges, friend/chat buttons, statistics or activity.

## Review walkthrough

1. In Review state select First private profile, then Saved private. Inspect identity-only defaults and Only me section audiences.
2. Select Unsaved changes, edit text, select theme, adjust audiences and move sections. Preview shows sample public/nonempty sections. This local illustration does not prove the future database projection.
3. Select Crop image / Uploading image / Upload failed. Review labelled zoom/position placements, indeterminate feedback and preservation copy. No file is processed. Avatar square and cover 8:3 production crops are defined in the contract; fixture shows cover placement only.
4. Select Field errors, Revision conflict, Expired session and Service outage. Review nearby errors and recovery choices. No missing-profile fallback on service outage. Saving/Saved confirmation are presentation states only.
5. Select Saved private, open Publish profile. Review exact visible sample sections/identity copy, Back/confirmation actions, Escape and focus return. Unsaved sample cannot publish. Publication creates no real URL.
6. Select Published. Review saved-public-change notice, inactive link placement, Unpublish confirmation and already-published Save design. Unpublish pending/failure retain publication until confirmed.
7. Select Signed-out visitor, Published / all hidden, Empty sections, Long content and Unavailable profile. Private/unknown/disabled profile uses one unavailable screen. Empty optional modules disappear; identity remains. Optional empty-state annotation is fixture review copy and should not be added as filler to the P5 visitor.

The fixture includes loading, first/saved private, dirty, uploading/failure/crop, field errors, saving/saved, revision conflict, expired session, outage, published/all-hidden, publish/unpublish pending/failure, signed-out visitor, unavailable, empty and long-content views. Real slow/offline transport, browser-exit warning, uploads, clipboard, persistence and media privacy remain future implementation checks.

## Review gate

The owner review is recorded in PHASE-LOG: final visual design was explicitly deferred, not accepted. Current tokens/layouts are study values, not a locked new page-specific direction. Later functionality work can use existing project conventions, with final visual work based on the owner's future references. The data/endpoint contract remains frozen; visual revision must preserve privacy and truthful states. No product route, migration, bucket, account feature flag, provider configuration or deployment is introduced by this study.

## Captured study evidence

- [Desktop editor](evidence/p1-desktop-editor.png), [desktop context](evidence/p1-desktop-review.png), [Mono study](evidence/p1-desktop-mono.png).
- [320px editor](evidence/p1-mobile-editor-320.png), [320px visitor](evidence/p1-mobile-visitor-320.png), [desktop visitor](evidence/p1-desktop-visitor.png).

All content is synthetic. Screenshots show presentation only, not persisted data or authorization.
