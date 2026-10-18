# INFIRALS accounts, connections, and coins

Planning and phased implementation, 11 October 2026. Provider setup is saved; the owner authorized the first login/register implementation. See IMPLEMENTATION.md and SETUP-STATUS.md for current validation. Profile connections and coin rules remain later phases. No deployment or old-data cleanup has been performed.

## Recommended foundation

- Supabase Auth for Google, Discord, and email authentication.
- Supabase PostgreSQL for profiles, connections, game identities, and the coin ledger.
- Resend custom SMTP for public authentication emails, with a verified sending domain.
- Cloudflare Turnstile plus server-side rate limits for signup and email abuse protection.
- Existing Next.js application for the interface and server endpoints. No separate backend is necessary for the first release.

Use one authentication system. Do not combine Supabase Auth, Clerk, and Better Auth. Better Auth is an alternative if running authentication inside our application becomes a priority; it creates more operational responsibility.

## Cost boundaries checked today

Supabase Free currently includes 50,000 monthly active users, a 500 MB database, 1 GB file storage, and two active projects. Inactive projects pause after one week. Automatic backups are not included; establish and test an export/recovery process before valuable balances are launched.

Resend Free currently permits 3,000 emails per month and 100 per day. This limits email OTP logins as well as verification/recovery messages. Supabase's default sender is restricted to team addresses and is unsuitable for public registration.

Turnstile has a free plan. Provider quotas and hosting still apply. This is a zero-cost starting configuration within quotas, not a promise of free operation at any scale. Domain renewal is separate. Vercel Hobby is for personal/non-commercial use; confirm hosting eligibility for the brand before launch.

Sources:
- https://supabase.com/pricing
- https://supabase.com/docs/guides/auth/auth-smtp
- https://resend.com/pricing
- https://developers.cloudflare.com/turnstile/plans/
- https://vercel.com/docs/plans/hobby

## Member journey

1. Register or log in using Google, Discord, or the selected email method.
2. The provider verifies identity; the server validates the callback/session.
3. Create one stable INFIRALS user ID and its profile, once.
4. First-time onboarding collects a unique handle, display name, and required terms acknowledgement. Exact fields are TBD.
5. Open the profile/dashboard. Subsequent logins reuse the same account.
6. Profile settings offer connections, wallet history, security, and deletion controls as each phase ships.

User confirmed Google and Discord plus email login with both password and OTP. Verify email at signup; provide password reset and OTP as an alternative login route. A separate magic-link flow is not yet requested. Keep sign-in sessions persistent enough that a new email is not needed for every visit.

## Login identities versus profile connections

Login identities establish access to the INFIRALS account. Profile connections grant optional access to external services or record a verified external identity. Do not implicitly turn every profile connection into a login method.

An email or Google user can connect Discord from their signed-in profile. Supabase supports verified same-email identity linking and signed-in manual linking for different emails; manual linking is currently documented as beta. Linking and conflicts must be tested before launch.

Require recent authentication for login-method changes. Verify control of the external identity through the provider. Enforce unique provider/account IDs so one Discord or game account cannot belong to two members. If a provider identity already belongs to another member, block the connection and offer a reviewed recovery path; never silently merge profiles or wallets. Do not allow removal of the last usable login method.

Discord server membership, role checks, and automatic joining are separate features requiring their own permissions/bot configuration if requested.

Source: https://supabase.com/docs/guides/auth/auth-identity-linking

## YouTube connection

Google login does not establish YouTube channel ownership. A user may log in with one Google account and connect a channel from another account.

From Profile → Connect YouTube, request only the permissions needed for the confirmed feature. For verified channel display/stats, start with read-only access. Retrieve channels accessible to the authorized user, select the intended channel, and store its stable channel ID and verification time. Handle users with no channel and users with multiple channels.

User confirmed channel ownership verification and channel stats. Start with channel name/avatar, subscribers, total channel views, and video count. Use authorized channels.list with mine=true for the connection check; reading stats by a public channel ID alone does not verify ownership. This verifies access to the channel through Google, not a person's real-world identity. Private Analytics metrics such as watch time, revenue, or audience demographics remain outside the initial scope.

Posting/uploading/managing videos is a separate scope and product decision. Public OAuth scope verification and YouTube API quotas may apply. Tokens requiring persistence belong in encrypted, server-only storage; never profile rows exposed to the browser. Support refresh failures, reconnect, and disconnect/revocation. For a one-time ownership check, avoid keeping tokens when continuing access is unnecessary.

The user prefers reusing the existing V3 Google Cloud project/OAuth client. Reuse is conditional on ownership, current approval status, allowed scopes, and updated redirect URLs. A regenerated client secret does not itself redo OAuth consent verification; new permissions or material application changes may trigger review. Google service-account keys are not a substitute for members' YouTube OAuth consent.

User confirmed credentials are in Vercel environment settings and cleanup includes both V3 old users/YouTube links and old OAuth access grants. Preserve the Google Cloud project/client. Local V3 source uses Clerk for authentication and MongoDB for application user records, so both services must be inventoried before deletion. Do not drop unrelated collections or the whole database. Review dependencies such as historical coin records, referrals, and team records; define treatment before removing users.

