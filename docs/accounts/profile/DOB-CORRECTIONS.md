# Date of birth corrections

Owner-requested amendment, 15 October 2026. The initial saved DOB does not consume a correction. Each account may make two later saved corrections. After the second correction, the date becomes read-only and the edit icon explains the lock on hover, keyboard focus or touch.

Choosing a calendar day only selects a pending value. Confirm date applies it to the draft; Cancel or Escape discards the calendar selection. Save profile persists a correction. Failed saves, unrelated saves, Cancel and replay of the same request do not consume corrections.

The private `member_profile.content.dob_changes` counter and trigger enforce the limit. The existing account lock, revision checks and request receipts remain in place. Existing DOB values, public projections and account permissions are preserved. The correction count is returned only in the authenticated owner response.

## Current application status

UI and migration are prepared. Disposable PostgreSQL verification covers initial entry, two corrections, replay, concurrency, stale revisions, third-change rejection, counter tampering and repeat migration application. The live Supabase change has **not** executed: automatic approval review rejected even the rollback dry-run because explicit authorization for that database target was not clear. Until the migration is authorized and applied, existing saved DOBs retain their current backend lock; the UI does not advertise unavailable corrections.

Reviewable migration: `supabase/migrations/20261015120000_member_profile_dob_corrections.sql`.

After explicit authorization for the configured `uvyolagblkpfmagfxskg` Supabase project, run the transactional preservation check, then the narrow apply:

```text
node scripts/profile-dob-corrections-db.mjs --check
node scripts/profile-dob-corrections-db.mjs --apply
```

The script verifies the target and compares existing DOB/profile content, revisions, visitor projections, release flags and Save permissions before committing. It exercises only synthetic temporary rows for its trigger probe. It does not deploy or change any account's DOB.

Local verification:

```text
node tests/profile-p2-database.test.mjs --dob-policy
```
