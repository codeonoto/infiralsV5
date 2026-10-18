# Username and consent setup

The local implementation uses this reviewed migration for profile onboarding:

`supabase/migrations/202610110001_account_profiles.sql`

Applied on 12 October 2026 to the existing infirals-v5 Supabase project (uvyolagblkpfmagfxskg), through its SQL editor following the owner's explicit authorization. The migration creates only account_profiles, its ownership read policy, and complete_account_profile. It does not alter or delete existing Auth users, identities, or notification records. SQL is transactional. Do not rerun it: the table and function now exist.

Username/password and username/code login use a server-only secret key to resolve a chosen username to the member's Auth email. Put the project's Supabase secret key into `SUPABASE_SECRET_KEY` in the ignored `.env.local`; restart local development after setting it. Do not send it in chat, put it into source, or prefix it with NEXT_PUBLIC. The server code never returns the resolved email. Until configured, email login still works and username login gives an unavailable message.

Verified live: row-level security enabled; anonymous table reads and RPC execution denied; authenticated table reads allowed with the owner-only policy; direct INSERT/UPDATE/DELETE denied; authenticated RPC execution allowed. The public REST probe now returns permission denied instead of a missing-table error. A real member's final profile submission remains for the owner to complete, including their required policy acceptance. This is separate from website/Worker deployment, which remains on hold.

## After configuration

1. Verify the profile table's RLS is enabled; anon has no table privileges; authenticated has SELECT with owner-only policy and no INSERT/UPDATE/DELETE grants.
2. Verify complete_account_profile EXECUTE is restricted to authenticated and rejects null auth.uid().
3. Complete email signup/code confirmation, then check the chosen username, email preference, terms version/time and UUID in the profile. Attempt duplicate and case-variant usernames.
4. Complete Google and Discord signup; confirm both require choosing an INFIRALS username, and the Discord name is separate.
5. Test the same user via username and email, password and code. Verify resolved email is absent from endpoint responses, errors and logs.
6. Test a second member cannot read or overwrite the first member's profile. Test direct unauthenticated API requests and forged cookies.
7. Confirm secure recovery/password change, logout, session refresh and CAPTCHA expiry. User enters credentials/codes themselves.

The optional news checkbox records a preference only. Account update campaigns are not launched by this migration or connected to the existing Notify Me subscriber list.

Local checks: `npm run lint`, `npm run typecheck`, `npm run build`, `node --test tests/accounts.spec.mjs tests/account-profile.spec.mjs`.
