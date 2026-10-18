# INFIRALS: data sources, timing and storage

Code audit: 12 October 2026. This maps the current working tree, including the locally implemented accounts system. It does not imply that every local change is deployed. No credentials, real member records or subscription addresses are included.

Eraser: https://app.eraser.io/workspace/Qv1oUDSfP3ndN7MJaHkg

## Read the diagrams

1. **Whole website**: project content, browser interactions, accounts, creator stats, launch updates and metrics.
2. **Accounts**: email signup, password/code/recovery, Google/Discord, mandatory username/consent, session refresh and profile storage.
3. **Launch updates**: subscriptions, confirmation emails, unsubscribe, optional remembered browser and D1 tables.

Cream denotes browser interactions, yellow project/server flows, green persistent account/database storage, purple external data/email services and blue session/metrics flows. Solid arrows show data/action flow; dotted relationships describe boundaries. The arrows describe implementation, not a live health check of each service.

## Which data comes from where, and when?

| Data / feature | Source | When read or fetched | Where stored / returned |
| --- | --- | --- | --- |
| Brand, navigation, ecosystem copy | `src/content/site.ts` plus page/component copy | Public page render; static content is compiled with the site | HTML/RSC and client bundles; no CMS request |
| About/team/founders | `team.ts`, `founder-biographies.ts`, local blog content | About page render | Local content files and supplied assets |
| Creators roster | `creators.ts`, `creators-page.ts` | Page render | Local data and artwork |
| Initial creator numbers | `creator-channel-snapshots.json`, `creator-api-snapshots.json` | Immediately, before a live request finishes | Committed JSON; retained on unavailable API/failure |
| Live creator subscribers/uploads/views/top upload | YouTube Data API through `/api/creators/[id]/stats` | Card visible AND document active; refresh at most once per hour | API response; per-process 1-hour cache, pending-request deduplication and fetch revalidation |
| Realms history, scores, builds, credits | `realms.ts`, `spirals-archive.ts`, `realms-videos.ts`, cached player-head JSON | Page render and section interaction | Local authored archive; no live Minecraft server query |
| Realms poll | Seed counts plus user's browser vote | Load local record; write when voting | `localStorage`: `infirals-next-realm-poll-v1`; browser-local counts/choice/lock, not global votes |
| Blog list/article/search filters | `src/content/blog.ts` and browser UI state | Render; update visible list on user input | Local published content; filter state in memory |
| Careers list/details | `src/content/careers.ts` | Page render | Local content; applications use an external mailto action |
| Terms and Privacy | `src/content/legal.ts` | Legal page render or auth policy dialog opened | Local document content; opening the dialog does not record acceptance |
| Images/logos/fonts/video/artwork | `public/` and `public/assets/` | Page asset load; lazy/interaction loading where implemented | Static assets; generated originals/manifests under `assets/` |
| Embedded Realms video | `youtube-nocookie.com` using local video/playlist IDs | Player iframe mounts after Play | YouTube serves the player; this is separate from the creator statistics API |
| Email signup credentials | User input -> Supabase browser SDK | Signup submission with Turnstile token | Supabase managed Auth; app profile table never stores plaintext passwords |
| Signup provisional username/choices | User input -> Auth user metadata | Signup submission | Metadata used to prefill/finish profile; verified app profile is authoritative |
| Password / code sign-in / recovery | User input -> POST `/auth/email` -> Supabase Auth | Password submit, Send code, Verify code or recovery submit | Managed Auth result and session cookies; input remains transient UI state |
| Username identifier resolution | Server `account_profiles` lookup -> Auth admin user lookup | Only if the identifier is a username | Resolved email stays server-side; requires `SUPABASE_SECRET_KEY` |
| Google/Discord identity | OAuth provider -> Supabase Auth | Provider click and return callback | Managed `auth.users` / `auth.identities`; callback exchanges code for session |
| INFIRALS account profile | Session-verified POST `/account/profile` -> creation RPC | Finish setup; email signup completion also attempts profile creation | Supabase `public.account_profiles` |
| Account profile display | Server `auth.getUser()` + owner SELECT | `/account` or `/account/onboarding` request | Missing profile redirects to onboarding; existing profile to account |
| Session refresh | Next proxy + Supabase SSR cookies | Matching `/auth` and `/account` requests | Updated cookies; private/no-store account responses |
| Notify form availability/site key | GET `/api/notifications/config` -> Worker | Notify form mounts | Public config response; no secret exposed |
| Launch subscription | Notify form -> Next proxy -> Cloudflare Worker | Explicit subscribe submission with consent + Turnstile | D1 subscribers, token hashes, resend counters and daily budget |
| Confirmation email | Worker -> Resend API | Accepted subscription or permitted resend | User inbox; confirmation and opt-out links |
| Subscription confirmation | Email link -> action page -> POST confirm | User clicks Confirm launch updates | D1 status becomes confirmed; confirmation hash cleared; token removed from address bar after success |
| Unsubscribe | Email link -> POST unsubscribe; Worker also supports one-click email flow | Explicit opt-out action | D1 status unsubscribed; remembered sessions removed |
| Remembered notification status | Preferences -> GET status with opaque cookie | Functional memory enabled: initial load and window focus | Browser receives masked email and status only |
| Cookie preference | User's Cookie Preferences choice | Read on load; write when preferences saved | `infirals_preferences`, JS-readable choice cookie, 180 days |
| Optional notification memory | Worker-generated opaque browser token | Subscribe/confirm with remember enabled | `infirals_notify`, HttpOnly/Secure/SameSite Lax, 90 days; D1 stores token hash |
| Refresh transition geometry | Client layout snapshot | Before reload/navigation and qualifying reload | `sessionStorage`: `infirals-refresh-layout`; geometry, not identity data |
| Toasts / field warnings / auth animation | Component state and validation results | User actions and API results | Transient browser memory; no database writes |
| Page and performance metrics | Vercel Analytics + Speed Insights | Production runtime only | Query/hash stripped; notification token routes excluded; not enabled on localhost |

