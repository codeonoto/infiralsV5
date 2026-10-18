# P7 cleanup and retention preparation

**Current held cleanup safety apply, 14 October 2026:** [Hosted apply/recovery](P7-CLEANUP-HOSTED-APPLY.md) records official CLI-generated migration `20261014173207`, now atomically hosted-applied with profile/maintenance OFF. Four cleanup routine safety updates and a narrow unassigned NOLOGIN role/RLS policy passed exact-artifact local checks and independent held hosted probes; 29 table fingerprints and existing client/service permissions preserved. Fresh encrypted backup restored only locally; a separate six-archive pack verifies with the same iPhone key and preserves old ZIPs. Its new off-device copy remains unconfirmed. No user/media/log deletion, pruning/cleanup activation, public launch, website/Worker/preview deployment or paid upgrade. Actual advisor warnings are recorded, not silently cleared. Earlier unversioned/unapplied cleanup statements are historical; real executor/retention/privacy/calibration/deployed release gates remain BLOCKED.

14 October 2026. **Preparation delivered; hosted destructive cleanup and full production exit remain BLOCKED.** Existing website/Worker/preview deployment, public enable and real member-data/media deletion holds remain. No paid upgrade, live schema change or role grant occurred in this continuation.

[Final validation](evidence/p7-cleanup-validation-20261014.json): fresh isolated production compilation, 13 P7 smoke groups, 11 cleanup/recovery groups and all 27 affected P3 API groups passed. Typecheck passed; lint zero errors and one existing warning. All eight original migration hashes match the preceding manifest. P6 source reconciliation remains 18 files, 11 identical and seven expected P7 changes; no full P6 rerun is claimed. The final 30-day exact-job audit found zero old eligible terminal rows; no history was deleted.

## Demonstrated deadline gap and candidate fix

Original operator candidates/claim and owner cleanup claim treated any non-null `cleanup_after` as eligible. In a fresh loopback stack, an expired staging object with a future cleanup marker was listed and claimed before that marker; the reproduction transaction was rolled back. Current website code sets cleanup markers to `now()`, and hosted audit found no assets/future markers, so this is a demonstrated boundary defect, not evidence that live member files were prematurely deleted.

The repository candidate query now uses `coalesce(cleanup_after,expires_at)<=now()`. A reviewed SQL candidate applies the same effective deadline to operator listing/claim and owner claim. An explicit cleanup marker takes precedence over staging expiry, attached objects always reject, owner/asset locks and receipt replay semantics remain. Future-date denial preserves status, charge and receipt count. The two-day marker used by the test is an injection, not an approved retention period.

[Review SQL](review/cleanup-deadlines-and-role.sql), SHA-256 `3405c261fc92b99c2a3f6c53b88f71ff248816c10b00eadb95d9ff26b98fb496`. **Not hosted-applied; no migration version/ledger entry assigned.** Supabase CLI is not installed in this environment; do not invent a timestamp/version or replay an old applied migration. This is an isolated-tested review artifact to place in a separately generated, ordered additive migration before any hosted cleanup activation. All original eight hosted migration artifacts remain unchanged.

## Minimal database role and execution boundary

Candidate creates `member_profile_maintenance` as NOLOGIN, NOINHERIT, non-superuser and without RLS bypass. Only private schema usage, reads of `enabled/maintenance_enabled/cleanup_batch`, an explicit singleton SELECT RLS policy and the three operator cleanup RPCs are granted. It cannot read private profile rows; no login password, adapter membership, Storage permission or schedule is added to the hosted system. A synthetic loopback adapter alone received membership to test the role.

Initial isolated role test exposed a missing settings-read RLS policy; the corrected candidate supplies it. The runner now rejects unavailable settings with a typed configuration error and accepts only the two fixed operation-role names. Default service-role dry-run compatibility remains; destructive execution still rejects every non-loopback database/Storage target. Current hosted role is absent, confirmed by the read-only audit. Do not reuse operations admin credentials for future cleanup.

