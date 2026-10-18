# Profile experience specification

Current implementation and review evidence: [P1 reconciliation delivery](P1-RECONCILIATION-IMPLEMENTATION.md); exact engineering rules: [v2 contract](P1-CONTRACT-V2.md). Historical mockup descriptions below do not describe the current fixture.

Current product authority: [P1 revised requirements](P1-REVISED-REQUIREMENTS.md), agreed through owner Q&A on 13 October 2026. Conflicting layout, immutable username, cover/status, section audience and Publish/Unpublish requirements below are historical. Use the revised owner/visitor/global-save behavior and its pending completion checklist. Preserve compatible accessibility, error and privacy principles. Expanded P1 remains pending, not implemented.

Latest card/social refinement: the development fixture uses reusable ProfileCardComponent surfaces, an illustrative gaming calendar and sample friend/chat rail popovers. These do not implement friendship, messaging, real presence or provider activity. See OWNER-DASHBOARD-DESIGN for current visuals and verification limits.

Latest owner direction: the current [owner dashboard design study](OWNER-DASHBOARD-DESIGN.md) supersedes the old split editor/visitor mockup below. Owner dashboard is private; visitor design follows later. Refer to [expanded requirements](references/OWNER-DASHBOARD-REQUIREMENTS.md) for in-card priority editing, per-game manual progress, music and sourced artwork. Existing privacy/backend rules still apply; data contracts must be reconciled before persistence.

Status: release specification with a P1 development-only provisional design study; product screens/services are not implemented. Read [README.md](README.md), [P1-CONTRACT.md](P1-CONTRACT.md), [P1-DESIGN.md](P1-DESIGN.md) and [BACKEND-CONTRACT.md](BACKEND-CONTRACT.md). The owner explicitly deferred final visual design until functionality and supplied references; current appearance is not approved. P1 closes under that revised scope, without starting P2.

## Design foundation

Read `AGENTS.md`, `docs/design-defaults.md`, `src/components/company/company.module.css` and `src/components/ui/page-design.module.css` before designing. Use the About Us cream/dark treatment, its spacing, borders and type hierarchy. Body and controls use Arial/Helvetica. Reuse the existing editorial headings, shared navigation, and root footer. Preserve existing homepage, Realms and auth visuals.

Use Phosphor functional icons, with SSR imports in Server Components. Use third-party brand logos only through `src/components/brand-icons.tsx`. Brand icons indicate a platform, not a verified relationship. Decorative artwork must not imply stats or awards that do not exist.

Theme identifiers are `cream` and `mono`. P1-DESIGN/fixture tokens are provisional study values; the owner requested a later reference-based redesign. Preserve the identifiers and privacy behavior when revising their appearance. Member customization never changes site navigation, global fonts or other members' profiles.

## Routes and navigation

| Route | Audience | Experience |
| --- | --- | --- |
| `/account` | Owner | Existing account details and sign out, plus Edit profile and current publication state |
| `/account/profile/edit` | Owner | Profile editing and preview |
| `/u/[username]` | Anyone when published | Sanitized member profile |
| `/account/onboarding` | Signed-in member without onboarding | Existing username/consent setup |

Keep `POST /account/profile` intact. The editor must use the nested path because the existing path is a Route Handler. Signed-out owner-route requests follow existing auth behavior; missing onboarding follows existing onboarding behavior. Database outages show a retry state rather than falsely claiming onboarding is incomplete.

## Owner editor layout

Desktop uses a clear two-column workspace: editing sections on the left, a visitor preview on the right. The title is “Your profile”; the supporting sentence explains whether it is private or published. The preview is explicitly labelled “Visitor preview” and only shows fields that would be public. Private fields remain accessible in the editor.

Top controls: Back to account, publication badge, Save changes, Preview, and Publish profile or Unpublish. Show the real profile link only after a confirmed publication. Copy link reports clipboard success or provides a selectable URL if clipboard access fails. Opening the link uses the actual persisted URL, never an unsaved preview route.

On mobile, use a single column with Edit/Preview tabs and an accessible sticky action area that respects safe areas and never covers inputs or footer. Preview and all save errors remain reachable without horizontal scrolling. The page works at 320 CSS pixels. Do not shrink the whole desktop canvas to fit.

Editing sections, in this fixed editor sequence:

1. Identity: custom avatar, cover, display name, immutable username. Explain that attached identity images are visible with a published profile; turning off the cover hides it. Avatar removal uses the existing neutral fallback.
2. About: bio and manual status. Label status as a short message; it is not detected online presence.
3. Games: up to six favourite games; self-added Steam, Riot, Xbox and Epic account cards. Explain that entries are unverified and do not import achievements or activity.
4. Socials: supported platform links, with labels, inline validation and remove controls.
5. Appearance: approved theme, cover visibility, section order and public/only-me settings.
6. Publication: explicit audience explanation and publish/unpublish controls.

Use backend limits from the contract in input counters and hints. Keep counters useful without announcing every keystroke. Optional empty sections disappear from visitor view; there are no fake metrics or filler cards. Do not add future services as disabled public buttons. Future plans may be linked from owner documentation, clearly labelled as planned.

## Editing and privacy behavior