V3's YouTube helper requests youtube.readonly and returns an access token; the inspected user schema stores channel details but no OAuth token fields. Availability of revocable tokens is not established. Google's token revocation requires a user's access/refresh token; client credentials alone cannot enumerate and revoke every old user's consent. Revocation can affect all scopes granted by that user to the same Google project, so assess other project integrations before revoking. If no token is available, affected users may need to remove access through Google account settings. Revoke supported old grants before deleting the credentials needed for revocation; retain only an appropriately protected recovery backup and audit outcome.

User identified the V3 Vercel project as infirals in onotos-projects: https://vercel.com/onotos-projects/infirals. The current linked V5 project is infirals-v5. Access status: Vercel connector project listing returned 403 for team_427sUU7vyQ0wIp50XuszHCXv (onotos-projects). The CLI fallback is unavailable locally. No remote secrets, users, grants, or settings were changed. Confirm access to the intended Vercel team before continuing the remote inventory.

Revocation source: https://developers.google.com/identity/protocols/oauth2/web-server#tokenrevoke

Sources:
- https://developers.google.com/youtube/v3/guides/authentication
- https://developers.google.com/identity/protocols/oauth2/web-server
- https://developers.google.com/youtube/v3/determine_quota_cost

## Games

Every game gets its own integration assessment. Do not promise universal game OAuth or stats access.

- Manual player ID: explicitly unverified; useful for display or tournament forms.
- Provider authentication: verified ownership when the provider supports it.
- In-game challenge: a verification option only where INFIRALS has a trusted server integration.

Steam supports website linking through OpenID. Riot/Valorant integration has production approval requirements. Confirm the user's first game list before selecting implementations. Never request a member's game password. Store stable provider/player IDs rather than assuming display names never change.

Sources:
- https://partner.steamgames.com/doc/features/auth
- https://developer.riotgames.com/docs/valorant

## Proposed data responsibilities

| Data | Responsibility |
| --- | --- |
| Auth users and identities | Managed by Supabase Auth |
| Profiles | Handle, display name, avatar, onboarding state, public-field choices |
| Connected accounts | Provider ID, user ID, permission scope, verification status; no public tokens |
| Private provider credentials | Encrypted tokens when needed, accessible only to authorized server operations |
| Game accounts | Game, stable ID, verification method/status |
| Wallet and coin ledger | Integer amounts, immutable earning/spending/reversal history |
| Reward claims | Unique event/claim identifiers to prevent duplicate rewards |
| Security/admin audit events | Sensitive connection changes and administrative wallet actions |

Final table names, fields, retention, and schema are TBD. Enable row-level security on exposed tables, with ownership rules. Public profiles must expose only approved fields; emails, credentials, and audit records remain private. Admin roles must be server-controlled.

## Coin rules and security

User deferred coin configuration. Do not implement earning, spending, purchase, expiry, or transfer rules yet. Non-purchasable community points remain a proposal, not an approved rule.

The browser requests a reward/spend operation; the server verifies the user, eligibility, and trusted evidence. Apply ledger entry and balance updates in one database transaction, with concurrency protection and unique claim identifiers. A retry must return the prior result rather than award twice. Reject insufficient funds and unauthorized balance edits. Correct mistakes through audited reversal entries, never by deleting history.

Do not reward a typed game ID or a client-reported action as verified evidence. Earnings, spending, limits, expiry, transferability, abuse controls, and reversal rules need definition before implementation. Buyable coins or cash redemption change the scope and require a separate product/security review.

## Setup needed

Existing Codex Supabase, Vercel, auth, database guidance, and image-generation capabilities are enough to start. No new plugin is required. Tool availability does not establish that an account connection has been authenticated.

Owner setup:
1. Create/select a Supabase organization and project, then authenticate its Codex connection for the intended project.
2. Create a Google Cloud OAuth application; enable YouTube Data API only when that phase starts.
3. Create a Discord Developer application for social login.
4. Create a Resend account, verify a sending domain via DNS, and configure Supabase SMTP.
5. Create Turnstile site/server keys for approved hostnames.
6. Configure secrets in local/deployment environment settings, never in chat or committed files.

Development, preview, and production callback URLs must be configured deliberately. Existing GitHub/Vercel connections help with review/deployment; Gmail inbox access is unnecessary for member login. A Discord bot is unnecessary for login alone.

## Delivery phases

1. Confirm email method, onboarding fields, primary routes, login/link/recovery behavior, age/privacy requirements, and admin access.
2. Save a recoverable checkpoint of the current Coming Soon experience before changing auth-related source. Build and test in a preview environment.
3. Ship login/signup, session handling, logout, recovery, protected profile shell, and database access rules.
4. Add Discord linking/unlinking, then YouTube connection with its confirmed permissions. Games follow individually.
5. Implement the wallet only after earning/spending rules are approved.
6. Test desktop/mobile, keyboard, reduced motion, callback errors, expired sessions, account conflicts, forbidden data access, duplicate rewards, concurrent spending, deletion/revocation, and restore procedures. Run lint, typecheck, and production build.
7. Review the completed preview, then switch Register Now to the tested flow and monitor failures.

## Outstanding questions

- Which games first?
- Vercel access to onotos-projects/infirals; MongoDB/Clerk inventory and backup before the confirmed cleanup?
- Required signup fields, dashboard destination, public profile visibility, and account deletion expectations?
- Expected launch traffic, admin users, and provider accounts/domain ownership?

The coin artwork is an independent authorized asset edit. Its source and prompt live under assets/accounts; exported files live under public/assets/accounts. No auth endpoints, database changes, or live registration behavior were changed for this proposal.
