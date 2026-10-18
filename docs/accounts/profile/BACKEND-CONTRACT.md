# Profile backend contract

**Section autosave amendment, 15 October 2026:** [Saving split and verification](SECTION-AUTOSAVE-20261015.md) supersedes the earlier atomic editor Save UI. Profile Save/Cancel now affect identity only. Character, connections, Spotify, appearance and favourites save automatically using saved identity and the existing revision/idempotency boundary. Visitor is in the title row; Confirm changes is removed and favourite editing expands into its space. No schema or deployment/push change.


**Visitor action and bottom-edge fix, 15 October 2026:** [Follow-up verification](EDITOR-VISITOR-ACTIONS-20261015.md). The real editor now uses a Visitor link to the saved `/u/<username>` page in a new tab. The draft-preview dialog was removed; conflict recovery remains. Confirmation controls have bottom clearance, card shadows are no longer cropped, and cart/bell are true circles on desktop/mobile. No database change, push or deployment was needed. This supersedes earlier instructions describing a Private preview button.


**Editor refinements, 15 October 2026:** [Delivery and verification](EDITOR-REFINEMENTS-20261015.md) records responsive toolbar/public-editor fit, shared desktop/mobile Public profile order, database-backed My Games autosave, grouped notification preferences with a private activity bell, and enabled Killjoy/Jett gallery entries. The additive migration was applied to the configured hosted backend under the owner's explicit database authorization; content, library, state and release settings were preserved. Website deployment and GitHub push remain prohibited. This amendment supersedes older manual My Games Save and birthday-only notification UI instructions.


14 October P2 delivery: [database mapping and verification](P2-DELIVERY-20261014.md) defines implemented SQL names, grants and lifecycle for contract v2. Birthday preference has its own mutation; canonical username is the existing account column; successful profile Save atomically provides safe Overview. **P2 service gate passed locally**, with [completion evidence](P2-COMPLETION-20261014.md); no application API/uploads/provider integration or live migration is claimed. Launch limits remain TBD/fail-closed. Historical publication/cover/audience schema below is not the delivered design.

Exact revised specification: [P1-CONTRACT-V2.md](P1-CONTRACT-V2.md). Historical table/API proposals below must be reconciled with its no-Publish/no-cover public-save model, username reservations and added private identity/friendship domains before any authorized migration.

Reconciliation notice, 13 October 2026: [P1 revised requirements](P1-REVISED-REQUIREMENTS.md) supersedes conflicting product/schema/API proposals below. Explicit Publish/Unpublish and cover operations are retired requirements; canonical username rename/reservation, private identity fields, public saved Overview, verified connections, friendship/groups/blocking and global profile-save need exact revised engineering contracts before P2. Keep compatible ownership, server validation, safe projection, atomicity, concurrency and media protections. No proposed schema/API in this document is authorized to be applied by this Q&A.

Status: backend implementation plan; no SQL or API in this document has been implemented/applied. P1 is authorized for contract/design only. [P1-CONTRACT.md](P1-CONTRACT.md) now freezes exact field IDs, enums, normalization, bounds, request/reply/error shapes and public DTO; it supersedes engineering placeholders below, while the permission/transaction/privacy requirements remain mandatory. Quota budgets, moderation setup and isolated environment remain later-phase prerequisites. See [README.md](README.md) for phase gates.

## 1. Ownership and data separation

Supabase user UUID is the internal owner identifier. Every owner operation verifies the session on the server and derives its owner from the authenticated context; request bodies must not supply a target member UUID. SQL mutation functions derive the caller from `auth.uid()`. A member can never grant themselves verified status, a role, points or another person's asset through profile input.

Keep the current `account_profiles` table private and unchanged. Its username anchors the public URL; its email preference, consent times and Discord identity-related field never enter the public DTO. Auth email is read only in the existing private account area.

Proposed new tables:

