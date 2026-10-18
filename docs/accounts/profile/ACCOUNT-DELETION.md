# Account deletion: 24-hour grace period

Owner-approved on 15 October 2026. Changes run on localhost:3001 with the existing backend; no website deployment, commit or push.

## Member behavior

- Account has a Delete account card below Sessions. On mobile it is the fourth Account tab.
- Delete account requires the existing security check, an email OTP for the signed-in account, and typing DELETE. No browser-supplied email or owner ID is accepted.
- Scheduling immediately hides the profile and disables profile/media changes. The deadline is stored in PostgreSQL as request time plus 24 hours. Repeat requests do not reset it.
- A private recovery page shows the server-adjusted countdown, the scheduled date, Cancel deletion and Delete permanently now. Signing in again during the grace period returns to that page.
- Cancel before the deadline restores the same account/profile/media. No media is removed during the grace period.
- Delete permanently now requires fresh email verification and DELETE confirmation, then skips the remaining grace period.
- The worker removes the member's private profile media through the Storage API before removing the Auth user. Database foreign-key cascades remove active profile/library/connections/preferences data and sessions. Only the selected owner's exact media folder is touched.
- Storage/Auth failure leaves a private durable retry job and the account deactivated. Once irreversible processing starts, cancellation is unavailable. Leases and owner lifecycle locks prevent concurrent processing and uploads racing the final cleanup. Different uploads retain shared owner locking and individual request locks.
- Google is the protected primary sign-in method when linked. Its Primary account button explains this in the shared info toast; it does not unlink Google or delete the external Google account. Discord/Google accounts at their providers are not deleted. Existing username reservations, security counters, backups and the separate launch-update subscriber list follow their existing policies; this feature does not promise to erase every retained copy or revoke provider grants that INFIRALS no longer holds tokens for.

## Local runtime and deployment gate

`ACCOUNT_DELETION_WORKER_ENABLED=true` is enabled in local configuration. Next's Node runtime starts a worker immediately and every 60 seconds; first use of the deletion service also ensures it is started. Build processes do not run deletion jobs. Queued deadlines survive browser closure and server restart. While the local server is stopped, jobs remain queued and run after it restarts; local execution is not an always-on hosted scheduler.

The protected GET/POST `/api/account/deletion/worker` endpoint is also ready for an external scheduler. It requires a dedicated server-only `ACCOUNT_DELETION_WORKER_SECRET` (at least 32 characters), sent as `Authorization: Bearer <secret>`. The local secret was generated without output. No values belong in Git.

Before deployment, use a persistent Node server with the worker enabled or configure an authenticated once-per-minute scheduler to invoke that endpoint. Request-only/serverless hosts cannot rely on an in-process interval. No public scheduler or deployment has been created in this local task. Under a healthy running worker, due jobs are picked up on the next minute; transient upstream failures remain retryable rather than being falsely marked deleted.

## Applied schema

`20261015121526_member_profile_account_deletion.sql` adds only the private RLS-enabled queue and subject-derived/service-only functions. Neither anon nor authenticated can access the table or execute these functions. The existing adapter reaches them after Auth getUser, session verification and owner-key binding. Signed HttpOnly proofs bind email verification to the same owner, email, stage and ten-minute expiry. Public/profile media gates reuse the existing unavailable-state checks. Deployment/release settings and existing user data were preserved by the schema apply.

Schema evidence: `evidence/account-deletion-db-check-20261015.json` and `evidence/account-deletion-db-apply-20261015.json`.

## Verification

- TypeScript and lint pass, apart from the existing unrelated catalog-script warning.
- Webpack production build passes.
- Focused tests cover proof tampering/expiry/owner mismatch, CSRF/owner-key rejection, confirmation, schedule versus delete-now, countdown clock skew and restart semantics, worker startup/overlap/build guard, plus existing sign-in and connection regressions.
- Disposable PostgreSQL tests cover 24-hour scheduling, idempotency, deactivation/public denial, cancel preserving data, deadline cancellation denial, upload lifecycle locks, storage-failure retry, media-before-Auth ordering, cascades, private-function permissions and peer isolation.
- `node scripts/run-profile-p2-services.mjs --account-deletion` uses real loopback Auth/PostgreSQL/private Storage. It verifies schedule/cancel, deadline-driven physical media and Auth deletion, session rejection, peer preservation and permanent-now. No hosted account is scheduled/deactivated/deleted for testing.
- Browser proof covers the desktop cards, primary-account toast, deletion confirmation opening/Escape, and the fourth mobile tab at width 390 with no horizontal overflow. The real owner's OTP/send/final-delete buttons were not submitted. The countdown recovery UI was not exercised on the real owner.

Evidence: `evidence/account-deletion-real-services-20261015.json`, `output/account-security-deletion-desktop.jpg`, `output/account-primary-toast.jpg`, `output/account-deletion-verification.jpg`, `output/account-delete-mobile-fourth-tab.jpg`, `output/account-security-mobile.jpg`.

Implementation references: [Supabase identity/user management](https://supabase.com/docs/guides/auth/managing-user-data), [Auth admin deleteUser](https://supabase.com/docs/reference/javascript/auth-admin-deleteuser).
