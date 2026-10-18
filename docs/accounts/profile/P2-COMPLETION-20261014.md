# P2 completion: local/test gate passed

14 October 2026, Asia/Calcutta. Owner authorized completing the remaining P2 work. **P2 is complete for its additive database/private-storage scope. P3–P7 remain unstarted.** Earlier pending-service notes are historical and superseded by this evidence. No live Supabase project, production records, OAuth providers or deployments were changed.

## The previously pending gate

Created a disposable local stack using actual Supabase Auth and Storage services, actual PostgREST and PostgreSQL, with a local S3-compatible object backing store. The new migration applied successfully against the services' real Auth/Storage schemas. Two synthetic members authenticated through the real Auth API, received actual signed access/refresh tokens, and exercised actual public/account database and Storage HTTP endpoints.

**Six real-service test groups passed:**

1. Real identities onboarded using the preserved RPC; verified subjects used for owner/cross-member SQL permission probes.
2. Actual PostgREST safe public projection excludes private fields; private schema is not exposed. Existing onboarding table remains owner-readable, rejects direct writes and hides A from B.
3. Privileged upload/download worked. Anonymous/A/B arbitrary object download, upload, list and delete were denied. The object survived those denied deletes; a public-style Storage URL did not bypass the private bucket.
4. Tampered bearer token could not impersonate another member through Auth, PostgREST or Storage.
5. Canonical rename removed old login lookup/public URL; new canonical lookup matched the stable member. Existing real session, token refresh and email/password sign-in survived; incorrect password failed.
6. Authenticated blocked viewer saw unavailable, anonymous public viewing remained possible, and disabled profile returned unavailable.

After tests, only this run's synthetic objects/users were removed. Service reads verified their absence. All disposable services were stopped. Synthetic username reservation tombstones remain in the disposable database by design, and temporary runtime directories remain available for inspection. No cleanup touched the website checkout or hosted data.

Separate focused engine suite: **27 groups passed again**, proving all-or-nothing saves, invalid mutation rollback, DOB lock/preferences, revisions/receipt replay/conflicts, Unicode validation, rename/favourite/proof/friend/group/media rules and concurrent storage/request/staging limits. The initial delivery also records 25 passed existing regressions and passed build/typecheck. Current changed harness/test files pass lint; full lint retains the one pre-existing script warning.

Evidence: [service results](evidence/p2-supabase-service-results-20261014.json), [exact environment](evidence/p2-service-environment-20261014.json), [engine results](evidence/p2-database-results-20261014.json), [migration review and recovery](P2-DELIVERY-20261014.md).

## Exact environment and limits of the proof

| Component | Version / scope |
| --- | --- |
| PostgreSQL | Pinned embedded 17.4, fresh UTF-8 database, localhost:55439 |
| Supabase Auth | v2.197.0, source commit 4eee58f296d9698a1c2c0ae14d7a0b379c7622d3, localhost:55441 |
| PostgREST | Official Windows 16.4, localhost:55442, only public schema exposed |
| Supabase Storage | v1.81.5, commit 03a68fa7d4871ac4c87b46d003863f0bee2b5337, localhost:55443 |
| Object backing store | Test-only s3rver 3.7.1, local physical files behind S3 API on 55444 |
| Gateway | Local prefix-forwarding HTTP proxy on 55440; it does not manufacture identity/permission results |

Docker/WSL were absent. Portable sources received two narrowly scoped startup adaptations: Auth's Linux SO_REUSEPORT socket option was removed; Storage's unused Windows-incompatible file-backend import was disabled. Authentication, token validation, SQL authorization, HTTP handlers and the selected S3 backend were unchanged. No mocked Auth, JWT, PostgREST, Storage permission handler or database engine was substituted. The local S3 backing store is an integration-test fixture; hosted S3/network behavior is not claimed.

The stack also uses the current Supabase `auth.uid()` helper shape supporting `request.jwt.claims`, and Auth's database connection uses the auth search path. These are test-environment bootstrap settings, not changes to existing application/Auth configuration. The harness strips inherited application/provider environment variables, generates disposable credentials in memory and never loads project `.env`.

Private-schema mutation/ownership checks use SQL role contexts derived from actual verified Auth subjects. They are not bearer-token PostgREST calls to private member functions; those functions are intentionally unexposed. Actual bearer tokens were used for public/account reads, onboarding, block-aware public RPCs, storage and forgery checks. This is sufficient P2 database/service permission evidence; P3 must separately test its future server adapters and HTTP mutation boundary.

Production sessions, real SMTP delivery/recovery, configured OAuth/provider ownership, decoder/moderation, hosted gateway/S3 and website persistence/UI integration were not tested or enabled. Those are later-phase/release prerequisites, not remaining P2 implementation.

## Reproduction

On this prepared Windows workspace:

```powershell
npm run test:profile:p2
npm run test:profile:p2:services
```

On a fresh Windows checkout, first install root pinned dev dependencies, then run:

```powershell
powershell -NoProfile -File scripts/setup-profile-p2-services.ps1
```

Setup downloads checksum-verified official Go/PostgREST archives and pinned official service sources into ignored `output/qa/p2-services`, applies the documented startup-only adaptations and builds them. No WSL/Docker installation, Windows service, provider connection or paid service is needed. It refuses unexpected source revisions instead of resetting them. Free test ports 55439–55445 are required; engine-only tests use 55432. Each service run initializes its own fresh database, applies onboarding only there, applies P2 once, uses explicitly synthetic budgets and stops its processes afterward. It cannot silently target the project's hosted Supabase configuration.

The original guarded `tests/profile-p2-supabase.spec.mjs` can still run against a confirmed disposable loopback Docker stack using explicit P2 settings. It does not apply migrations itself or permit hosted URLs.

## Launch budget and recovery decisions

Per-member/global storage and request limits, stage TTL, receipt/counter retention, egress/admission ceiling and moderation ownership remain **TBD launch configuration** as required by the original contract. The tests' generous values are synthetic and never owner-approved production limits. The migration still inserts NULL budgets, which fail closed; P3/P7 must refresh the free-budget baseline and configure safe caps before enabling real traffic. No paid plan was introduced.

Migration SHA-256 remains `22EBE42F5CD74BBEEB20600CA5B59A16D3464E2076BC75995E93752C56AD7098`. Existing onboarding migration/RPC remain unchanged. Recovery remains forward-only and non-destructive: keep profile activation off, revoke new entry points if needed, retain private rows/media/receipts/reservations, inspect collisions instead of deleting existing resources. Live application still requires a separate explicit approval naming target, artifact/hash, backup and current environment review.

**Stop at P2.** No application API/upload processing, persistent product route, UI redesign, friend delivery, provider sync, release or deployment was started.