| Table | Purpose and key fields | Exposure |
| --- | --- | --- |
| `member_profiles` | `user_id` PK/FK to existing onboarding profile; editable content; theme/section order/visibility; publication state; monotonically increasing revision; timestamps | Owner SELECT only; no direct client writes |
| `published_member_profiles` | Username key; explicit visitor-safe columns; selected avatar/cover asset IDs; revision and publication timestamps | No direct anon/auth table access; narrowly scoped public reader RPC |
| `member_profile_assets` | Random asset ID; owner; avatar/cover kind; server-generated storage key; pending/ready/delete-pending state; normalized MIME/size/dimensions; timestamps | Owner metadata SELECT only; reserve/delete ownership checks; finalization server-only |
| `member_profile_operations` | Owner/request key, operation kind, normalized request hash, status/result revision or asset ID, attempt timestamp and expiry | Private operation receipts for durable quotas, retries and minimal audit; no public feed |

These names are proposed, not existing. The implementation must keep one clear migration and type mapping; any renamed table/field must be reflected in all four plan files before dependent phases continue.

An owner profile is created lazily by an explicit owner mutation after completed onboarding. GET requests do not create records. Before the first save, owner GET can return a deterministic default profile based on the existing username, with `exists:false`, revision 0 and publication state private. This is not a database error and not a fabricated existing row. A query failure must return a failure state, not default data.

## 2. Field contract

The limits below are proposed engineering defaults. Validate in both the API and the database write boundary because clients can call permitted RPCs directly. Length counters use the same Unicode code-point semantics as PostgreSQL `char_length`, with additional UTF-8 byte limits for request/resource protection.

| Field | Rule/default | Public behavior |
| --- | --- | --- |
| `username` | Existing 3–24-character canonical handle; immutable here | Public identifier only after publication |
| `displayName` | Trimmed plain text, 1–40 characters; default username; maximum 160 UTF-8 bytes | Required identity field on a published profile |
| `bio` | Plain text, maximum 500 characters | Included only when About is public and nonempty |
| `statusMessage` | Plain text, maximum 120 characters | Included only when Status is public; manual status, not live presence |
| `favouriteGames` | Up to 6 unique plain-text names, each 1–60 characters | Public only when its section is enabled; no invented rank/stats |
| `socialLinks` | Up to 6 entries; allowlisted platform, label ≤40, safe URL ≤512; unique platform for MVP | Only the published subset; no automatic verification |
| `gameAccounts` | At most one card each for Steam, Riot, Xbox and Epic; handle ≤80; optional safe Steam profile URL | Self-added label fixed by server; no token/stat fields |
| `themeId` | `cream` or `mono`; default `cream`; no custom CSS; final appearance deferred by owner | Theme follows allowed public projection |
| `sectionOrder` | Exact unique permutation of `about`, `status`, `favouriteGames`, `socials`, `gameAccounts` | Public renderer uses filtered order of visible/nonempty sections |
| `sectionVisibility` | Exactly those supported section IDs mapped to `public` or `private`; default all private | Private sections are omitted from output, not hidden with CSS |
| `avatarAssetId` / `coverAssetId` | Nullable references to ready, correctly typed assets owned by this member | Profile identity media is visible when attached to a published profile; no private path is returned |
| `showCover` | Boolean, default true | Hidden cover is absent from projection and public media access |
| `publicationState` | Private initially; changed only by explicit publication operation | Public route exists only while a published projection exists |
| `revision` | Server-issued integer, initially 0 for defaults; increases on each saved mutation | Used to prevent stale overwrites; never client-assigned |

Social allowlist proposal: YouTube, Instagram, X, Twitch, GitHub and Discord profile links. Use `https` only. Parse and normalize URLs, reject credentials, script/data protocols, unsafe/control characters and unexpected hostnames; apply platform-specific paths where meaningful. Use `noopener noreferrer` and `nofollow ugc` for public external links. Do not fetch the submitted URL or render its HTML. Discord profile links need the correct numeric user-ID shape, but this still does not verify ownership. Do not accept arbitrary iframe, embed or shortener URLs.

Use JSON only for bounded link/game entries and the fixed section settings; reject unknown keys and excessive nested payloads. The migration must enforce allowed keys, counts, types, enum values and length limits as well as API validation. Never accept arbitrary JSON that later becomes a public response.

