# Signup Overview and social strip corrections

The owner clarified that signup DOB must pre-fill the editor and remain private. Visitor pages should be available immediately after Finish setup, without requiring a profile Save.

## Changes

- Owner snapshots fill a missing or blank content DOB from private onboarding data. A corrected saved DOB takes priority.
- Removed the first-Save visibility notice.
- `20261017200000_member_profile_onboarding_overview.sql` provisions private profile content and the existing sanitized Overview when an account is completed. The DOB update from the four-argument signup RPC fills the private date without consuming a correction. Existing saved content, corrections, account data and release settings are preserved. The migration also provisions missing existing member profiles.
- Social pagination has Previous and Next buttons positioned over the strip edges. Counts, labels, manual status, progress and account details use equal row heights. Connection details and badges are smaller; usernames truncate within their slot.

## Verification and apply

- Disposable local Auth → Finish setup → owner API → visitor page → anonymous public API passed twice. The visitor page exists without a Save; signup DOB is absent from public output and survives signup retries.
- Three repository tests cover empty/missing DOB fallback, saved correction precedence and legacy missing-date behavior.
- TypeScript, focused ESLint and production build passed through the service harness.
- Connected database rollback preview passed. The user explicitly approved the connected DB apply, which completed successfully and provisioned one missing registered profile. Evidence is in `evidence/onboarding-overview-db-apply-20261017.json` and the post-apply `...-check-...json`.
- Browser control remains disabled in Work settings; visual/touch verification of the social strip is still pending.
- No website deployment, commit or push was performed.

## Existing-account visibility correction

The reported `/u/zzz` page still failed because the original visitor RPC requires `profile_revision > 0`. The automatic backfill had initialized missing content at revision zero. The previous signup test used a DOB update that advanced the revision and therefore missed this legacy case.

`20261017201000_member_profile_initial_visibility.sql` makes automatic initialization satisfy that gate and repairs existing zero-revision profiles, preserving availability, privacy and release settings. The disposable service test now explicitly resets an account to revision zero, demonstrates the missing public projection, applies the correction, and confirms visibility without a profile Save. This test passed before the follow-up was applied to the connected DB under the approved signup visibility fix. Direct DB verification confirms the reported profile is visible.
