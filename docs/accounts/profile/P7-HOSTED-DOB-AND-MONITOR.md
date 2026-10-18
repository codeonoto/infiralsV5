# P7 held hosted DOB policy and recurring usage monitor

14 October 2026, Asia/Kolkata. Owner authorized the proposed backend update and remaining operational setup. **Hosted preparation configured; production release gate BLOCKED.** Required/private valid DOB has no minimum-age threshold; no guardian flow added. Website/Worker/preview deployment, public enable and member-data deletion did not occur.

## Actual results and scope

| Item | Status | Actual evidence |
| --- | --- | --- |
| Reviewed no-minimum DOB migration | PASS | [Held hosted apply](evidence/p7-dob-policy-hosted-held-apply-20261014.json): exact artifact applied, one private normalization function and ledger entry changed, 28 table fingerprints unchanged; no profile creation/backfill |
| DOB calendar validation and held permissions | PASS | Hosted synthetic normalization accepts ages 10/15/19 and rejects missing/year-zero/impossible/future dates. Internal function EXECUTE remains denied; current direct projection/media held probes PASS |
| Fresh pre-DOB recovery | PASS | [Encrypted copy/local restore](evidence/p7-dob-policy-preapply-backup-recovery-20261014.json), restored only into a new loopback DB; process stopped, original data/copies preserved |
| Private monitoring migration | PASS | [Five isolated PG groups](evidence/p7-monitor-local-20261014.json): missing limits, singleton updates, exact-cap alert, old-window exclusion, private ACL/RLS and transaction overlap |
| Fresh pre-monitor recovery | PASS | [Encrypted copy/local restore](evidence/p7-monitor-preapply-backup-recovery-20261014.json), includes held applied DOB schema; no hosted restore |
| Actual recurring monitor setup | PASS | [Hosted install](evidence/p7-monitor-hosted-install-20261014.json), [scheduler proof](evidence/p7-monitor-hosted-runtime-20261014.json). pg_cron 1.6.4 installed, own hourly UTC job active; one-shot proof actually updated the private report and self-unscheduled |
| First normal hourly tick / long-running reliability | BLOCKED | Hourly configuration read back; separate one-shot invocation observed, first regular hourly tick and long-run provider pause/CPU calibration not yet observed |
| Current usage and restricted adapter | PASS | [Read-only usage/adapter probe](evidence/p7-capacity-hosted-monitor-20261014.json): holds OFF, counters zero, zero cleanup candidates; physical DB 17,594,035 bytes (3.52% of prepared 500 MB reference). Logical meters are not complete provider billing/egress usage |
| Cleanup production runner | BLOCKED | [Maintenance dry-run](evidence/p7-maintenance-hosted-dryrun-20261014.json) held, no object access/delete/claim/acknowledgment. No recurring physical-media deletion job; maintenance remains OFF |
| Cap alert state | PASS | Private DB report records missing-config/cap-hit state. It is not email/Discord delivery |
| Automatic alert delivery | BLOCKED | No email sent and no delivery integration configured. Owner inbox/contact remains recorded; existing help/privacy receipt checks do not prove automated alerts |
| Portable recovery and owner handoff | PASS | [Current five-archive verifier](evidence/p7-current-pack-verification-20261014.json), [handoff](evidence/p7-current-backup-handoff-20261014.json). Same previously verified iPhone key, complete archive-list authentication, no raw key/DPAPI master in pack |
| Off-device files / complete platform and physical-media recovery | BLOCKED | Outside-V5 folder is still same PC/drive. Owner manual off-device copy unconfirmed. Selected archives exclude provider/Cron configuration, outside-schema records and physical Storage files |
| Existing application verification | PASS / prior current candidate | Final 13 P7 smoke, full P2–P6/Auth chain, 15 focused groups and both isolated production compilations passed in [DOB amendment](P7-DOB-POLICY-AMENDMENT.md). This continuation changed operations scripts and additive DB monitoring only; five monitor groups plus three recovery-boundary groups and final typecheck/lint passed |
| Children/regions/vendors/DOB necessity/correction/withdrawal/retention | BLOCKED | Owner selected no age gate/guardian step and reports mainly minor audience; no exemption/legal clearance invented |
| Website/preview deployment and public launch | BLOCKED | Held; no undeployed candidate described as hosted-preview verified |
| Staff/events/LAN/payment/birthday delivery | NOT APPLICABLE | Future services not connected |

Final local runtime check found no remaining Next process/listener. Restored the same checkout/default local output on port 3001 without clean/reset or stopping unrelated processes; tracked config/source hashes stayed identical. [Read-only final runtime check](evidence/p7-main-runtime-final-20261014.json): Auth HTTP 200 with password control, profile-off API HTTP 404/UNAVAILABLE and private no-store. Only 3001 remains among the checked runtime ports; all disposable service/restore ports are closed. Local preview restoration is not website deployment.

## Artifact order and configuration

Keep all original migrations unchanged. After original P2, P3 boundary, P7 operations, region selection and actual-byte charging:

