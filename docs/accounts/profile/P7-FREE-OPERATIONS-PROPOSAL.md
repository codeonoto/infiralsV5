# P7 free-plan operating proposal

**Current status:** reviewed accounting migration and prepared capacity settings are now stored on the held-off hosted backend; [actual apply/recovery/monitor record](P7-HELD-OPERATIONS.md). The earlier preparation-only/unapplied statements below are historical snapshots. No production feature enable or deployment; calibration, recurring operations and policy gates remain BLOCKED.


14 October 2026. **500 MB media-budget preparation approved; production settings not activated. Other numeric values remain proposals pending operational approval/calibration.** Owner confirmed 14+ required/private DOB and requested free-of-cost work. No paid upgrade, paid verification provider, new ticket product or website/hosted-preview deployment is authorized.

## Current capacity amendment

[Measured 500-member review](P7-CAPACITY-REVIEW.md) supersedes earlier 250 MB and 4 MB/member arithmetic. The added actual-byte quota migration is isolated-tested but hosted-unapplied. No setting is activated. Historical preflight claims below predate the held-off hosted apply/adapter; consult current readiness and evidence.

## Verified current prerequisites

[Hosted preflight](evidence/p7-hosted-preflight-20261014.json) verifies strict TLS, PG 17.11, two preserved Auth/onboarding records, no Storage objects/buckets, no profile schema/adapter and empty migration ledger. Onboarding was manually applied previously; never rerun its migration. [Support routing](evidence/p7-support-routing-20261014.json) confirms help/official aliases enabled and forwarding to the owner's inbox; help-address receipt is now owner-confirmed; official-address receipt is not separately verified.

Supabase's [current Free plan](https://supabase.com/pricing) lists 500 MB database, 1 GB file storage, 5 GB uncached egress, 5 GB cached egress and no managed automatic backups. These are shared project allowances, not dedicated profile capacity. Current read-only database size is approximately 11.3 MB. Usage includes indexes, Auth, other features and provider traffic; logical profile counters are not a platform billing meter. No application setting can guarantee perpetual free availability or prevent unrelated project traffic consuming allowances. Stop/restrict the feature before limits; never silently purchase extra capacity.

## Proposed conservative release caps

Values below are engineering proposals requiring owner approval and actual environment calibration. Decimal bytes are used to leave headroom against published GB/MB allowances.

| Setting | Proposed value | Purpose |
| --- | ---: | --- |
| Normalized media global bytes | 500,000,000 | Owner-approved preparation budget; leaves provider storage headroom |
| Normalized media per member bytes | 10,485,760 (10 MiB) | Revised proposal admits existing upload reservations and replacement; shared cap still applies |
| Ready/pending staging slots per member | 3 | Limit abandoned staging growth |
| Staging TTL | 24 hours | Unattached staging only; never attached media expiry |
| Upload admission per member/day | 10 | Bound image processing/moderation abuse |
| Global processing admission/hour | 100 | Revised proposal: local quota gate tested; hosted processing capacity not established |
| Owner operations per member/hour | 120 | Allow ordinary edits and retries |
| Owner operations globally/hour | 5,000 | Bound aggregate mutation demand |
| Public projection reads/hour | 5,000 | Bound public API workload |
| Media delivery bytes/UTC month | 1,000,000,000 | Reserve uncached egress headroom; counter charges before download |
| Profile logical private-data bytes | 50,000,000 | Fail new work before DB growth becomes unbounded |
| Receipt subset bytes | 25,000,000 | Preserve retry/privacy correctness by denying new writes at capacity |
| Cleanup batch | 10 | Small reference-checked deletion batch |

Current application media delivery remains held off. Do not enable it merely because caps exist in SQL. Provider traffic, Storage download overhead, Auth, public HTML/Flight, uploads and frontend host usage are not fully covered by the media counter. Measure actual provider usage before release. Do not change the established input/output image contracts as a hidden quota workaround.

## Retention proposal and important exceptions

