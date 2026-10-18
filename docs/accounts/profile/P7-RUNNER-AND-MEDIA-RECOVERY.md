# P7 operational runner and recovery preparation

14 October 2026. **Preparation delivered; production release gate BLOCKED.** This record supersedes earlier statements that portable recovery and physical media recovery preparation are entirely untested. It does not certify hosted media backup, off-device files, a deployed scheduler or public release.

| Readiness item | Status | Evidence and actual scope |
| --- | --- | --- |
| Portable encrypted database recovery | PASS | [Portable recovery](evidence/p7-portable-recovery-20261014.json): all three existing encrypted archives decoded and hash checked using the independent owner key/envelope. Owner confirmed locked iPhone note and full key re-entry. No agent key upload or secret logs |
| Standalone recovery pack verification | PASS | [Offline verification](evidence/p7-offline-pack-verification-20261014.json): prepared standalone verifier checked all three real archives locally; no plaintext written or hosted restore. Original Windows account is not required by the verifier |
| Encrypted backup files off-device | BLOCKED | Concrete ignored ZIP prepared, owner copy not yet confirmed. Saved key alone cannot recover lost backup files |
| Private physical-media archive and recovery | PASS | [Eight operations groups](evidence/p7-operations-recovery-20261014.json), actual isolated Auth/PostgreSQL/private Storage/Next, synthetic objects only |
| Complete hosted database and physical-object recovery | BLOCKED | Hosted inventory currently zero objects. Local test restores exact bytes into a new private bucket; it does not prove a coherent restored hosted database/object snapshot or production backup collector |
| Cleanup held/off and safe retry | PASS | Same isolated eight groups: hold skips object calls, attached asset preserved for inactive owner, overlap skipped, failure remains delete_pending and charged, retry confirms absence before acknowledgment |
| Hosted maintenance dry-run | PASS | [Read-only held result](evidence/p7-maintenance-hosted-dryrun-20261014.json). No object requests or deletes; maintenance remains OFF |
| Recurring cleanup, monitoring and alerts | BLOCKED | No deployed runner, schedule, binding or alert delivery. Hosted CLI supports only --dry-run; real cleanup entrypoint is restricted to verified loopback test services |
| Existing feature-off behavior | PASS | [Latest isolated service environment](evidence/p7-operations-service-environment-20261014.json): 13 P7 smoke plus eight new operations groups and production compilation passed. Synthetic CAPTCHA/moderation injections remain labelled |
| Help and privacy inbox receipts | PASS | [Support routing](evidence/p7-support-routing-20261014.json). Both receipts owner-confirmed from Gmail; no independent mailbox inspection |
| Guardian/region/vendor/legal/correction/retention duties | BLOCKED | 14+ is product policy, not legal clearance. Required private DOB, owner responsibilities and request runbook do not establish guardian consent or completed request handling |
| Website/Worker/hosted preview deployment and launch | BLOCKED | Excluded by current boundary; candidate remains undeployed |
| Future staff/events/LAN/payment services | NOT APPLICABLE | No later service connected |

## Concrete recovery pack

Local ignored file: `output/qa/p7-release/infirals-p7-encrypted-recovery-pack-20261014.zip`, 1,212,919 bytes. SHA-256: `bb66c42cee6dd981d2e2efc2a472cb45d5987a87afcb5006181a114dabf15ef6`.

Contains three encrypted targeted database archives, the encrypted portable key envelope, an offline Node verifier and instructions. The raw recovery key and Windows-protected master-key file are excluded. Encrypted Auth records include sensitive password hashes and account/onboarding/Storage metadata; handle even encrypted copies as private. This is not a complete Supabase platform/provider configuration or physical-object backup. No cloud upload has occurred.

The owner saved the key manually in a locked iPhone note and completed full key-match verification in the private desktop window. The launcher was corrected to display the explicitly requested interactive window; helper cryptographic processes remain hidden. No screenshots, clipboard transmission or key in process arguments. Key purpose is backup decryption, not INFIRALS sign-in.

Before relying on an off-device copy, verify the complete ZIP size/hash and extract all contents together. The included verifier runs offline in an interactive Node terminal and accepts a hidden key prompt; never pass the key in command arguments or chat. Keep the key separate from the encrypted pack. Original copies and local restore directories remain preserved; do not delete them during this preparation. Off-device destination, successful copy and accessible recovery retrieval remain unverified until the owner confirms them.

## Non-destructive recovery and privacy compatibility

Contain first: keep independent DB release and maintenance OFF, app feature OFF and media disabled. Confirm existing Auth, private account and onboarding still work. Preserve schema, owner rows, objects, receipts, charges and permanent username reservations. Repair forward; do not rerun onboarding or drop tables/functions.

Verify the complete encrypted archive before any restore. Restore database only into a fresh isolated target and physical objects only into a fresh private bucket. Reconcile current bans, blocks, availability, attachment and media authorization before considering traffic. Never use an older backup to make restricted content public. Keep current DTO/finalize compatibility and actual-byte charging when rolling back frontend code; an old frontend must remain held until separately verified. No hosted restore/overwrite/delete is provided here.

Physical archive format uses AES-256-GCM for objects and the private manifest, with per-file nonce/tag/hash validation. Bounds are 4 MiB/object, 500 MB total, 5,000 entries and 4 MiB manifest. Wrong key, tampered ciphertext, unsafe keys, incomplete/oversized manifests and overwrite attempts reject. Test archive keys were ephemeral and discarded; these synthetic archives are not the owner's real recovery copy. A consistent production database/object collector, copy cadence and retention remain unresolved.

Cleanup retains charges until Storage deletion and confirmed absence. It rechecks current maintenance state, attachment/owner constraints and deletion acknowledgment; a failed deletion stays charged and retryable. Only own disposable local objects were deleted. The verified session advisory lock assumes direct PostgreSQL connection affinity and a pool with at least two connections; this is not proof of safety with Hyperdrive connection pooling.

## Free-only recurring-runner proposal, not deployed

A prospective Cloudflare hourly UTC schedule would make 24 cycles/day, bounded to 10 candidates/cycle. Estimated maximum SQL work is about 210 statements/cycle, 5,040/day before other account usage. This is a planning estimate, not measured production CPU, bandwidth or concurrency. Workers Free currently allows 100,000 requests/day, 10 ms CPU/invocation and five Cron triggers/account; Hyperdrive Free allows 100,000 database statements/day. IO waiting is distinct from CPU, but encryption and parsing still consume CPU. Shared usage and actual account eligibility/free capacity have not been checked. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Hyperdrive pricing](https://developers.cloudflare.com/hyperdrive/platform/pricing/), [Cron documentation](https://developers.cloudflare.com/workers/configuration/cron-triggers/).

Before implementation/deployment, review a minimal dedicated operations role instead of copying the broad runtime/admin credentials. Use verified strict TLS, disabled query caching for current permission/maintenance decisions, bounded requests/logs without owner IDs/object keys/secrets, awaited work and a tested database lease/transaction lock with fencing compatible with pooling. Verify actual CPU, limits, overlap/retry, alert receipt and provider usage. No Worker, Hyperdrive binding, credential, Cron trigger or paid service was created. Production media remains disabled; no limits imply a free-service guarantee.

## Exact next boundary

Owner handoff may complete the separate encrypted file copy using an explicitly selected existing free private destination. All subsequent production scheduler/provider configuration, real cleanup, legal/guardian/vendor approval, hosted preview/deployment and public enable require their own concrete reviewed scope. Website deployment and launch remain held. P7 preparation is delivered; do not mark the original production/deployment exit gate passed without its actual evidence.