| Version | Artifact | SHA-256 | State |
| --- | --- | --- | --- |
| 20261014213000 | member_profile_dob_calendar_only.sql | c4080533b454b8f7e24c3443a8ba258e3d5553b4785fa601d43d4a5122d1418c | Hosted-applied held OFF |
| 20261014223000 | member_profile_operations_monitor.sql | 13d1435e951e2db1bd5bf92b08fc1737cb0e98dcfb6b906644a1d3ca4ac9467e | Hosted-applied held OFF |

[Fresh ledger/preflight](evidence/p7-hosted-preflight-20261014.json) records eight versions including the original manually applied onboarding baseline. Never rerun onboarding or original package. Runtime remains the NOINHERIT/non-superuser/non-RLS-bypass adapter, strict CA TLS and session/direct connection. Existing server-only variable names remain `MEMBER_PROFILE_DATABASE_URL`, `MEMBER_PROFILE_DATABASE_CA_FILE`, `MEMBER_PROFILE_AUTH_URL`, `MEMBER_PROFILE_AUTH_KEY`, `MEMBER_PROFILE_STORAGE_KEY`, `MEMBER_PROFILE_ORIGIN`, `MEMBER_PROFILE_ENABLED`, `OPENAI_API_KEY` and `MEMBER_PROFILE_MODERATION_POLICY`; operations-only admin uses `PROFILE_RELEASE_DATABASE_URL`. No values are recorded here; no new external credentials/vendor were provisioned.

DB release and maintenance are false. App profile flag and production media remain held. New `member_profile.operations_monitor` has one singleton row, RLS enabled and no anon/authenticated/service-role read privilege. `record_operations_monitor()` is private, SECURITY DEFINER with empty search path, client EXECUTE revoked. It reads aggregate metrics/current stored limits and updates only that one private operations row. Transaction advisory lock prevents overlapping report writes; no public/auth/member/media/receipt changes, network request or cleanup call.

Own job `infirals-profile-p7-usage-monitor` runs the private SQL function once each UTC hour, at minute zero (IST minute 30). The separate one-shot ten-second proof job self-unscheduled after its first attempt. Snapshot time and successful Cron history proved the report actually updated. Existing jobs were preserved; no global Cron logging setting changed. [Direct-role permission audit](evidence/p7-monitor-hosted-permissions-20261014.json) passed: Cron schedule EXECUTE grant exists, but anon/authenticated/service/adapter lack Cron schema USAGE and direct job INSERT, so they cannot schedule. Private monitor EXECUTE and snapshot SELECT remain denied. Server timezone is UTC. pg_cron run history itself grows independently and has no configured retention/pruning here; owner retention decision and measured growth remain open. [Official Cron overview](https://supabase.com/docs/guides/cron), [job/history behavior](https://supabase.com/docs/guides/cron/quickstart).

No paid plan upgrade, purchase or new paid provider occurred. The singleton is bounded; scheduler logs, DB resource use, platform pauses and provider meters still require monitoring/calibration. This is not a guarantee of unlimited free operation or email alerts.

## Recovery handoff and containment

Current file: `S:/CoreProjects/INFIRALS-P7-Recovery-20261014/infirals-p7-encrypted-recovery-pack-current-20261014.zip`, 2,961,846 bytes. SHA-256: `471f2b350ff2fe7264a81363b4eee631d5390199032fd49d708450c371d35827`. Source/copy hashes match. Five encrypted archives and the independent envelope verify with the same key already saved/verified in the owner's locked iPhone note. Verifier authenticates the complete expected archive list, refuses missing/altered lists/files and checks decrypted archive hashes without plaintext writes. Legacy three-archive envelopes remain compatible. Old ZIPs and all original copies are preserved. The owner must manually save the complete current ZIP privately off-device; no cloud upload occurred.

Archives are pre-change recovery snapshots, not a coherent current platform/media export. Included SQL is review-only, not permission to replay applied migrations or enable traffic. Restore into fresh isolated DB/private media targets only; reconcile current restrictions, owner records, media attachments, receipts and reservations before any return to service. A restored pre-monitor snapshot needs reviewed forward reconstruction of monitoring/Cron configuration; credentials/provider configuration and physical objects are not in these archives.

Containment keeps release/maintenance and application/media OFF. If monitoring misbehaves, deactivate only the exact owned job after checking ID/name/command; do not drop the pg_cron extension, because that removes all Cron jobs. Keep snapshot/schema/member data. A DOB-policy reversal needs a reviewed forward eligibility decision for existing users; do not bulk-delete, rewrite DOBs or restore older public permissions. No live restore/delete or privacy reversal is authorized by this record.

## Exact remaining boundary

Preparation delivered within the expanded held-backend scope. Complete tested alert delivery, separately reviewed safe physical cleanup runner, provider/cadence/log retention calibration, off-device retrieval and coherent media recovery, privacy/children/region/vendor/correction/withdrawal decisions. Deployment/public enable remain held and cannot be inferred from a scheduled aggregate monitor. The original full P7 production/deployed exit is **not passed**.