## 3. Public response contract

The visitor DTO is an explicit allowlist. Example shape, not sample user data:

```text
username, displayName, themeId,
avatarUrl?, coverUrl?,
visibleSections: [
  { id: about, bio },
  { id: status, statusMessage },
  { id: favouriteGames, games },
  { id: socials, links },
  { id: gameAccounts, accounts: [{ provider, handle, label: Self-added, url? }] }
],
publicationRevision
```

Exclude auth email, internal owner UUID, marketing/terms fields, provider identities/tokens, asset storage paths, operation receipts, unpublished content and hidden fields. Do not use `select('*')`, spread a private row into a public object, expose an owner editor response to visitors or attach hidden fields to metadata/structured data. Unknown/private profiles produce the same public not-found response.

The database public-projection builder is the authoritative field filter. A narrowly scoped `get_published_member_profile(username)` function reads only the sanitized projection and returns its fixed DTO. It validates a single canonical username and accepts no wildcard/list/select-column argument. Publish/save functions and the owner-only preview function use the same projection logic. The Next.js data access layer is server-only and maps explicit fields rather than sending full rows to Client Components.

Public DTO, SSR HTML and client-visible data must agree. An outsider calling the public reader RPC directly must still receive only the visitor-safe projection; bypassing Next.js must not bypass privacy.

## 4. Permission matrix

| Operation | Anonymous | Member A, own data | Member B, A's data | Privileged server |
| --- | --- | --- | --- | --- |
| Existing private onboarding row | Deny | Current owner-only SELECT | Deny | Existing authorized server use only |
| `member_profiles` SELECT | Deny | Allow | Deny | Restricted maintenance |
| Direct INSERT/UPDATE/DELETE on profile tables | Deny | Deny | Deny | Controlled server/SQL maintenance |
| Authenticated owner save/publish/preview RPC | Deny | Allow after strict validation | Cannot target A | Not used as a blanket public write path |
| Direct published-projection table SELECT | Deny | Deny | Deny | Projection maintenance |
| Public profile reader RPC | Published DTO only | Published DTO only | Published DTO only | Same visitor projection for public delivery |
| Raw bucket/object read/write/list | Deny | Deny through public SDK | Deny | Narrow server-only storage module |
| Asset owner metadata read | Deny | Allow | Deny | Upload/cleanup module |
| Asset reservation | Deny | Own namespace + durable limits | Deny | Controlled upload route |
| Asset finalization | Deny | Deny | Deny | After successful normalized object upload |

Enable RLS and set grants explicitly. Revoke implicit/public function execution before selectively granting it. Pin the search path and fully qualify relations in any `SECURITY DEFINER` helper. Public reading must not be implemented as an unrestricted definer view over private rows. Audit function ownership, execute grants and direct REST behavior, not just page-level guards.

Authenticated write functions reject missing `auth.uid()`, nonexistent onboarding records, unknown fields, invalid enums, stale revisions, foreign assets and forged verification state. No owner writes can change username, terms version, marketing preference, permissions or any Auth row.

## 5. API operations and failure responses

All owner responses use `Cache-Control: private, no-store`. Public profile and media delivery use no-store for the first release as well, avoiding shared caching of privacy changes. Keep authentication/secret helpers out of browser bundles. Check same-origin mutation requests using the actual origin, with body byte limits enforced while reading; do not trust `Content-Length` alone. A JSON content-type mismatch fails early.

| Endpoint | Contract |
| --- | --- |
| `GET /api/member-profile` | Verified owner + completed onboarding; saved editable DTO or safe defaults with revision 0; never creates a row |
| `PATCH /api/member-profile` | Complete normalized editable payload + `expectedRevision` + unique `requestKey`; atomically save and, if already published, replace the public projection |
| `POST /api/member-profile/preview` | Owner-only unsaved payload projection; no profile/publication write; validate referenced media ownership |
| `POST /api/member-profile/publication` | `publish` or `unpublish`, expected revision and request key; first publication is deliberate |
| `POST /api/member-profile/assets` | One avatar or cover file per request; server session, quota, validation, normalization and private staging |
| `DELETE /api/member-profile/assets` | Owner-only staged asset removal by random asset ID; cannot remove another member's or an attached asset through this action |
| `GET /api/profile-media/[assetId]` | Owner can read a ready own asset; visitors only a currently attached visible published asset; otherwise same 404 |

