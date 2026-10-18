# P7 free-only capacity review

**Current status:** reviewed accounting migration and prepared capacity settings are now stored on the held-off hosted backend; [actual apply/recovery/monitor record](P7-HELD-OPERATIONS.md). The earlier preparation-only/unapplied statements below are historical snapshots. No production feature enable or deployment; calibration, recurring operations and policy gates remain BLOCKED.


14 October 2026. Preparation delivered. **500,000,000 bytes total media budget is owner-approved for this preparation. No production settings, paid plan, deployment or public feature enable was performed.** The new accounting migration is prepared and tested locally, not applied to hosted PostgreSQL.

## Measured result and limits

[Capacity evidence](evidence/p7-capacity-20261014.json): PASS. A fresh portable loopback PostgreSQL had 500 synthetic Auth identities, 500 actual onboarding rows, 500 saved profiles and 500 permanent username reservations. The actual restricted repository ran onboarding/Save batches at concurrency 16, and owner/public reads at concurrency 32. Its connection pool remains four. This is 500 members exercised in bounded batches, **not 500 simultaneous HTTP requests or real Auth sign-ins**.

| Operation | Calls | Batch concurrency | Total elapsed | p95 |
| --- | ---: | ---: | ---: | ---: |
| Onboarding RPC | 500 | 16 | 178 ms | 8 ms |
| Initial owner read + admission + Save | 500 | 16 | 832 ms | 51 ms |
| Owner snapshot | 500 | 32 | 195 ms | 14 ms |
| Sanitized public projection | 500 | 32 | 157 ms | 13 ms |

These local-machine timings exclude HTTP, hosted CPU/network, real password hashing, moderation/provider latency and frontend rendering. They are not a production throughput/SLA promise. Source simulated Auth schemas and SQL-inserted identities are explicitly test-only. Privacy assertions checked absence of owner UUID and DOB in projections. Final DB hold denied owner reads and returned no public projection while retaining all 500 profiles.

Logical counters were 768,741 private bytes and 153,376 receipt bytes for this short synthetic workload. This excludes physical PostgreSQL indexes, Auth/session data and future receipt growth; it is not a total database usage estimate.

## Image size and quality

The unchanged normalizer outputs 512px WebP avatars and at most 1600px character images, quality 85. Six existing local samples produced avatars of 21.7–31.3 KB and characters of 26.5–85.7 KB. Portrait tests used explicit top square crops, matching a user-selected crop; no automatic face detection is claimed. Visual contact-sheet review found recognizable faces and intact character silhouettes. Character alpha, output dimensions and metadata stripping passed. Existing art was already optimized, so these small outputs are not a guaranteed average for member uploads.

Additional deterministic high-entropy inputs within the API input-size ceilings produced a 106,254-byte avatar and a **2,194,728-byte character**. Five hundred such characters alone require about 1.10 GB. Therefore 500 MB can support 500 ordinary small-media profiles, but cannot guarantee every member's maximum allowance.

Seventy-two normalizations ran as 24-item bursts at concurrency 1, 4 and 8. Four and eight both took about 0.32 seconds for the small samples; concurrency eight increased p95 latency. No increase to processing concurrency is justified by this result. Stress-image decoding was measured separately, not mixed into those bursts. [Normalized visual samples](../../../output/qa/p7-capacity/normalized-contact-sheet.png).

## Demonstrated quota correction

The existing implementation charges `reserved_bytes` until confirmed object deletion. An avatar initially reserves 1,048,576 bytes and a character 4,194,304 bytes, even if the saved output is much smaller. The old proposed 4,000,000-byte member cap rejects a character reservation before normalization. The earlier capacity arithmetic based only on saved bytes did not reflect this reservation behavior.

Prepared migration `20261014145200_member_profile_finalized_media_charge.sql` preserves maximum staging reservations, then reduces the charge to **persisted output_bytes only after successful validated finalize**. The existing server calls finalize after private Storage upload acknowledgement. Failed/unconfirmed uploads remain fully charged; deletion failures still retain their charge. Replay uses persisted output bytes, not a changed caller value. The previous internal implementation has no direct service/member/anonymous EXECUTE permission. No existing rows are backfilled.

SHA-256: `773bdde687fcaeae15c0d297774821435bb2aeb103d622596ff088eb8da0ea70`.

Apply order: after the already hosted P2, P3, P7 release-operations and region-selection migrations. **Do not rerun the original atomic apply bundle or onboarding migration.** Hosted release/maintenance must remain OFF; take a fresh approved encrypted backup and review current artifact hashes before a separately controlled apply. This candidate changes no public DTO, image format, browser contract or privacy permission.

