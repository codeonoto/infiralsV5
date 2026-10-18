14 October 2026 P7 owner age amendment: minimum profile age 14 complete UTC years, enforced independently of future staff/event/payment rules; required DOB stays private. Guardian/region legal clearance is separate.

# Member profile v2 engineering contract

14 October 2026 placement amendment: birthday wishes consent is a private Notifications preference, with separate Save preferences/Cancel, rather than a Public profile field. Do not expose it through public DTOs. Current local verificationExample flags are explicitly synthetic and must never be accepted as production proof. See [P1 closure](P1-CLOSURE-20261014.md).

13 October 2026. This is the revised P1 specification, not an implemented API or applied migration. Product authority: P1-REVISED-REQUIREMENTS.md. It replaces P1-CONTRACT.md v1 for dependent work. All writes, storage, provider registration and deployment remain later-phase operations.

## Canonical types and bounds

Normalize all text to NFC and trim outer whitespace. Reject NUL/control characters; Bio permits LF and normalizes CRLF to LF. Plain text only. Character limits count Unicode code points; apply UTF-8 limits at four times the character cap. Reject unknown keys/enums, duplicates, excessive nesting and complete invalid requests rather than truncating. Owner IDs come from verified sessions, never request bodies.

```ts
type SocialProvider = "youtube" | "instagram" | "x" | "github" | "discord" | "linkedin" | "website" | "twitch" | "kick";
type GamingProvider = "riot" | "steam" | "epic" | "xbox" | "playstation";
type Pronouns = "none" | "he/him" | "she/her" | "they/them" | "he/they" | "she/they" | "any pronouns";
type ProfileContent = {
  displayName: string; firstName: string; lastName: string;
  dob: string; birthdayWishes: boolean;
  bio: string; pronouns: Pronouns; location: string;
  avatarAssetId: string | null; avatarPreference: "provider" | "custom" | "initials";
  character: { kind: "none" | "gallery" | "custom"; galleryId: string | null; assetId: string | null };
  appearance: { mode: "light" | "dark"; start: string; end: string };
  socialLinks: { provider: SocialProvider; label: string; url: string }[];
  gamingLinks: { provider: GamingProvider; handle: string; url: string }[];
  favouriteGameIds: string[];
  spotify: { kind: "track" | "playlist"; id: string } | null;
};
```

All keys required. Display name 1–60, private First/Last name 0–60 each, Bio 0–500 and at most 100 whitespace-separated words, location is empty or an exact canonical city/state/country label from the reviewed regional catalog, maximum 80 characters. Arbitrary address text is not accepted. DOB is YYYY-MM-DD, a real calendar date not after current UTC date, immutable after first save except reviewed support correction. Birthday wishes defaults false; no eligibility threshold is implied. Pronouns defaults none.

Social links at most nine, unique provider, label 1–60, HTTPS URL 1–512. Gaming links at most five, unique provider, handle 1–60, optional URL 0–512. Do not fetch submitted URLs. Exact host/path rules are defined by profile-link-model.ts and need compatible server validation; no credentials/nondefault ports, no query/fragment for platform profiles. Website links may retain normal query/fragment; never embed fetched HTML. Riot/Epic account pages are links only, not account ownership proof. A provider can use a handle without a public URL where no supported public profile exists. Public link rel is noopener noreferrer nofollow ugc.

Colours exactly # plus six hex digits, mode light/dark. Server derives text/readability tokens; no arbitrary CSS/text colour payload. Character none has null gallery/asset; gallery requires an approved stable ID and null asset; custom requires owned ready character asset and null gallery. Avatar preference initials requires null attachment; custom/provider attachment must be server-owned ready avatar media of the correct kind. First provider photo import is controlled by supported verified sign-in identity; not an arbitrary remote image URL. Removal persists initials and prevents silent provider-photo reimport.