## Accounts: storage and ownership

`auth.users` and `auth.identities` belong to Supabase's managed Auth service. Providers verify identity; the INFIRALS profile attaches to the verified Auth UUID.

`account_profiles` fields: `user_id` UUID primary key and foreign key to Auth user (delete cascades), unique lowercase `username`, `marketing_opt_in`, `marketing_preference_at`, `terms_version`, `terms_accepted_at`, optional `discord_username`, and `created_at`.

The creation RPC obtains the UUID from `auth.uid()` rather than a caller-supplied user ID, rejects missing consent, validates username format and does not overwrite an existing profile. Authenticated members have owner-only SELECT through RLS and RPC execution; they do not have direct INSERT/UPDATE/DELETE grants. Anonymous callers cannot read profiles or invoke the RPC.

Email signup requires Terms + Privacy before submission. Google/Discord may begin without that checkbox; required consent happens at username onboarding. Opening a policy menu never accepts it. Marketing is optional and independently stored.

Password/code/recovery checks use Supabase. Password changes require a verified recovery session. Auth email delivery uses Supabase's configured delivery path; the current audit does not independently verify dashboard SMTP/provider configuration.

## Launch updates: D1 relationships and lifecycle

| Table | Stored data | Relationship / purpose |
| --- | --- | --- |
| `subscribers` | Unique email, UUID, status, consent time/version, confirmation/opt-out hashes, confirmation expiry, resend counters | One subscription per email; pending -> confirmed -> unsubscribed |
| `browser_sessions` | SHA-256 token hash, subscriber UUID, verified flag, expiry | Many optional browser sessions per subscriber; FK deletes cascade |
| `unsubscribe_tokens` | Token hash, subscriber UUID | Previously issued opt-out links remain resolvable; FK deletes cascade |
| `send_budget` | Day and send count | Daily global email cap; no member-profile relationship |

Confirmation expiry is 24 hours. Remembered-browser expiry is 90 days. Resends wait 60 seconds and are limited to three attempts per hour. The global confirmation send budget is 80/day. Worker housekeeping removes expired browser sessions and old pending subscriptions according to the source rules. Raw email-link tokens are sent to the inbox; D1 stores hashes. Turning functional memory off removes the browser session and cookie, without unsubscribing the address.

## Current status and boundaries

- The profile migration was applied and its RLS/table/RPC permissions verified live on 12 October 2026. A real signed-in member finishing setup was left for the owner to verify.
- Local `NEXT_PUBLIC_ACCOUNTS_ENABLED` is configured. Local YouTube API key presence is verified, without exposing its value; this does not certify upstream quota or production configuration.
- Local `SUPABASE_SECRET_KEY` is absent. Username-based credential lookup is unavailable until configured; direct email sign-in avoids that lookup.
- Account `marketing_opt_in` and the D1 launch-updates list have no implemented synchronization or foreign key. Do not treat the account checkbox as automatic launch subscription.
- Store is a coming-soon/launch-updates experience, with no checkout or orders database. xStudios and xSkills are marketing for future applications.
- Realms poll is browser-local. The Realms archive is authored historical content, not a live server/player feed.
- No current site/Worker deployment was performed as part of this mapping. Worker bindings, delivery health and production environment values were not re-verified live.

## Source evidence

- Routes/layout: `src/app/layout.tsx`, `src/app/**/page.tsx`, `src/proxy.ts`.
- Accounts: `src/components/accounts/auth-form.tsx`, `profile-form.tsx`, `src/app/auth/email/route.ts`, `auth/callback/route.ts`, `account/profile/route.ts`, `src/lib/accounts/resolve-identifier.ts`, `src/lib/supabase/`, `supabase/migrations/202610110001_account_profiles.sql`.
- Creator timing/cache: `src/components/ui/stats-bento.tsx`, `src/app/api/creators/[id]/stats/route.ts`, `src/lib/youtube-public.ts`.
- Notifications: `src/components/notifications/notify-form.tsx`, `notification-action.tsx`, `src/app/api/notifications/[action]/route.ts`, `workers/notifications/worker.mjs`, `schema.sql`.
- Browser/privacy/metrics: `src/components/privacy/browser-preferences.tsx`, `src/components/realms/realms-poll.tsx`, `src/lib/refresh-layout.ts`, `src/lib/motion-preference.ts`, `src/components/site-insights.tsx`.

The `.eraser` files alongside this document are editable source backups for the diagrams.