JSON save/preview body limit: 16 KiB. Reject invalid/unknown fields rather than partially persisting them. Proposed normalized error shape: stable code, safe message and optional field errors; no raw SQL/provider errors or secret values.

- 401: session missing/expired.
- 403: cross-origin or disallowed owner action.
- 404: disabled feature or unavailable public profile/media, with endpoint-appropriate generic text.
- 409: `REVISION_CONFLICT` or conflicting reuse of an operation key; preserve edits.
- 413: request/file too large.
- 415: unsupported content/file type.
- 422: invalid fields/image dimensions.
- 429: durable rate/quota exceeded, with retry information.
- 503: database/storage/network temporarily unavailable; do not redirect to onboarding or return fake empty data.

The existing onboarding endpoint can retain its current validation status codes; the new contract is not permission to rewrite auth errors for consistency.

## 6. Transactions, retries and privacy changes

- A save transaction checks the expected revision, validates the complete new owner state and referenced assets, then writes the owner state. If currently public, it replaces the sanitized projection in that same transaction and advances both revisions.
- First publish reads a saved valid owner record, validates required identity/media and builds the projection atomically. Do not publish unsaved editor changes implicitly.
- Unpublish deletes the public projection and changes publication state atomically. Keep owner data/media for editing; unpublish is not account deletion.
- A stricter section visibility or hidden cover setting updates the public projection in the same successful save. Do not leave an old public snapshot live after the UI says it was hidden.
- Durable operation keys are scoped to owner + operation and normalized payload hash. Repeating the same successful request returns the original result; the same key with different data returns a conflict. Define how retries of incomplete/failed uploads resume or fail safely.
- Different editing tabs use optimistic version checks. A late save cannot overwrite a newer publication/privacy change. On conflict return the latest revision, not another member's data.
- Retain operation receipts for a proposed 7 days, without full bios/links/files or credentials. Quota accounting must count resource-consuming failed attempts and resist concurrent requests; implementation must prove the limiter works across instances.

## 7. Avatar and cover pipeline

Accepted first-release inputs: static JPEG, PNG and WebP, maximum 2 MiB per image. No SVG, animated GIF/WebP, HEIC, PDFs or remote-image URLs. Reject multiple frames, corrupted files and decoded dimensions above 4096×4096 or 16 million pixels. Filename/extension/MIME header alone is not proof of file type.

Proposed outputs: avatar 512×512; cover 1600×600. The editor supplies the crop rectangle in source-image coordinates. Server validates crop bounds and reproduces that crop; client output is not trusted. Decode/re-encode to a normalized WebP output, removing EXIF/GPS metadata and any unexpected ancillary payload. Output filename/path comes from the server, not from the original filename.

Upload sequence:

