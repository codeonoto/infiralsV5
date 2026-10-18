# Discord sign-in identity and public-profile display

Owner-approved direction, 15 October 2026: one linked Discord identity is reused for sign-in and profile display. Public visibility remains optional. Google/email members link Discord in Account → Sign-in → Methods. Members who already sign in through Discord have the identity available without a second authorization.

## Implemented

- Public profile → Connections → Discord opens instructions and **Go to sign-in methods**, not the standalone provider connection flow.
- Account → Sign-in → Methods reads real linked Auth providers and provides **Link Discord**. The route uses Supabase `linkIdentity`, not `signInWithOAuth`, so linking targets the already authenticated account.
- Linking opens a new tab and uses a dedicated callback with a signed ten-minute owner binding, browser cookie and exact PKCE flow identifier. Callback checks the current owner before exchanging the code and checks the returned owner afterward. No provider credentials, auth codes or tokens are exposed in response pages/logs.
- After authorization, **Refresh sign-in methods** refreshes the available identity. Existing direct-Discord login identities are read automatically on profile load.
- Connections displays linked Discord, including whether it is Hidden/Public. Its control changes visibility, not login access. It does not offer generic profile disconnect/remove actions for Discord.
- **Show Discord on public profile** defaults off. It is bound to both the provider ID and exact Auth identity row; a replacement or newly linked identity does not inherit old consent.
- Public profile API and direct `get_member_overview` RPC reads exclude legacy saved Discord social links and use only the current consented Auth identity. Private email/metadata/sign-in methods are not included.
- Sign-in unlink has a confirmation dialog, requires another supported verified login identity and clears public visibility before unlink. If visibility cannot be cleared, unlink does not run. Hiding the public profile keeps Auth identity intact.
- Other providers, including the connected YouTube channel and subscriber count, retain their existing flow.

## Applied backend schema

`supabase/migrations/20261015160000_member_profile_discord_signin_visibility.sql` was applied to the existing hosted backend used by localhost. The private `discord_visibility` table has RLS and no anon/authenticated table access. Subject-derived functions allow the existing server adapter to read/update visibility. The existing public projection function is preserved behind a private wrapper, including its release, availability and block gates. Existing profile content and Auth identities are preserved.

## Provider configuration and live linking verified

After explicit owner confirmation, **Allow manual linking** was enabled on project `uvyolagblkpfmagfxskg`. The exact local return URL is present in the saved redirect allowlist:

`http://localhost:3001/auth/link/discord/callback`

The manual-linking setting applies project-wide; the INFIRALS endpoint limits its own flow to Discord. The existing Site URL and other provider settings were preserved. Discord Developer Portal continues to use the existing Supabase `/auth/v1/callback`.

The local Link Discord flow reached the successful dedicated callback. Refresh and a full page reload both showed **Discord, Google** on the same existing account, with the Discord username present. **Show Discord on public profile** remained unchecked. No public visibility change or real-account unlink was performed. A fresh sign-out/sign-in round trip and real visibility/unlink lifecycle are not claimed as tested.

Evidence: `output/discord-signin-linked.jpg`, `output/discord-signin-linked-callback.jpg`, and `output/discord-manual-linking-enabled.jpg`.
## Validation

- TypeScript pass.
- Lint pass, one pre-existing unrelated unused-variable warning.
- Production build with supported webpack fallback pass.
- Node tests: signed state integrity/expiry/PKCE binding and last-login-method checks pass.
- Disposable PostgreSQL: connection proof save/retry/collision/privacy plus Discord identity availability, hidden default, opt-in projection, replacement/relink consent isolation, hide preserving identity, unlink disappearance and private table permissions pass.
- Real browser: Discord guide navigation verified. After authorized configuration, successful linking callback and persistent Discord plus Google methods verified; public display remains off.

No Git commit/push or deployment.

[Supabase identity linking](https://supabase.com/docs/guides/auth/auth-identity-linking), [Discord provider setup](https://supabase.com/docs/guides/auth/social-login/auth-discord).


## Sign-in rows and email capability, 15 October 2026

Owner-requested UI uses Discord, Google and Email rows with real current status. Linked Discord has the same `ProfileCheckbox toggle` used in Notifications and an accessible name, without a visible toggle caption. Its public visibility behavior and saved preference are preserved. Google linking uses the existing owner-bound callback, with the requested provider included in signed state. The historical Discord callback URL remains allowlisted and is shared by the two supported OAuth methods; no additional provider settings were changed.

Email Connect opens a password setup dialog for the currently verified account email and uses the authenticated Supabase `updateUser({password})` API. The server rejects caller-selected emails/subjects, existing email/password capability, unverified accounts, cross-origin requests and invalid password lengths. User-entered passwords are cleared after submission/close and are never logged or persisted by the app. Real password entry and submission were not performed by the agent.

Supabase can support email/password on an OAuth account without adding an email identity row ([documented setup](https://supabase.com/docs/guides/auth/auth-identity-linking), [upstream issue](https://github.com/supabase/auth/issues/2085)). The private `has_email_password()` function therefore reports only a subject-scoped boolean; no password hash leaves the database. The owner snapshot carries that private capability and the sign-in methods endpoint includes Email when available. It is excluded from visitor projections. Existing email identity methods also remain recognized. Real browser verification found the current account already had password capability, so Email now correctly displays Connected without changing its password.

Validation: typecheck, lint (one existing unrelated warning), webpack production build, 22 focused Node tests, disposable PostgreSQL capability/connection/privacy tests, real desktop status, accessible switch/tab navigation, Email dialog opening/closing and unlink dialog Escape, and a 390px mobile viewport with document width 390. No fresh sign-out/sign-in, real password write or Google relinking was exercised. Evidence screenshots: `output/signin-methods-final.jpg`, `output/signin-methods-rows.jpg`, `output/signin-methods-mobile.jpg`, `output/signin-email-setup.jpg`. Private function migration apply evidence: `evidence/email-signin-db-apply-20261015.json`. No commit, push or deployment.

