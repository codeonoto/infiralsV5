# Accounts implementation

The owner authorized implementation on 11 October 2026. Registration UI baseline is copied to `checkpoint/`; deploy history remains the production recovery point. No deployment or old-record cleanup has been performed.

## Scope shipped in source

- `/auth`: Google/Discord OAuth, email-password sign-in/signup, email OTP sign-in/signup, signup verification codes, recovery codes and password update.
- `/auth/callback`: PKCE exchange; fixed same-origin account destination, generic cancellation/error screen. No arbitrary return URLs.
- `/account`: server-validated user, email and current identities, local-session sign-out. Profile connections and coins are deferred.
- Next.js proxy refreshes sessions only on auth/account routes. Private responses use no-store. Supabase owns password hashing, email verification, rate limits and CAPTCHA token validation. Browser uses only a publishable API key; no service-role key is required.
- Cookies use SameSite=Lax and Secure over HTTPS. Supabase SSR cookies are browser-accessible as required by its browser client; protect against XSS and never log sessions. User metadata is not used for authorization.
- Turnstile fails closed for email requests. Each submitted CAPTCHA token is discarded. Social login uses the provider's OAuth verification.

## Configuration

Set the four variables documented in `.env.example`. Keep OAuth secrets and SMTP/Turnstile server credentials in Supabase, not in the repository or NEXT_PUBLIC variables. Existing local environment values were preserved; public account settings appended to the ignored `.env.local`.

`NEXT_PUBLIC_ACCOUNTS_ENABLED` defaults off when absent. Existing Register Now → Coming Soon stays in deployments without the flag and full public configuration. Build with the flag true to enable Register Now → `/auth`. Next public values are fixed at build time; a redeploy is required to change them.

Supabase allowlist is exact: http://localhost:3001/auth/callback, https://infirals.in/auth/callback, https://www.infirals.in/auth/callback. Site URL is https://infirals.in. No wildcard preview callbacks. Configure a specific preview callback before testing a preview.

Signup, sign-in and recovery email templates use `{{ .Token }}`, not links. Codes are 8 digits and expire after 600 seconds. Minimum password length is 8, updated with owner confirmation on 14 October 2026 and verified after reloading provider settings. Signup and recovery candidate forms also enforce 8; existing password sign-in accepts existing credentials. Secure password change and secure email change are enabled. Leaked-password protection is a paid feature and remains off on Free.

Cloudflare accounts widget accepts infirals.in and localhost; existing notification widget was untouched. Remove localhost after testing if no further local testing is needed.

## Validation

- `npm run lint`
- `npm run typecheck`
- `npm run build`
- With accounts-enabled server: `node --test tests/accounts.spec.mjs`

The four integration checks cover anonymous access, forged session rejection, external callback destination rejection and available login methods. Browser checks and real provider/email flows are recorded in SETUP-STATUS.md. Passing build tests does not establish successful OAuth or email delivery.

## Before public launch

Complete email OTP signup/login, password signup/login/recovery, sign-out, refresh persistence, OAuth consent/cancellation and mobile/keyboard checks. Review the accounts privacy disclosure, retention/deletion process and any onboarding terms before enabling public registration. No member deletion, account merging or wallet administration is exposed in this phase.

Future profile tables need explicit schema, ownership RLS and grants because automatic table exposure is off. No application tables, coins or reward rules have been invented in this phase. Supabase Auth already supplies the stable member UUID and identity tables.

Sources: https://supabase.com/docs/guides/auth/server-side/creating-a-client , https://supabase.com/docs/guides/auth/auth-email-passwordless , https://supabase.com/docs/guides/auth/auth-captcha .

## Username/profile refinement (local source)

The owner requested required INFIRALS usernames for every signup method and one identifier field accepting either username or email. The implementation adds account_profiles with an owner-only read policy and authenticated creation RPC, social onboarding, optional email updates and terms acceptance. The username resolver runs exclusively on the server with SUPABASE_SECRET_KEY; that key is not yet configured. The owner authorized the profile migration on 12 October 2026; it has now been applied to infirals-v5 and its table/RPC permissions and owner-only policy verified live. See PROFILE-SETUP.md for setup status and remaining member-submission verification, and [figma-uml/README.md](figma-uml/README.md) for the current diagrams.

Local auth now also uses /auth/email for password login, code send/verify and recovery requests. Sign-in codes do not create new users; account creation happens through signup or social onboarding. Provider names never initialize an INFIRALS username. Email signup uses transient form state and Auth metadata for recovery of the chosen fields, then authenticated POST /account/profile after verification. Account GET does not write profiles.

Marketing preference is stored separately from the existing Notify Me list. No campaigns or emails were sent by this implementation work. Authenticated end-to-end verification remains pending after database/key setup.