SQL tests passed for rejected finalize retaining full reservation, successful finalize shrinking to actual bytes, stable replay, storage-full denial and preserved rows. [Real-service smoke](evidence/p7-capacity-service-environment-20261014.json) passed 13 groups including actual private Storage upload followed by equal reserved/output bytes. [Affected P3 regressions](evidence/p7-capacity-regression-environment-20261014.json) passed 27 groups, including corruption, replacement, upload/finalize/deletion failure and quota races.

## Selected preparation values

| Setting | Prepared value | Scope/decision |
| --- | ---: | --- |
| Total charged media | 500,000,000 bytes | Owner-approved preparation budget; includes staging/replacement charges |
| Per-member charged media | 10,485,760 bytes (10 MiB) | Revised engineering proposal to admit current avatar/character reservations and a normal replacement; global cap still applies |
| Monthly media delivery | 1,000,000,000 bytes | Initial measured pilot proposal; provider/frontend traffic must be monitored separately |
| Uploads/member/day | 10 | Retained proposal |
| Global processing admission/hour | 100 | Local gate tested: 100 admitted, next 20 limited; hosted processing/moderation calibration still BLOCKED |
| Owner operations/member/hour | 120 | Retained proposal |
| Owner operations/global/hour | 5,000 | Revised proposal; previous 1,000 is exhausted by 500 first Saves with admissions alone |
| Public reads/hour | 5,000 | Revised bounded proposal, not a throughput guarantee |
| Unattached staging slots/member | 3 | Retained proposal |
| Unattached staging retention | 24 hours | Retained proposal; recurring safe cleanup host still BLOCKED |
| Logical private bytes / receipt subset | 50 MB / 25 MB | Retained proposal; receipts not silently pruned |
| Cleanup batch | 10 | Retained proposal; no actual member data deletion |

These are stored in a non-secret preparation JSON. Only the 500 MB budget is treated as an explicit numeric owner choice; revised rates/member cap and retention remain proposals pending final operational approval/calibration. No paid upgrade is permitted. A 100/hour processing cap means 500 first avatar uploads arriving together cannot all finish immediately; admission rejects excess for later retry, with no durable background queue promised.

At 500 KB saved media/member, 500 members occupy about 250 MB before staging/overlap. At 1 MB/member, they occupy the entire 500 MB allocation and have no replacement headroom. A new upload may be denied before the budget is physically full because it must reserve its maximum output safely. Limit-hit behavior preserves existing images/profiles and blocks relevant new work; it does not delete data or prevent existing Auth merely because media is full. Egress exhaustion can temporarily stop media delivery, so monitoring must precede the cap.

## Recovery and release boundary

Keep the existing independent DB hold and app feature flag OFF during recovery. Preserve ready/staged objects, owner rows, receipts, reservations and latest privacy restrictions. Roll frontend back only to a compatible version; the finalize signature is unchanged. Do not drop the new function/schema or overwrite hosted data with the synthetic database. A return to conservative reservation accounting would need a reviewed forward migration which restores charge accounting and preserves restrictions; never reduce charges for unconfirmed objects.

PASS: local capacity, normalization, prepared accounting fix and affected checks. BLOCKED: hosted apply of this additional migration, final operational values/monitoring/cleanup runner, applicable age/guardian/vendor/privacy duties, deployed-preview verification. Support delivery to `help@infirals.in` forwarding to the owner's Gmail is now **owner-confirmed PASS**, not independently read from Gmail; `official@infirals.in` receipt is not separately proved.

Next boundary: review/approve final operational configuration and separately verify the new held-off migration against the hosted target. Website/Worker/preview deployment and public enable remain excluded. P7 preparation delivery is separate from the production release gate, which remains BLOCKED.

## Reproduce

`node --conditions=react-server tests/profile-p7-capacity.test.mjs` reuses portable PostgreSQL in a fresh loopback directory, without `.env` loading. `node scripts/run-profile-p2-services.mjs --p7-capacity` runs existing isolated real Auth/Storage/P7 browser checks and 27 affected P3 regressions; `--p7-capacity-smoke` runs the final 13-group smoke without repeating P3. All own processes stop; website 3001, unrelated runtimes, hosted data and prior outputs are preserved. Test moderation approval/CAPTCHA settings are synthetic and explicitly scoped.

Initial rehearsal failures were test-transaction mismatches: synthetic onboarding/public probes used repeatable-read instead of the existing API's read-committed mode, conflicting on quota locks. They were corrected to match the actual API, without adding retries or changing application transaction policy. The sandbox could not initialize native PostgreSQL; the authorized fresh-loopback run succeeded with normal workspace access. Failed temporary outputs were retained.
