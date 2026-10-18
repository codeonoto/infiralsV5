# P1 frozen data and presentation contract

Current exact engineering contract is [P1-CONTRACT-V2.md](P1-CONTRACT-V2.md). The body of this file remains a historical v1 record, not an implementation target.

Superseded product contract, 13 October 2026: this v1 contract is historical wherever it conflicts with [P1 revised requirements](P1-REVISED-REQUIREMENTS.md). Do not implement its immutable username, cover/status or publication operations. The owner Q&A settles product behavior, but exact revised DTO/request/error/validation contracts remain a P1 checklist item; this file must not be treated as a current frozen implementation contract until reconciled. Retain compatible security/privacy/concurrency principles.

12 October 2026 (Asia/Calcutta). Contract version `member-profile-v1`. This is the P1 specification, not an implemented API, schema or permission system. It resolves the companion documents' engineering placeholders. The owner reviewed the concrete study, requested a more modern/professional gaming direction, and explicitly deferred final design until functionality and supplied references. P1 closes under that revised scope; current visuals are not approved. P2–P7 are not started in this session.

## Canonical identifiers and defaults

Section IDs, in default order: `about`, `status`, `favouriteGames`, `socials`, `gameAccounts`. `sectionOrder` must contain exactly these five IDs, once each. `sectionVisibility` has exactly these five keys; each value is `private` or `public`; all default to `private`. UI text for `private` is **Only me**. Publishing never changes section audiences.

Theme IDs: `cream` and `mono`; default `cream`. `showCover:true`; avatar/cover references null; optional text empty; lists empty. Display name defaults to the existing username. Username uses the existing `^[a-z0-9][a-z0-9_]{2,23}$` rule and is immutable. Publication starts `private`. Before first explicit Save, GET returns `exists:false`, `revision:0` and deterministic defaults; a failed query returns 503, never defaults.

Identity (username, display name and attached avatar) becomes public on explicit publication. Cover becomes public only if attached and `showCover:true`. There is no per-field identity audience switch. Every optional section requires Public and nonempty content. Manual status is rendered in its ordered section, without an online dot or detected activity. A published identity-only profile is valid.

## Exact editable object

All keys below are required in save/preview `profile`. No additional keys, null text, private account fields or client-owned publication/revision flags are allowed.

```ts
type SectionId = "about" | "status" | "favouriteGames" | "socials" | "gameAccounts";
type SocialPlatform = "youtube" | "instagram" | "x" | "twitch" | "github" | "discord";
type GameProvider = "steam" | "riot" | "xbox" | "epic";
type EditableProfile = {
  displayName: string;
  bio: string;
  statusMessage: string;
  favouriteGames: string[];
  socialLinks: { platform: SocialPlatform; label: string; url: string }[];
  gameAccounts: { provider: GameProvider; handle: string; url?: string }[];
  themeId: "cream" | "mono";
  sectionOrder: SectionId[];
  sectionVisibility: Record<SectionId, "private" | "public">;
  avatarAssetId: string | null;
  coverAssetId: string | null;
  showCover: boolean;
};
```

Strings normalize to NFC, trim outer whitespace, reject NUL/control characters (bio permits LF; CRLF converts to LF). No HTML parsing or markup. Counters and length checks count Unicode code points after normalization; rendering escapes text. Display name 1–40 code points/160 UTF-8 bytes. Bio 0–500/2000 bytes, status 0–120/480 bytes. Favourite games: ≤6, each 1–60/240 bytes; reject duplicates after NFC/trim/case folding. Socials: ≤6, unique platform, required label 1–40/160 bytes and URL 1–512/2048 bytes. Game accounts: ≤4, unique provider, handle 1–80/320 bytes, optional Steam-only URL ≤512/2048 bytes. Empty lists clear content; empty optional section is omitted. Asset IDs are canonical random UUIDs, verified ready/own/correct-kind by the future server; null removes attachment on successful Save. No raw path or remote avatar URL.

Unknown enums, duplicate IDs, missing fields, excessive arrays and byte limits reject the complete request. No partial save or silent truncation at the server. Client input limits are assistance; server and SQL validation remain required in P2/P3.

## URL normalization and platforms

Only HTTPS, port absent or 443, no credentials/query/fragment, no control/whitespace/backslash characters. Parse before matching; exact ASCII hostname allowlist, never suffix matching. Normalize www aliases to the listed canonical host and remove one trailing slash. Reject all other hosts/paths, embeds, invitations, shorteners, tracking URLs and fetched page contents. These intentionally narrow shapes can be broadened only by revising this contract.

