# Accounts provider setup

Browser inspection on 11 October 2026. Login implementation is available locally behind the accounts feature flag. No production deployment change has been made.

## Verified existing services

- Vercel: browser access to onotos-projects/infirals works. The existing Google OAuth secret was securely transferred to the new Supabase Google provider after explicit owner approval; no value was printed or saved locally. Connector access previously returned 403 and has not been repaired by browser login.
- Google Cloud: project `infirals`; existing verified web OAuth client preserved. YouTube Data API v3 and verified youtube.readonly scope preserved. Added and saved `https://uvyolagblkpfmagfxskg.supabase.co/auth/v1/callback`. Removed the Clerk callback at the owner's explicit request. Both website YouTube callbacks and existing origins preserved. Reopened client detail to verify persistence.
- Discord: existing application `Infirals!`, application ID `1475461873725079654`. Clerk callback removed as requested, and Supabase callback saved after approval. Owner configured the existing OAuth secret in Supabase; provider verified enabled. No secret reset performed.
- Supabase: `infirals-v5`, project ref `uvyolagblkpfmagfxskg`, Free plan, Mumbai, ACTIVE_HEALTHY. Owner entered database password and submitted project creation. Google provider now enabled and saved with existing credentials. Email confirmation remains enabled; anonymous sign-in and manual linking remain disabled. No application tables/migrations created.
- Resend: existing account accessible; `infirals.in` is verified and ready for sending. Cloudflare is the DNS provider. No new domain is required for the initial auth email setup unless a separate sending subdomain is chosen later.
- Cloudflare: existing account/domain accessible. An existing widget named `INFIRALS launch notifications` was found and preserved.

## Saved configuration and local verification

- Supabase project was created with Data API enabled, automatic table exposure disabled, automatic RLS enabled.
- Resend SMTP key created and configured by owner. Credential not read or displayed.
- Supabase SMTP saved by owner and verified in dashboard: auth@infirals.in, sender INFIRALS, smtp.resend.com, port 465, username resend, minimum interval 60 seconds. Settings verified against https://resend.com/docs/send-with-smtp . Owner submitted the local signup OTP test; Resend reports the verification email Delivered. Owner initially could not find it in Gmail; inbox placement and code verification remain pending.
- Cloudflare Turnstile: owner created `INFIRALS accounts`; Managed mode, infirals.in and localhost hostnames, no pre-clearance. Public site key `0x4AAAAAAFTs7ZlLTZ4D1XlG`. Secret not read or saved locally. Local CAPTCHA token integration implemented.
- Discord: owner entered existing OAuth secret and saved Supabase provider. Dashboard verified Discord ENABLED alongside Google and Email. Existing Discord app Supabase callback saved after explicit approval. No credential reset. End-to-end social login testing pending.
- Supabase CAPTCHA saved by owner. Dashboard verified protection ON, provider Turnstile by Cloudflare, masked secret populated. Secret not read or recorded. Owner completed the local CAPTCHA and email send flow.
- Site URL is https://infirals.in. Exact /auth/callback redirects saved for localhost:3001, infirals.in, and www.infirals.in after approval.
- Signup, email OTP, and recovery templates saved with token codes. OTP expiry 600 seconds, code length 8, minimum password length 12, secure password change enabled.
- Local lint, typecheck, production build, and four HTTP integration checks passed. Authenticated session, password/recovery, and social OAuth verification remain pending. See IMPLEMENTATION.md for scope and launch gates.

## Next steps

1. Complete owner OTP entry, then verify the authenticated account and sign-out flow.
2. Verify password signup/login, recovery, Google, and Discord end to end.
3. Review launch gates and configure production public environment values before deployment.
4. Inventory V3 MongoDB/Clerk records and available Google tokens, make a recovery backup, then review exact deletion/revocation targets. No old users or grants have been deleted.

Browser tabs are being retained where owner action is needed. This document contains no secret values.