Physical removal must use the Storage API, not SQL deletion from `storage.objects`. The executor sequence remains: check hold, obtain session advisory lock on a reviewed session/direct connection, list bounded due/unattached candidates, claim under owner/asset locks, recheck hold, remove exactly the returned validated object key, prove physical absence, recheck hold, acknowledge, retain charge on failure and retry. Attached media, receipts, owner records and reservations are never selected as generic cleanup targets. Transaction pooler is unsuitable for this session advisory lock; it needs a reviewed direct/session connection. [Official Storage deletion guidance](https://supabase.com/docs/guides/storage/management/delete-objects).

The current local alert task and private hosted monitor are not physical cleanup schedulers. No production Storage credential with reviewed least privilege, hosted executor/fencing verification or physical cleanup schedule exists. Only fresh synthetic loopback objects were removed in the tests.

## Current settings and retention decisions

[Hosted read-only audit](evidence/p7-retention-hosted-audit-20261014.json) verified CA-TLS/target/held transaction, staging TTL 86,400 seconds, staging slots 3, media preparation budget 500,000,000 bytes, cleanup batch 10, zero assets/attachments/objects/receipts and one reservation. Stored values are not evidence of recurring deletion or final legal retention approval.

| Category | Preparation rule | Readiness |
| --- | --- | --- |
| Unattached staging | Use its persisted expiry; current configuration is 24h; explicit future marker wins in the candidate | PASS configuration/local eligibility; BLOCKED hosted candidate apply and executor |
| Detached/replaced media | Existing Save sets marker now; any future waiting period must be an actual approved policy, not invented here | BLOCKED future policy/hosted executor |
| Attached/current media | Always exclude, including inactive/banned owners; preserve data and current access restrictions | PASS isolated protection |
| Owner profile/private DOB/Auth/onboarding | No generic cleanup, DOB rewrite, onboarding rerun or retention promise introduced | BLOCKED broader reviewed necessity/correction/withdrawal/retention |
| Idempotency receipts | Preserve current replay records; byte cap prevents uncontrolled admission, not automatic pruning | BLOCKED lawful retention/expiry design |
| Username reservations | Preserve permanent reservation semantics; no pruning | PASS preservation |
| Private operations report | Singleton report overwrite is bounded; no user records are deleted | PASS current monitor |
| Owned Cron run history | Owner approved 30 days for exact INFIRALS monitor technical history only; terminal rows after exact job identity review | PASS preparation/dry-run; BLOCKED activation, no prune executed |
| Encrypted recovery snapshots | Off-device current ZIP retrieval already hash-verified; no backup rotation/deletion invented | PASS existing handoff; BLOCKED broader cadence/retention/coherent nonempty recovery |

Any future Cron-history plan must first check exact job ID/name/command/owner, exclude running/unfinished rows, retain unrelated jobs and preserve an approved review copy. The interval must be approved, and a dry-run must report aggregate eligible count before any separately authorized deletion. Do not copy a generic global history DELETE example. [Official Cron history guidance](https://supabase.com/docs/guides/cron/quickstart).

Owner's 30-day approval means retaining monitor execution timing and pass/fail history for thirty days in the planned policy. It does not expire or delete accounts, profiles, images, DOB, idempotency receipts or username reservations. A read-only exact-job count is prepared; there is no global DELETE statement or new pruning scheduler. No historical logs are deleted now.

## Recovery and exact next boundary

Both hosted gates remain false. The new SQL only changes eligibility forward and preserves existing privacy restrictions. Keep applied files/ledger untouched; take a fresh reviewed encrypted backup and confirm source/function/permission drift before a later formally versioned apply. A recovery must not restore older broad public permissions or overwrite current owner/media/receipt/reservation state. If an executor is ever enabled and fails, hold maintenance, stop only its exact owned job, keep delete-pending state/charge and inspect physical absence before acknowledgment.

PASS can be recorded for demonstrated local fixes, minimal-role preparation, isolated operations and read-only hosted settings. Hosted candidate installation, real recurring executor, retention decisions, long-run reliability and the original deployed production gate remain BLOCKED. Current preparation does not authorize live deletion or deployment.