- **Staging:** expire only unattached staging after 24 hours. Claim → exact object removal → acknowledge; keep pending bytes charged on failure. Owner/current-reference checks must hold for inactive owners too.
- **Saved owner/profile/media:** retain until a reviewed replacement/removal or validated deletion request. No blanket TTL and no generic bucket cleanup.
- **Receipts:** do not prune or compact until retry horizon and response-replay/privacy semantics are specified and tested. Proposed byte caps stop new work rather than deleting durable history. A cap is a temporary operational bound, not a complete long-term retention policy.
- **Username reservations:** permanent under the approved contract; never removed by cleanup or restore.
- **Encrypted recovery copies:** propose 30 days for routine copies, with three successful generations maximum, plus a preserved pre-migration copy until migration acceptance/incident closure. Legal hold and valid privacy requests may require a different decision. No backup deletion is performed by this proposal.
- **Case records:** collect minimum information, restrict access, and define a reviewed closure/retention policy. Do not promise a duration or irreversible deletion before approval.

Existing local restored real-data directory and encrypted bundle require restricted access. Windows CurrentUser DPAPI recovery relies on that account/key; an account-loss disaster recovery plan remains pending. No free-tier managed backup or full physical Storage backup is claimed.

## Recurring operating procedure proposal

Current owner: moderation, support/privacy, database/Storage operations and incident response. Public reports: help@infirals.in; privacy/legal: official@infirals.in; internal contact: infirals@gmail.com. No ticket system introduced.

1. Review provider usage, failed requests/moderation, cleanup backlog and capacity at least daily while profiles are enabled. Proposed warning points: 70% of each feature cap; hold before 90% of the relevant provider allowance after accounting for other project use. These are proposed monitoring thresholds, not configured alerts.
2. Run a read-only cleanup candidate report hourly, bounded to the proposed batch. Do not expose storage keys/member values in monitoring output. Apply deletion only through the approved reference-checked operator path; no real-data deletion authorized here.
3. A recurring cleanup runner needs a host that remains available. The owner's sleeping/offline PC is not reliable scheduling. Reusing an existing free Worker/Cron may be feasible only after checking its actual free allowance, scoped credentials and deployment authorization. No new Worker deployment/schedule or provider upgrade has occurred.
4. After a missed maintenance window, alert the owner and retain pending charges. Stop new staging if cleanup is unhealthy; do not loosen limits or drop receipts.
5. During incident response, set independent DB release hold off and pause maintenance, then app-off/restart and actual denial probes. Preserve blocks/unavailability/attachments/receipts/reservations. Forward-fix in an isolated copy. Resume maintenance separately from release traffic.

## Remaining required decisions / evidence

| Item | Status |
| --- | --- |
| 14+ profile policy and private required DOB | CONFIRMED product choice; enforcement verification recorded separately |
| Free-only work, no paid upgrades | CONFIRMED constraint |
| Production caps | 500 MB preparation approved; revised member/rates and final activation BLOCKED pending calibration |
| Proposed backup retention | BLOCKED pending owner approval; no deletion implied |
| Retry/receipt retention horizon | BLOCKED; retain and fail closed in interim |
| Guardian/region/vendor/legal applicability | BLOCKED; 14+ and Terms do not establish legal clearance |
| Maintenance host, scheduler and alerts | BLOCKED; no recurring hosted operations activated |
| Real mailbox delivery and hosted OTP/OAuth/recovery | Help receipt/recovery owner-confirmed; OTP/Google/Discord checked separately; no deployed-preview proof |
| Hosted apply/runtime adapter | BLOCKED pending current artifact/preflight/recovery/atomic-apply verification |
| Website/hosted preview deployment | Excluded by owner; production release verification unavailable |

A free-only implementation can reduce operational risk; a formal independent legal clearance is not generated by code/tests and is not promised for free. Resolve these decisions before public launch. P7 remains IN PROGRESS / production gate BLOCKED.

## Capacity explanation requested by owner

250 MB profile media supports approximately 62 members at the full 4 MB allowance, 250 at 1 MB average, or 500 at 500 KB average. These are approximate normalized-media storage calculations, not limits on total registered accounts. Staging/pending objects reduce usable capacity. 1 GB delivery supports about 2,000 downloads of a 500 KB image or 10,000 of a 100 KB image, before other traffic/headroom; a profile view may request more than one object and repeated downloads. Do not call these profile-view or active-user guarantees. Database capacity depends on actual libraries/receipts/history; measure representative records and retained replay bodies before quoting account capacity.

Owner asked whether those allowances suffice, not approved activation. Recommendation is a measured small pilot with usage alerts and fail-closed caps. No unlimited public launch or issue-free operation is promised. Free-only constraint means stopping/limiting when allowances are exhausted, not buying upgrades.
