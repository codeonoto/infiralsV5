# P7 DOB policy amendment: no minimum profile age

14 October 2026. Latest explicit owner instruction supersedes the earlier 14+ decision: accept a valid DOB without a profile minimum-age gate; no guardian approval step requested. Owner states the audience is mainly minors looking for esports teams. **Held hosted DOB policy applied; production release gate BLOCKED.** [Hosted continuation](P7-HOSTED-DOB-AND-MONITOR.md) supersedes the earlier hosted-unapplied snapshot. This is a product-policy change, not a determination that children's/privacy duties can be ignored.

DOB remains required/private, a real calendar date, not future, and immutable after first Save. No arbitrary malformed value is accepted and existing DOBs are not rewritten. Future staff/event/LAN/payment eligibility remains independent and unconnected. Existing Auth/onboarding is preserved. Other validation, ownership, region selection, private projection, release hold and media permissions remain intact.

## Reviewed change and configuration boundary

The shared DOB validator now checks calendar validity only. Editor and API no longer apply the age-14 threshold. Candidate Terms describe the current no-minimum product policy and retain the pending applicable age/privacy review; no guardian verification or public-availability promise was added.

Historical applied migration files are unchanged. New artifact `20261014213000_member_profile_dob_calendar_only.sql`, SHA-256 `c4080533b454b8f7e24c3443a8ba258e3d5553b4785fa601d43d4a5122d1418c`, removes only the age check in the private P7 normalization stage called by the existing regional wrapper. Base validation and region checks remain. Execute remains revoked for PUBLIC/anon/authenticated/service_role; no privilege expansion, data backfill, release/maintenance enable or public projection change.

Intended apply order is after existing P2/P3/P7/region and actual-byte capacity artifacts. Require a reviewed held-off target and verified backup/access before a separately reviewed apply. This exact artifact is **hosted-applied with release and maintenance OFF**: hosted SQL now has the calendar-only policy. [Actual held apply](evidence/p7-dob-policy-hosted-held-apply-20261014.json) preserved all 28 recorded table fingerprints and private permissions. No app/Worker/preview deployment or public enable was performed.

## Verification

15 focused groups, both isolated production compilations, final typecheck/lint (zero errors, one existing warning), the full 12 P7 + P2–P6/Auth regression chain and final 13-group P7 smoke passed. Full regression run preceded final year-zero rejection; final fresh smoke covers that refinement with actual-byte capacity migration. See [DOB policy results](evidence/p7-dob-policy-amendment-20261014.json) for executed results and environment. Isolated services use synthetic users/images/budgets/moderation/CAPTCHA only. The dedicated service test exercises synthetic age 10, 15 and 19 through SQL normalization, initial API Save and subsequent actual editor Save; public response must not contain DOB. Empty/impossible/future DOB and changing an already saved DOB must reject. Direct internal function EXECUTE must remain denied. Feature-off and independent DB hold remain covered.

Prior age-14 evidence remains historical rather than being relabelled as current acceptance. Current P6 reconciliation and candidate manifest record new source hashes; original P6 and applied migration evidence stay preserved. No claim of guardian approval, verified age, international clearance or production children-data readiness follows from local tests.

## Recovery and release status

Keep app, independent database release and maintenance OFF, with production media disabled. Preserve owner data/media/receipts/reservations and current restrictions. To change eligibility later, use a reviewed forward policy amendment; do not blanket-delete or silently rewrite existing DOBs or reopen restricted profiles. A stricter future policy needs an explicit treatment of existing members before enable.

| Item | Status | Scope |
| --- | --- | --- |
| No minimum profile age / no guardian step | PASS / owner decision | Local candidate behavior only, not legal approval |
| Required/private DOB and saved-date immutability | PASS / isolated candidate | Actual isolated API/editor/SQL and private/public checks |
| New SQL artifact on hosted backend | PASS | Exact reviewed held apply, preserved member data/permissions; no launch |
| Guardian/children's data, all-regions/provider review | BLOCKED | Majority-minor audience now explicit; no reviewed exemption or approval |
| DOB necessity, correction, withdrawal and retention | BLOCKED | Existing review packet remains unresolved |
| Public launch / website/preview deployment | BLOCKED | Held; no hosted verification |
| Later activity/payment eligibility | NOT APPLICABLE | Future independent services not connected |

Next boundary: finish current isolated verification and document the changed candidate, then stop at preparation. The recorded held DOB and monitor changes were separately authorized; do not infer further apply, deployment, guardian-law bypass or public launch. [Privacy release packet](P7-PRIVACY-RELEASE-PACKET.md) remains the review checklist with its earlier 14+ snapshot superseded by this amendment.