- Newly created profiles and section audiences start private. Explain exactly which populated sections will become visible before publishing; default-private sections are not silently made public by publishing.
- Username cannot be edited in this release. Show a read-only handle, not a disabled text field that suggests a future save will work.
- Each supported content section has “Public” or “Only me”. Friends-only is omitted until friendship permissions exist.
- Reordering supports drag with pointer input and explicit Move up/Move down buttons. Persist only known section IDs, without duplicates. Maintain keyboard focus on the moved section and announce its new position.
- Preview renders the same allowed fields and transformations as publication. For unsaved data, use the authenticated preview contract; no draft content is written to the public projection or exposed through a public URL.
- Save persists the complete validated draft with its expected revision. If already published, a successful save updates visible content atomically. State this near Save: “Saved public changes appear on your profile.”
- No automatic save in the initial release. Mark unsaved changes; navigation presents Stay/Discard choices. Browser exit warnings are best effort, not a guarantee that drafts survive.
- On save failure, retain the draft. A revision conflict offers Reload saved version or Keep editing; it must not silently overwrite a newer save. Do not implement Force overwrite without a separately reviewed contract.
- Invalid fields get nearby messages and an error summary that links to them. Preserve valid inputs. Save completion is announced without moving focus unexpectedly.

## Upload and crop flow

Select file → local crop preview → confirm crop → server validates, normalizes and runs the reviewed automated moderation check → ready image preview → Save attaches the asset. The current saved image remains until its replacement succeeds and is saved. After successful replacement Save, the server promptly cleans up the old unreferenced image under the owner's P0 storage decision; no recovery history is promised.

Show accepted formats and size limit before selection: static JPEG, PNG or WebP, up to 2 MiB. Avatar crop is square; cover crop matches 1600:600. Provide labelled crop controls that work without dragging, such as zoom and position inputs. Respect image orientation and show a clear Remove/Cancel choice. Do not require an avatar or cover to publish.

Use upload progress only when real progress is available; otherwise use an indeterminate uploading state. Do not display invented percentages. Cancellation/failure preserves other draft fields and the existing saved image. Explain quota/retry errors with the next possible action. If normalization or storage is unavailable, say the image could not be saved and allow the user to continue without replacing it.

An uploaded but unsaved image is a staged asset, not published content. Removing a staged image uses the owner-only asset endpoint. Removing an attached image is an ordinary profile save; the client does not delete a currently attached object directly. Do not expose storage paths or accept arbitrary remote image URLs.

## Publish and unpublish flow

```mermaid
flowchart TD
  A[Authenticated owner opens editor] --> B{Saved profile exists?}
  B -->|No| C[Edit private draft]
  B -->|Yes| D[Load saved content and revision]
  C --> E[Save validated private profile]
  D --> F{Changes made?}
  F -->|Yes| G[Preview and save changes]
  F -->|No| H{Currently published?}
  E --> H
  G --> H
  H -->|No| I[Review visible sections and confirm Publish]
  I --> J[Server creates public projection]
  J --> K[Public link is available]
  H -->|Yes| L[Keep published or choose Unpublish]
  L -->|Unpublish| M[Confirm removal of public access]
  M --> N[Server removes public projection]
  N --> O[Profile remains saved and private]
```

Publish operates on saved content. If the draft is dirty, require Save changes first; do not silently discard it or publish a mixture of versions. The confirmation preview shows the actual sections and identity images to be exposed. Success creates the public link only after the server confirms publication.

Unpublish confirmation explains that future requests to the public URL will be unavailable and saved profile content remains in the account. After success, remove the public sharing controls. Do not promise to erase screenshots or copies visitors already made. Existing open views may retain their rendered content; new profile/media requests must enforce current publication and visibility.

## Visitor profile

Header contains saved avatar/fallback, display name, canonical handle, optional cover and manual status only when visible. Follow with the owner's allowed section order. Game cards carry a visible “Self-added” label. Social links are ordinary external links with accessible platform names, safe URL validation and no embedded tracking widgets. Use a sensible external-link policy and `rel` attributes.

Private, unpublished, unknown and disabled-profile requests use the same unavailable/not-found experience. Do not reveal whether an unpublished member exists. Backend outages use a service-unavailable experience instead of being cached as a missing member. Public HTML, metadata, React Server Component payloads and APIs must all contain only the visitor-safe projection.

Initially use `noindex` metadata and omit profiles from sitemap/directory. Generic metadata must not leak a private bio or media URL. Public profiles do not show email, sign-in providers, consent, wallet balance, internal IDs or future fabricated badges. Friend/chat/invite controls arrive only with working backend permissions in later phases.

## Required state inventory and review

P1 mockups and P4 implementation must cover: loading; first private profile; saved private; dirty draft; image uploading/failure; field errors; saving; saved confirmation; revision conflict; expired session; service outage; published with public content; published with all optional sections hidden; publish pending/failure; unpublish pending/failure; signed-out visitor; unavailable profile.

Disable only the relevant action while it runs, prevent duplicate submission, and do not trap the user after failures. Dialogs have accessible names, initial focus, keyboard traversal, Escape where safe and return focus. Use reduced-motion behavior and avoid continuous decorative animation. Test touch scrolling, long names/links, empty sections, all-hidden sections and zoom to 200%.

Acceptance is based on real persisted content: edit → save → reload → preview → publish → signed-out visit → hide a section → verify absence → unpublish → verify unavailable, including image URLs. Local screenshots alone do not prove authorization or persistence.