Favourite IDs at most six unique existing library record IDs; reject deleted/nonowned records. Spotify kind/id uses the supported track/playlist enums and exactly 22 ASCII alphanumeric characters. Parse and canonicalize shared open.spotify.com links; no client HTML, arbitrary iframe URL or token.

Private library: at most 200 records, unique supported catalog/store identity. Each contains gameId, optional bounded catalog snapshot for searched titles, gamertag 0–60, provider, mode manual/linked, status Playing/Played/Want to play, hours finite 0–100000 or null, completion finite 0–100 or null, allowlisted rank or empty. Linked mode is unavailable until supported actual sync; client cannot manufacture linked values/verified statistics. Catalog snapshots never accept arbitrary artwork HTML/URLs. Classification is the approved catalog/dominant-tag mapping; rank versus completion uses the current category model. Library changes have their own revision, saves and receipts. Deletion prunes saved/public favourites atomically and invalidates stale profile drafts referencing them.

## Owner versus visitor response

Owner GET returns exists, profileRevision, libraryRevision, username, usernameChangedAt, nextRenameAt, editable profile, owner library and safe connection status. Never return provider secrets. Before first save: exists false, profileRevision 0, prefilled Display name, required DOB empty, empty library/connections/favourites, No character, Light default gradient, Spotify null, birthdayWishes false. GET does not create records.

Visitor DTO enumerates username, displayName, bio, optional pronouns/location/avatarURL, safe characterURL/gallery descriptor, appearance, public connection cards (provider/label/URL/verification label), favourite cards with self-reported manual values, aggregate library Stats/Game activities and Spotify reference. Optional empty content is omitted or approved empty UI. XP is Coming soon, not fabricated numbers. No DOB, birthdayWishes, First/Last name, owner UUID, email/consent, login methods/tokens, hidden account/library details, request/group/block lists, wallet/billing or operation receipts. Media URLs are server authorization endpoints, not raw storage paths.

No Publish/Unpublish, cover/statusMessage, section audience/order fields. Successful first profile Save makes the safe saved Overview public; show this explanation before Save. Subsequent successful saves update it atomically. Unsaved preview is owner-only. Unknown/uninitialized/disabled profiles use indistinguishable 404; outages use 503. Public access is no-store initially with conservative noindex/sitemap exclusion. Username rename removes the old URL without redirects. Media delivery checks current attachments and account visibility on every new request. Blocking denies the identified blocked viewer, but anonymous public access cannot prevent logged-out viewing.

## Endpoint shapes (proposed, not implemented)

| Endpoint | Input | Output / rule |
| --- | --- | --- |
| GET /api/member-profile | None | Owner DTO above; session and onboarding required |
| PATCH /api/member-profile | contractVersion:"member-profile-v2", profile:ProfileContent, expectedRevision, requestKey | Full owner DTO after atomic validate/save/public projection |
| POST /api/member-profile/preview | profile:ProfileContent, expectedLibraryRevision | Safe visitor projection, owner-only, no persistence/public draft URL |
| POST /api/member-profile/username | username, expectedUsername, requestKey | Current canonical username, nextRenameAt; account/profile/login update transaction |
| POST /api/member-profile/assets | Multipart file, kind avatar/character, crop rectangle for avatar, requestKey | assetId/kind/readyPreview after validated processing |
| DELETE /api/member-profile/assets | assetId, requestKey | Owner's unattached staging removal only |
| GET/PATCH /api/member-profile/library | Owner session / bounded library mutation, expectedRevision, requestKey | Saved library and pruned favourite projection |
| POST /api/member-profile/connections/[provider]/start | Authenticated CSRF-protected intent | One-time provider authorization URL; exact allowlisted redirect |
| GET provider callback | One-time state/code and validated return | Server-owned verified proof; no client flags; retain draft on failure |
| POST connection disconnect | provider, requestKey | Proof revoked, manual details retained, login identity unchanged |
| GET /api/member-profile/friends | None | Owner accepted/pending/blocked data only |
| POST /api/member-profile/friends | action send/accept/decline/cancel/remove/block/unblock, target username for initial lookup or stable request ID, requestKey | Authorized atomic friendship/request status |
| PATCH /api/member-profile/groups | At most 20 private groups, unique IDs, name 1–40, at most 200 accepted friend IDs per group, expectedRevision, requestKey | Owner-private contact organization only |
| GET /api/profile-media/[assetId] | None | Authorized normalized image or unavailable, never storage key |