| Platform | Allowed hosts → canonical | Allowed profile path |
| --- | --- | --- |
| youtube | youtube.com, www.youtube.com → www.youtube.com | `/@<handle>` (3–30 ASCII letters/digits/underscore/dot/hyphen) or `/channel/UC` followed by 22 ASCII letters/digits/underscore/hyphen |
| instagram | instagram.com, www.instagram.com → www.instagram.com | One 1–30 ASCII letters/digits/underscore/dot segment; reject reserved `p`, `reel`, `reels`, `stories`, `explore`, `accounts`, `direct` |
| x | x.com, www.x.com → x.com | One 1–15 ASCII letters/digits/underscore segment; reject reserved `home`, `explore`, `search`, `i`, `settings`, `messages`, `notifications`, `compose` |
| twitch | twitch.tv, www.twitch.tv → www.twitch.tv | One 4–25 ASCII letters/digits/underscore segment; reject `directory`, `downloads`, `settings`, `videos`, `search` |
| github | github.com, www.github.com → github.com | One 1–39 ASCII alphanumeric/hyphen segment, no leading/trailing/double hyphen; reject `login`, `signup`, `settings`, `features`, `topics`, `marketplace`, `orgs`, `search`, `explore`, `pricing`, `about`, `contact`, `security`, `site`, `sponsors`, `notifications`, `new`, `organizations`, `enterprise`, `collections`, `events`, `codespaces`, `sessions`, `account`, `apps` |
| discord | discord.com, www.discord.com → discord.com | `/users/<17–20 decimal digits>` |
| Steam game URL | steamcommunity.com, www.steamcommunity.com → steamcommunity.com | `/profiles/<17 decimal digits>` or `/id/<2–64 ASCII letters/digits/underscore/hyphen>` |

Handle shape is a product validation boundary, not provider ownership or availability proof. Preserve accepted case except canonical host; reserved path matching is case-insensitive. Public links use `rel="noopener noreferrer nofollow ugc"`. Brand marks, when implemented, use the dedicated brand-icons component. No imported game activity or verified badge.

## Owner requests and replies

| Operation | Exact request | Success |
| --- | --- | --- |
| GET owner | No body | `{ exists, username, profile, publicationState, revision, publicUrl }`; `publicUrl:null` while private |
| PATCH save | `{ profile:EditableProfile, expectedRevision, requestKey }` | Full owner DTO above after atomic mutation |
| POST preview | `{ profile:EditableProfile }` | `{ preview:PublicProfile }`; no write, no durable revision, no public URL |
| POST publication | `{ action:"publish"\|"unpublish", expectedRevision, requestKey }` | Full owner DTO after atomic transition |
| POST assets | Multipart `file`, `kind:"avatar"\|"cover"`, `crop:{x,y,width,height}`, `requestKey` | `{ assetId, kind, previewUrl, state:"ready" }` only after validation/moderation/storage |
| DELETE assets | `{ assetId, requestKey }` | `{ removed:true }` for an owned unattached staged asset; repeat receipt is stable |

Paths are those in README/BACKEND-CONTRACT. Expected revision: integer 0–2147483647; do not wrap on exhaustion. Request key: canonical UUID v4, unique per logical operation, reused only for exact normalized retries. Owner DTO excludes auth email, consent and credentials; owner content is private. Save/preview JSON ≤16 KiB, publication/delete JSON ≤1 KiB, multipart ≤3 MiB read while streaming. JSON requests use `application/json`; no caller owner ID, username or `publicationState` in mutations. Same-origin check applies to every mutation including preview.

Revision increments once per accepted save or publication state change. Replay returns the original receipt/revision; publishing an already-published current saved revision or unpublishing an already-private existing record is an idempotent no-op. Initial save is expectedRevision 0 → revision 1. Publish requires an existing saved record; no first-save-plus-publish shortcut. No autosave. A dirty editor requires Save before Publish. Public changes become visible atomically with successful Save; failure retains previous published content and the local draft. Unpublish retains owner content/media and removes the public projection atomically. Subsequent media requests enforce current references. Copies already downloaded cannot be recalled.

