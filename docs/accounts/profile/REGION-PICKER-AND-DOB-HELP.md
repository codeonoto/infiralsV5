# Regional location picker and DOB help

14 October 2026 owner amendment. Local candidate only; no hosted migration or deployment.

DOB remains required/private. An information icon sits immediately after its required marker. The existing profile glass/theme/font tokens are used in a dismissible popover containing the purpose and Privacy link. It opens on desktop hover, click or keyboard activation and on touch tap; Escape/outside interaction dismiss it. The existing saved-DOB correction tooltip is retained. The full-purpose paragraph no longer occupies the form.

Location remains optional. Its combobox searches country, first-level administrative region/state and populated city names. Members must select a suggestion or clear the field; raw typed text is not a saved location. Selecting replaces the text with the canonical label. Examples: Bhopal → **Bhopal, Madhya Pradesh, India**; MP → **Madhya Pradesh, India**. Recognizable city names inside longer address text can produce regional suggestions, but the address itself is never an option. Ambiguous names require the member to choose the intended region; this is not verified residency or address geocoding.

## Data and privacy boundary

- Local snapshot: **35,649** labels derived from GeoNames countryInfo, admin1CodesASCII and cities15000. This covers countries/regions and the supplied populated-city subset, not every village, district or small town. A missing city can use its state/country. Do not silently add free text or fabricate places.
- [GeoNames source and license](https://download.geonames.org/export/dump/): CC BY 4.0. Credit/link is provided in the Privacy page; the owner removed idle location helper copy and the inline data credit. [Downloaded source hashes and transformation](evidence/profile-region-catalog-20261014.json). No coordinates, street/building names or postal codes retained.
- The local design fixture uses a separate development-only static POST endpoint (`/api/dev/profile-regions`), which denies production requests and never calls Auth/database/Storage. Existing port 3001 Bhopal lookup was checked.
- The full catalog remains server-side. Suggestions use authenticated, same-origin POST `/api/member-profile/regions` with a bounded body and up to 12 labels. Input is not placed in a query-string URL or sent to GeoNames/another geocoding service. No API key, paid service, provider account or browser geolocation permission needed.
- Search is debounced; old requests abort and late responses do not replace newer suggestions. Lookup errors keep free text invalid and give retry guidance. Search text is transient input to the INFIRALS backend, not a profile field; provider/APM request-body logging must remain off. This implementation does not certify every infrastructure log configuration.
- Canonical membership is enforced by API validation and the new SQL normalization wrapper, not just a dropdown. Empty location is valid. Bad input fails before replacing saved profile content. Existing owner values are not rewritten/deleted. Historical free-text values require an approved selection or clearing on a future Save.
- The new catalog table is RLS-enabled and direct anon/member/service grants are revoked. Old normalization helpers remain private. Profile-off/session/current DB release-hold behavior continues to apply to lookup requests.

## Migration and compatibility

`20261014102602_member_profile_region_selection.sql` follows P2 → P3 → P7 release operations. SHA-256: `742acfce9ae0aaad2b6d0326679c515b2e61534b1aa3b5c2e882c74c580f3578`. It is locally applied only to the disposable P7 stack. The migration creates the regional label catalog and wraps current normalization; it preserves owner data, immutable DOB, media, receipts, restrictions and reservations. No backfill/onboarding rerun. Rollback should keep this additive schema/validation and forward-fix the frontend; do not reopen arbitrary location input.

The v2 payload keeps `location: string`; values are now empty or canonical catalog labels, maximum 80 Unicode characters. The editor may temporarily contain a longer search string but cannot save it without selection. Client/server/SQL catalogs must be the same reviewed snapshot. Reproduction: `node scripts/prepare-profile-regions.mjs` from the recorded ignored downloads; inspect catalog/migration drift before any future update. Updating the importer does not itself rewrite the reviewed SQL artifact.

## Verification

Use `node scripts/run-profile-p2-services.mjs --p7-full` for the changed candidate and existing P2–P6/auth chain, and `--p7` for the final purpose/region smoke including true touch-context checks. Sources/build use loopback services and port 3006; preserve website 3001. Synthetic users, generous caps and moderation approval are explicitly test-only.

Check hover/click/keyboard/Escape and true mobile tap, theme/inherited font, desktop/320px overflow, canonical city/MP suggestions, keyboard and pointer selection, clear/cancel, actual Save/reload, foreign Origin/anonymous/feature-off rejection, direct API and SQL street-text denial with saved location unchanged. [P7 current smoke](evidence/p7-smoke-results-20261014.json) and [service environment](evidence/p7-service-environment-20261014.json) are the actual results; do not infer hosted verification.

Guardian/age/retention/vendor/legal review and the other P7 production blockers remain as recorded in [P7 readiness](P7-READINESS.md). This UI/data amendment does not clear those gates or authorize launch.

Final local result: **PASS** for 12 P7 smoke groups including true touch, canonical Save/reload/API/SQL denial and independent DB hold; 15 focused checks, production build/typecheck and lint passed (zero errors, one existing warning). [Result evidence](evidence/p7-region-dob-ui-results-20261014.json). Screenshot review prompted a demonstrated glass-surface correction; the final popover copies the actual profile card paint instead of the profile canvas gradient. No hosted apply/deployment.

14 October follow-up: profile tooltip/popover and toast surfaces now use a shared light/dark overlay treatment with 28px backdrop blur, higher background opacity and an opaque fallback. Activity/level/stat tooltips also apply the blur. This blurs the content behind the overlay, not its own text. Idle location helper/inline credit removed; transient search/error feedback remains. GeoNames attribution moved to Privacy.
