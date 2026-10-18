# Production connection and auth preparation

17 October 2026, Asia/Kolkata. The owner requested production redirect preparation before a subsequent deployment. No website deployment, Git commit/push, provider secret rotation, permission expansion or Meta app publication was performed in this preparation.

Canonical production origin: `https://infirals.in`. Local `.env.local` retains `http://localhost:3001`. The existing www-to-apex redirect remains relevant: a profile OAuth flow must begin and end on the canonical origin so browser-bound cookies survive.

## Saved external settings

| Service | Verified result |
| --- | --- |
| GitHub, Onoto | Existing client ID matched local configuration. Homepage changed to the production origin; added `/api/member-profile/connections/github/callback` on that origin. Local callback retained. GitHub confirmed the application update. |
| YouTube/Google, Onoto | Existing client ID matched local configuration. Added `/api/member-profile/connections/youtube/callback` for apex and www. Preserved the Supabase OAuth callback and local callback. Google confirmed the save. Audience is External/In production; branding and data access show verified. |
| Twitch, Onoto | Added `https://infirals.in/api/member-profile/connections/twitch/callback`; retained localhost. The console showed Success. |
| Kick, Onoto | Added `https://infirals.in/api/member-profile/connections/kick/callback`; retained localhost. Saved detail view showed both entries. |
| Instagram, SBlock | Instagram client ID matched local configuration. Saved apex and www `/api/member-profile/connections/instagram/callback` URLs. Removed the obsolete temporary trycloudflare relay. Reopened settings and confirmed persistence. App remains unpublished; Meta app review/public-user eligibility is a separate prerequisite. No messaging/publishing scope was added by this work. |
| Discord, SBlock | Application `1475461873725079654` matches the enabled Supabase provider. Its existing `https://uvyolagblkpfmagfxskg.supabase.co/auth/v1/callback` is correct and was preserved. The website uses Supabase for both sign-in and identity linking, rather than a standalone Discord profile OAuth client. |
| Supabase | Site URL already `https://infirals.in`. Added apex and www `/auth/link/discord/callback` to the existing allowed return URLs. Existing production `/auth/callback` and first/change-password destinations were already present. Total allowed URLs is now 12. This shared link callback also handles Google identity linking. |
| Steam | OpenID callback and realm derive from the configured production origin; no developer callback registration is needed by the current implementation. |
| Spotify | Owner confirmed callback registration completed. Required callback: `https://infirals.in/api/member-profile/connections/spotify/callback`. Existing application credentials were included in hosting configuration. Hosted OAuth round trip still needs verification after deployment. |

## Hosting and certificate fix

The existing Vercel project `infirals-v5` initially had no production environment variables. Added and subsequently listed 35 production-only settings. Private API keys, provider secrets, database credentials and service keys use Secret storage. Public browser settings, provider client IDs, flags, the public CA certificate and canonical origin use Config storage. Preview/development scopes were not given production credentials.

`MEMBER_PROFILE_ORIGIN=https://infirals.in`. Design preview is false; isolated-test mode is no. Local-test overrides, the operations/admin database URL, the temporary client, local CA file path and Vercel OIDC token were not copied to hosting. Real profile/media settings preserve the previously authorized backend/media configuration.

The profile database previously required a Windows CA file path. `database-tls.mjs` now supports `MEMBER_PROFILE_DATABASE_CA_PEM` for hosting, with the local file fallback retained. Certificate verification remains mandatory. A real read-only `SELECT 1` connection using the PEM setting succeeded and reported an authorized TLS certificate.

## Validation and remaining launch work

- 25 focused production configuration, connection, Instagram, Spotify, Discord-state and account-password tests passed. Restricted loopback execution was rerun successfully with authorized access.
- TypeScript passed. ESLint passed with one existing unused-variable warning in `scripts/import-profile-game-catalog.mjs`.
- `next build --webpack` passed, including all 41 generated pages. Default `npm run build` failed in the Windows Turbopack CSS child process. No package/build default was changed; a successful Linux/Vercel build is still required.
- Hosted end-to-end sign-in/linking is unverified because this candidate has not been deployed.
- Cloudflare CAPTCHA hostname verification passed in the owner's SBlock browser profile. The existing `INFIRALS accounts` widget site key matches `NEXT_PUBLIC_TURNSTILE_SITE_KEY`; its saved hostnames are `infirals.in` and `localhost`, with Managed mode and pre-clearance OFF. No settings change or secret rotation was needed. This verifies configuration, not a successful post-deployment CAPTCHA/login flow. Proof: `output/qa/production-redirects-20261017/cloudflare-account-hostnames.png`.
- Spotify callback registration is owner-confirmed complete. A fresh Meta Publish-page inspection still showed `Unpublished`, a disabled Publish button and a privacy-policy URL requirement. Instagram public-user support remains pending Meta publication/review requirements.
- Scheduled account deletion needs a reliable production scheduler before release. The existing persistent Node interval does not establish serverless scheduling. Production `ACCOUNT_DELETION_WORKER_ENABLED=false`; this does not schedule the existing protected worker endpoint. No new scheduler or deletion/cleanup operation was activated.
- Existing P7 prerequisites are not waived by redirect preparation. This document is not a blanket production-readiness sign-off.

## Conditional release check

The owner subsequently authorized deployment if the checks are clear. The linked project was freshly confirmed as `onotos-projects/infirals-v5` with the expected project ID and Node 24 runtime. The condition is not yet satisfied: the once-per-minute deletion scheduler is absent, and Instagram remains unpublished. No production deployment was started or promoted in this check.

The current Vercel Hobby plan only supports daily Cron schedules; adding a minute-based Vercel schedule would fail deployment. See https://vercel.com/docs/cron-jobs/usage-and-pricing. A proposed separate Cloudflare scheduled invocation of the existing protected deletion endpoint must be scoped and tested before activation; it must not activate the separately held physical-media maintenance executor or change retention policy. Activation would execute eligible permanently destructive account-deletion jobs. Alternatively, the deletion scheduling feature would need an explicit temporary unavailable state before a bounded launch. Instagram can similarly remain unavailable until provider requirements are complete; callback registration alone does not resolve it.

Private, ignored proof files are under `output/qa/production-redirects-20261017/`: hosting variable-name report and screenshots of the Supabase allowed callbacks, Discord callback and production origin. These contain no raw provider tokens or private secret values.