Use existing POST /account/profile unchanged for onboarding and /account/profile/edit for the future owner product screen. Visitor /u/[username] must use only the safe projection. Current development fixture is not these routes.

## Rename, transactions and receipts

Cooldown is exactly 90×24 hours after last successful rename, server-owned timestamp. Reserve each old case-normalized username to the original stable owner forever; original owner can reclaim after cooldown. Database uniqueness/reservation and canonical lookup must commit atomically. Old username login must reject rather than falling back to an alias or old auth metadata. Friend/asset/profile ownership remains stable across renames. Existing sessions/password/email sign-in remain unchanged. Migration must reconcile the account_profiles canonical column and all consumers; do not create independently editable shadow usernames.

Every mutation authenticates/authorizes, validates schema/limits, uses an opaque UUID requestKey with normalized input hash and durable operation receipt. Retry same key/body replays its original result; same key/different body conflicts. expectedRevision rejects stale edits. No autosave; Save is all-or-nothing. Profile connection proof references stable provider account IDs and must match current identity at save time. Editing verified identity revokes proof; disconnect retains manual text. External account proof unique by provider/account ID across INFIRALS members; collisions fail without automatic account merges. OAuth/profile connection is separate from login linking.

Media inputs: avatar JPEG/PNG/WebP up to 10 MiB, character PNG/WebP up to 15 MiB. Static only, maximum 40 million decoded pixels and 10000 per dimension; validate MIME/signature/decode/frame count/orientation server-side, strip metadata. Avatar output 512×512 WebP; character maintains transparency/aspect ratio, maximum long edge 1600. Reject processing failures and retain old attachment; cleanup old media only after replacement Save/reference recheck. Private staging bucket denies direct arbitrary client writes/reads. Reserve durable quotas, moderation and cost ceilings in authorized test-environment review; do not silently introduce paid services.

## Errors and acceptance

Errors: 400 INVALID_REQUEST/FIELD_INVALID (bounded field errors); 401 SESSION_EXPIRED; 403 FORBIDDEN; 404 UNAVAILABLE; 409 REVISION_CONFLICT/USERNAME_TAKEN/USERNAME_RESERVED/CONNECTION_COLLISION/REQUEST_KEY_REUSED; 413 FILE_TOO_LARGE; 415 FILE_UNSUPPORTED; 422 IMAGE_INVALID/MODERATION_REJECTED; 429 RATE_LIMITED/RENAME_COOLDOWN with retryAt; 503 SERVICE_UNAVAILABLE/PROVIDER_UNAVAILABLE. Never label a failed query a missing profile or falsely report success. Drafts survive save errors/conflicts; saved public content stays unchanged.

Required later backend evidence: anonymous/member A/member B permission matrix; profile private fields absent from HTML/RSC/API/metadata; first-save/public update atomicity; rename uniqueness/cooldown/reservation/reclaim and old-login rejection; stale saves/deleted favourite races; double requests/cross-accept/cancel/block races; group owner isolation; provider state replay/CSRF/collision/revoke/edit; staged/attached media authorization and replacement cleanup; Spotify invalid link rejection; no provider proof from client input. Preview UI checks are not substitutes for these tests.

Age eligibility, birthday notification delivery, XP/perks, chat, billing/coins, 2FA and extra security/session services remain deferred. Exact auth/provider approval/storage budgets are release prerequisites, not claims of implemented capability.
