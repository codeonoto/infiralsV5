# Connected account security check — 18 October 2026

## Confirmed on the current connected services

- Local development server restarted on port 3001 with normal host access. Homepage HTTP 200 and existing signed-in profile loaded successfully.
- Supabase project `infirals-v5` is ACTIVE_HEALTHY. The application's configured database credential connected using strict CA-verified TLS and a read-only transaction.
- Every member-profile table has RLS enabled. Anonymous users have no direct SELECT grants on these tables or `public.account_profiles`. Signed-in table writes are not granted. Owner-readable tables have owner/participant policies.
- An authenticated synthetic unrelated subject received zero account/profile/library/relationship rows. Direct SELECT on the private overview table was denied.
- The profile media bucket is private, with WebP-only admission and a 15 MiB object limit. Client Storage policies exclude this bucket; media access is through the application's authorization boundary.
- Five stored public projections contained no email, DOB/date-of-birth or access/refresh-token fields in the checked JSON paths.
- Connection flow identities contained no access_token, refresh_token, client_secret or password fields. Both existing flow rows were expired; neither retained a verifier. Proof-table columns store identity evidence, not OAuth access/refresh tokens.
- Active saved YouTube and Steam proofs exist; fresh upstream public statistics/identity lookups succeeded for both. The signed-in local UI loaded those saved verified connections.
- Six HTTP checks passed: homepage; unauthenticated owner access rejected (401); unauthenticated connection start rejected (401); cross-site connection start rejected (403); forged bearer rejected (401); anonymous hosted account-table read rejected (401).
- 31 focused account, session, password, connection, callback, and onboarding-fallback tests passed.

## Automatic profile creation

The live `member_initialize_account_profile` trigger is enabled. It creates private profile content/state and rebuilds the sanitized visitor projection when signup's account record is inserted. Its initial revision is positive, so a first Save in the Public Profile editor is unnecessary. All five registered accounts currently have state, content, a public overview record and a positive revision. Username/DOB/terms completion remains part of signup; logging in with a third-party identity alone cannot invent those required details.

Fresh isolated service verification passed with `node scripts/run-profile-p2-services.mjs --onboarding-dob`: actual Auth → atomic onboarding → private DOB → immediate visitor Overview without a Public Profile Save → retry preservation. The same run passed stale-save/two-tab merge checks. These were disposable local service accounts, not new hosted accounts.

## Permission hardening — APPLIED AND VERIFIED

`20261018042845_account_function_execution_hardening.sql` removes public/anon/authenticated execution from the internal RLS event helper and from the legacy three-argument onboarding helper. Its version matches the hosted migration ledger. The current four-argument DOB-aware onboarding entrypoint and sanitized public projection stay available. The owning definer can still call the internal onboarding helper.

The user explicitly approved both restrictions on 18 October 2026. The hosted migration `account_function_execution_hardening` applied successfully. Follow-up hosted checks confirmed both functions deny anonymous/member direct execution; DOB-aware onboarding remains member-callable and anonymous-denied; the owning definer retains its nested helper access; RLS and automatic-profile triggers remain active; public profile execution stays allowed; and zero registered accounts are missing automatic profile records.

The disposable PostgreSQL regression test passed again after the apply: legacy direct calls are denied, current username/DOB onboarding succeeds, private DOB remains owner-only and retries preserve saved data. The follow-up security advisor no longer reports the RLS helper or legacy onboarding helper. Remaining function advisories concern the intentionally available sanitized public projection and current authenticated signup entrypoint. The earlier automatic-review rejection was resolved by the user's specific approval; no alternative execution path was used.

## Provider and hosting limits

- Spotify, YouTube, GitHub, Twitch and Kick have local credential configuration; Steam OpenID is available. Configuration presence does not prove a successful fresh user consent/code exchange. This run did not create new provider grants, unlink users or exchange new user authorization codes.
- Instagram verification is disabled/manual-link only. X lacks credentials. Riot, Epic, Xbox and PlayStation integrations are unavailable pending their provider requirements. Discord sign-in uses Supabase Auth separately from generic profile linking.
- Supabase's leaked-password protection is disabled and requires Pro or above; the current organization is on Free. The dashboard confirms secure email change and secure password change are enabled. No paid upgrade or auth settings change was performed. [Password security and plan requirement](https://supabase.com/docs/guides/auth/password-security).
- Public sanitized-profile and authenticated onboarding definer warnings are intentional API permissions, subject to their validation and ownership checks. RLS-without-policy information on private no-grant tables is deny-by-default; no broad policies were added to hide warnings. [Function execution guidance](https://supabase.com/docs/guides/observability/advisors?queryGroups=lint&lint=0029_authenticated_security_definer_function_executable).
- Production domain callback allowlists, deployment environment, fresh provider consent flows and a full penetration test remain separate from this local/live-boundary review. No claim of zero risk or universal production readiness is made.

No screenshots, commit, push, deployment, paid upgrade or new hosted test accounts were created.