1. Verify session/onboarding and the profile feature flag; reserve durable operation/quota before expensive processing.
2. Read a bounded multipart body, with a request ceiling of 3 MiB and one file only. Abort excessive streams.
3. Inspect actual file content, dimensions/frame count and validated crop; normalize in the Node.js runtime with the chosen image library. Apply the reviewed automated image policy before making the asset ready. P0 recommends the free OpenAI `omni-moderation-latest` endpoint; it is not configured or implemented. Use server-only credentials and bounded requests; never make the bucket public to submit an image. Define supported-category rules, quota/outage behavior and manual escalation in P1/P3. A moderation failure must not attach the replacement or delete the saved image. Known or suspected CSAM must not be submitted to this API; dedicated handling remains a launch prerequisite. See [official moderation guidance](https://developers.openai.com/api/docs/guides/moderation).
4. Reserve an unpredictable asset ID and an owner-specific private storage namespace. Keep the bucket private; direct browser bucket CRUD/list is denied.
5. Upload only the normalized result through the isolated server-only storage module. Finalize asset state using a function not executable by anon/authenticated clients.
6. Return the random asset ID and owner-authorized preview URL, not a bucket path or a permanent public URL.
7. The profile Save attaches the new ready asset after checking kind/ownership. The previous asset becomes cleanup-eligible only when no saved/published profile references it.

Storage and database writes are not one transaction. A failed finalization must leave a tracked pending object for retry/cleanup, not an undetectable orphan. Never delete the previous working image before the new upload and profile save succeed. Double upload/save attempts need idempotency and must not attach a different member's image.

Media delivery rechecks the current owner/public projection relationship on every request and streams only the normalized object. Set `nosniff`, correct image content type and no-store. Do not route this private media through an optimizer/CDN that bypasses authorization or keeps a public copy after unpublishing; use an appropriate unoptimized image path for this first release. A public Storage bucket would make an image URL readable independently of profile visibility and is therefore not the chosen design.

The existing server-only Supabase secret may be reused only through a separate media/admin module after configuration is confirmed; it is not a client dependency. It bypasses RLS, so every privileged read/write must occur after explicit authorization and accept no arbitrary bucket/path. Do not print or persist its value. Missing configuration makes upload unavailable with an actionable owner error, not a success placeholder.

Owner's P0 retention decision supersedes the earlier proposed 24-hour grace for replaced ready images: enqueue reference-safe deletion immediately after a successful replacement Save. Do not retain historical ready images merely for recovery. Never delete the prior working image on file selection, staging upload or failed Save. If storage deletion fails, keep a tracked delete-pending record for retry and enforce total storage limits; do not falsely report cleanup complete. Recheck saved/public references immediately before every deletion.

Proposed attempt limits remain 5/minute/member and 20/day, with at most 5 staged/pending assets plus the two currently attached identity images. The earlier six-retained-ready-assets proposal is withdrawn; exact ready-but-unattached/quota bounds must be frozen in P2/P3 against the free budget. Clean abandoned unreferenced staged assets older than the proposed 24-hour window. Immediate replacement cleanup belongs to the Save pipeline; any recurring abandoned-upload cleanup job requires separate configuration/authorization before public launch. No automation or destructive remote job is created in P0.

## 8. Backend acceptance matrix

Use direct API/RPC/storage requests and two dedicated real test members, not only UI clicks or source-string scans.

| Test | Required result |
| --- | --- |
| Anonymous owner GET/save/publish/upload | No owner data or mutation |
| Member B supplies A's profile/media/request identifiers | Rejected without disclosing A's private content |
| Direct private table/RPC/bucket access as anon | Denied except the constrained published-profile reader |
| Direct owner RPC submits unknown keys/verified badge/foreign asset | Rejected; no partial write |
| Same save request repeated | One logical mutation; stable response |
| Same operation key, different payload | Conflict |
| Concurrent stale saves or hide/publish races | One accepted current version; stale overwrite rejected |
| Private or nonexistent `/u/handle` | Same public 404; owner can still edit privately |
| Preview, publish and visitor render | Same semantic public fields/order; no private keys in responses/HTML/metadata |
| Hide section/cover, then fetch again | Restricted content/media absent |
| Unpublish, then use old page/RPC/media URL | No new public access; no shared-cache copy served |
| File MIME spoof, SVG, animation, huge dimensions, corrupt payload | Rejected before attachment; quota/resource handling verified |
| Upload/storage/finalization/save failure | Previous image/profile remains valid; staged orphan is tracked |
| Session expires during save/upload | Safe error, preserved unsaved form; no privileged unauthorized action |
| Database outage | Retry error, not false onboarding/missing profile |
| Feature disabled | New profile routes/APIs/media fail closed; old account/onboarding still works |

A manual game card must always remain Self-added, including when the user calls the RPC directly. No synthetic follower count, daily activity, game rank, coin balance or verification badge belongs in this release.