Errors: `{ error:{ code, message, fieldErrors?:{ path, message }[], latestRevision?:number, retryAfterSeconds?:number } }`. Field paths use `profile.displayName`, `profile.socialLinks[0].url`, etc.; never include submitted values or raw provider errors. 401 `SESSION_EXPIRED`; 403 `ORIGIN_REJECTED`/`ACTION_DENIED`; 404 `FEATURE_UNAVAILABLE`/`PROFILE_UNAVAILABLE`/`ASSET_UNAVAILABLE`; 409 `REVISION_CONFLICT`/`REQUEST_KEY_CONFLICT`; 413 `PAYLOAD_TOO_LARGE`; 415 `UNSUPPORTED_TYPE`; 422 `VALIDATION_FAILED`/`IMAGE_INVALID`/`IMAGE_REJECTED`/`SAVE_REQUIRED`; 429 `RATE_LIMITED`/`STORAGE_LIMIT`; 503 `SERVICE_UNAVAILABLE`/`UPLOAD_UNAVAILABLE`. 409 latestRevision belongs to the caller only. Unknown/private/disabled visitor content has one generic 404. Database outage is 503, never onboarding redirect or cached 404. No-store on all owner, visitor and media responses.

## Public DTO

```ts
type PublicSection =
  | { id: "about"; bio: string }
  | { id: "status"; statusMessage: string }
  | { id: "favouriteGames"; games: string[] }
  | { id: "socials"; links: { platform: SocialPlatform; label: string; url: string }[] }
  | { id: "gameAccounts"; accounts: { provider: GameProvider; handle: string; label: "Self-added"; url?: string }[] };
type PublicProfile = {
  username: string;
  displayName: string;
  themeId: "cream" | "mono";
  avatarUrl?: string;
  coverUrl?: string;
  visibleSections: PublicSection[];
  publicationRevision: number;
};
```

Only validated media delivery paths `/api/profile-media/<assetId>` appear. Absent media keys are omitted, never bucket keys/paths. Owner preview uses this same shape with `publicationRevision:0` as an explicitly unsaved projection marker; persisted publication always has revision ≥1. Database projection is authoritative in later phases. Private sections do not enter public HTML/RSC/props/API/metadata. Media URLs are identifiers, not authorization tokens. No email, owner UUID, consent, auth identities, hidden section IDs/content, receipts, roles, wallet or statistics. Identity-only projection has `visibleSections:[]`. Generic noindex metadata and no sitemap/directory entries.

## Upload boundaries carried forward

Static JPEG/PNG/WebP ≤2 MiB; decoded dimensions ≤4096 each and ≤16 million pixels, one frame. Avatar output 512×512; cover 1600×600, normalized WebP with metadata stripped. Integer crop rectangle in orientation-corrected source coordinates, strictly inside the decoded image, square or 8:3 ratio by kind. Source pixels are validated server-side. Indeterminate uploading unless actual transport progress exists. No invented percentages.

Moderation recommendation remains unconfigured. Conservative design rule: flagged supported-category image is rejected; timeout/quota/missing configuration does not mark ready, keeps old media and permits text-only editing. Rules, provider suitability, dedicated prohibited-content handling, manual escalation and disclosures remain P3/P7 blockers; this contract does not authorize provider setup. Suspected CSAM must not be sent to the proposed general moderation API. No human-review success claim.

Delete replaced media only after successful replacement Save, reference recheck and tracked retry on deletion failure. Abandoned staging ≤24 hours is a proposal; 5 attempts/minute, 20/day, ≤5 pending/staged assets plus 2 attached remain P2/P3 budget proposals, not frozen cost guarantees. Total storage/traffic budget, direct image dependency and isolated migration environment remain unresolved before affected phases. No paid service or automatic overage spending.

## Control mapping and phase boundary

Identity/About/Games/Socials/Appearance controls edit `profile` locally; Save maps to PATCH. Preview maps to authenticated POST preview; mobile Edit/Preview changes view only. Image choice/crop maps to POST assets, staging removal to DELETE assets; attached removal clears the reference on Save. Move buttons edit `sectionOrder`; audience selects edit `sectionVisibility`; no pointer drag is required for P1. Publish/Unpublish map to explicit POST publication on saved state. Cancel resets to last loaded state after Stay/Discard confirmation. Copy/open link exist only after confirmed publication in P4; copy failure gives selectable saved URL. Conflict offers Reload or Keep editing; no force overwrite.

The fixture is a design study, not these endpoints. Its state selector is separate review chrome; sample buttons only select presentation states. It deliberately uses no real member/session data, network mutations, file processing, localStorage or real share link. Future persistence, privacy/RLS and upload acceptance require P2–P6 proof.
