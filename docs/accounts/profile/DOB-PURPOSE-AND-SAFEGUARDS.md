# Required private DOB: purpose and release safeguards

**Latest DOB policy amendment, 14 October 2026:** owner selected **no minimum profile age and no guardian approval step**; required/private valid DOB and post-Save immutability remain. [DOB policy amendment](P7-DOB-POLICY-AMENDMENT.md) supersedes earlier 14+ statements. Editor/API changed; new additive calendar-only SQL is isolated-tested, **hosted-unapplied**. Existing hosted age-14 SQL remains. [Final candidate verification](evidence/p7-dob-policy-amendment-20261014.json): 13 final P7 smoke groups, full P2–P6/Auth regressions, 15 focused groups, production build/typecheck and lint passed; zero errors, one existing warning. Majority-minor audience is owner-reported. No consent exemption/legal clearance, deployment or public enable inferred; children/region/vendor/privacy and production release gate remain BLOCKED.

14 October 2026. Local candidate and operational preparation only. No deployment, live data change or public launch.

The owner requires DOB to assess eligibility for future staff applications, online events and LAN events. Preserve the required real calendar date, future-date rejection, owner-only access, and existing post-Save immutability. Profile Save does not admit a member to any activity. Birthdays remain a separate opt-in preference; birthday delivery is not implemented here. Future payment services have independent eligibility and verification requirements.

## Current privacy amendment

[14+ privacy release packet](P7-PRIVACY-RELEASE-PACKET.md) contains the refreshed official source review, concrete guardian/correction/withdrawal requirements, operator decisions and release evidence needed. Both help and official Gmail receipts are owner-confirmed PASS; response handling remains BLOCKED. The 2025 intermediary source below is historical and must be read with the February 2026 amendment. October 2026 DPDP textual corrections were checked. No legal clearance or consent implementation is implied.

## Candidate and access matrix

| Item | Status | Evidence / scope |
| --- | --- | --- |
| Required private DOB | PASS | Existing API validation and SQL normalization; isolated P7 full run and P3/P4 regressions. No stored member DOB changed |
| Public exclusion | PASS | Populated private names/DOB excluded from visitor HTML, Flight/RSC, JSON and metadata in isolated P5/P6 checks |
| Purpose shown at collection | PASS | Named information-icon button beside the required marker opens a themed DOB purpose popover with `/privacy#member-profiles`; keyboard and touch access. Local candidate only |
| Terms/privacy disclosure | PASS | Candidate explains saved public Overview, private DOB, planned activity purposes, separate eligibility, correction/report contacts and pending provider/retention review. Disclosure is not legal certification |
| Service eligibility | NOT APPLICABLE | No staff/event/LAN/payment eligibility service is implemented or activated in P7 |
| Future reviewer access | BLOCKED | Design requirement: return the minimum eligibility result plus policy/version, not full DOB. No reviewer role/API granted |
| Age assurance | BLOCKED | Member-entered DOB is not verified age. No government-ID collection or verification service introduced |
| Profile minimum age / region rules | PASS / product decision; legal scope BLOCKED | Owner confirmed 14+ and required/private DOB. All-regions legal/guardian requirements remain unreviewed; age choice is not clearance |
| Guardian consent | BLOCKED | No reviewed, implemented parent-verification/consent/withdrawal flow. Accepting Terms cannot substitute for required consent |
| Corrections | BLOCKED | Intake/runbook prepared below. Existing editor/API remain immutable; no privileged correction endpoint or verified end-to-end support correction exists |
| Privacy deletion/withdrawal | BLOCKED | Manual request intake defined; lawful retention, deletion tooling, backup expiry and verification remain unresolved. No real-data deletion performed |
| Operational owner | PASS | Current INFIRALS owner personally handles moderation/support/incident response. `infirals@gmail.com` is the owner's internal contact; support/report intake `help@infirals.in`, privacy/legal `official@infirals.in`. Alias receipt is owner-confirmed, response handling remains unverified |
| Contact delivery | PASS / owner confirmation | Both help and official receipt checks owner-confirmed; not independently read. Actual response/correction/withdrawal handling remains BLOCKED |
| Retention / vendor / legal review | BLOCKED | No invented retention duration, parental exemption, provider approval or jurisdiction clearance |

## Use and access rules

1. Use DOB for the stated eligibility purposes. For each future activity, define age threshold, cutoff date/timezone, geography and guardian/attendance requirements before accepting applications. These requirements do not follow from a profile being saved.
2. Evaluate eligibility on the server against the activity's policy. Restrict the result to the applicant and authorized activity reviewers. Do not copy DOB to public cards, analytics events, browser storage, third-party moderation requests or general staff exports.
3. Keep full DOB accessible only through the owner's private session and strictly necessary operational access. Existing service credentials can access private data: do not describe them as technically unable to do so. Future reviewer permissions require their own audit.
4. Explain actual processing and pending integrations accurately. Do not claim events or staff applications are connected, that entered DOB is verified, or that a birthday preference sends an email today.
5. Review whether collecting exact DOB during profile Save is proportionate to the planned uses, rather than waiting until an application/event needs it. The owner currently selects required collection; record that choice for privacy review, not as proof of legal necessity.

## Manual correction and privacy-request preparation

- Initial correction/report intake: `help@infirals.in`. Privacy access, correction, deletion or withdrawal intake: `official@infirals.in`. Owner receives operational alerts at `infirals@gmail.com`; never publish that inbox in a member profile.
- Ask for the account handle, requested action and brief reason. Do not ask for passwords, OTPs or identity-document scans in the initial email. Verify control through an approved existing account channel; possession of a public username is insufficient.
- Check the account, affected saved profile, current restrictions and receipt/revision behavior in an authorized private environment. Restrict the case record; keep personal values out of public tickets and release evidence.
- A DOB correction needs a reviewed privileged implementation and tests. Do not bypass existing immutability with an ad hoc database update. It must preserve operation receipts, reconcile owner response/revision semantics and any future eligibility results, and preserve blocks/unavailability/media authorization.
- Deletion/withdrawal requests need a reviewed retention and legal-hold decision covering Auth, onboarding, profile, media, receipts, backup copies and permanent username reservations. Do not promise universal immediate deletion or remove reservations through generic cleanup. No live deletion or onboarding migration rerun is authorized by this runbook.
- Define and publish the applicable complaint response deadlines after reviewing which Indian intermediary/privacy duties apply. Do not invent an SLA or claim a ticket system exists. Verify mailbox delivery before release.

## Younger users and law: verified sources, unresolved applicability

India's DPDP Act defines a child as under 18 and section 9 addresses verifiable parent consent and children's data safeguards. The commencement notification places section 9 eighteen months after Gazette publication in November 2025, scheduled May 2027; it is not an effective section-9 prohibition on this candidate as of 14 October 2026. The current IT/privacy/intermediary framework still needs an applicability review. Payments are not the trigger for personal-data responsibilities.

The Act also has a publicly available data exclusion. Do not assume it exempts private email, DOB, onboarding, sessions, drafts or receipts merely because some profile fields are public. A Minecraft audience alone does not settle whether a service is directed to children. All-regions access requires a review beyond India; US covered under-13 services and EU consent-based children's processing have separate rules.

Primary sources checked 14 October 2026:

- [DPDP Act, sections 2, 3 and 9](https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf)
- [Official phased commencement](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf)
- [DPDP Rules, rule 10 and commencement](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf)
- [Indian intermediary rules](https://www.meity.gov.in/static/uploads/2025/10/89503cda634da5cc2de011d288638b76.pdf)
- [FTC COPPA audience/age guidance](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)
- [EU children's consent safeguards](https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/legal-grounds-processing-data/are-there-any-specific-safeguards-data-about-children_en)

Before public release, obtain an applicability review of the actual data flow, intended audience, launch date, region policy, vendors/transfers, complaints and retention. Record the reviewer, date, conclusions and required implementation. Do not label this document legal approval. Website deployment remains excluded; P7 production gate remains BLOCKED.
