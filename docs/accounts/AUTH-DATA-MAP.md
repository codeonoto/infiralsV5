# INFIRALS auth, permissions and database map

Snapshot: 12 October 2026 (IST). Reviewed against current local source, SQL migration and setup records. This is a documentation audit, not a new live dashboard or database inspection. No credentials or member records were read. Local implementation, recorded service configuration and verified user journeys are different statuses.

## 1. System diagram

```mermaid
flowchart TB
  Member[Member / browser]
  Form[Auth form: username, email, password or code]
  Providers[Google / Discord consent]
  TS[Cloudflare Turnstile]
  EmailAPI[POST /auth/email]
  Auth[Supabase Auth: identity, password verification, sessions]
  Callback[GET /auth/callback: PKCE exchange]
  SMTP[Resend SMTP: auth codes / recovery]
  Inbox[Member inbox]
  Onboard[Choose INFIRALS username + required terms + optional news]
  ProfileAPI[POST /account/profile]
  RPC[complete_account_profile: owner from auth.uid]
  Profiles[(Supabase PostgreSQL: account_profiles)]
  Account[GET /account: own profile + Auth email / identities]
  Resolver[Server secret: username to UUID to Auth email]
  Notify[Separate Notify Me form]
  Worker[Next.js notification proxy to Cloudflare Worker]
  D1[(Cloudflare D1: launch subscribers)]
  MailAPI[Resend Emails HTTP API: confirmation]
  Future[Later: YouTube connections / games / coins / linking]
  Member --> Form
  Form -->|signup directly| Auth
  Form -->|login / recovery| EmailAPI
  TS -->|email request token validated by Auth| Auth
  EmailAPI --> Auth
  EmailAPI -->|username only| Resolver
  Resolver -->|profile lookup| Profiles
  Resolver -->|admin.getUserById| Auth
  Member --> Providers --> Auth
  Auth -->|OAuth code| Callback --> Account
  Auth --> SMTP --> Inbox
  Inbox -->|user enters signup code| Form
  Account -->|missing profile| Onboard --> ProfileAPI --> RPC --> Profiles
  Form -->|after verified signup| ProfileAPI
  Account -->|owner-only read| Profiles
  Member --> Notify --> Worker --> D1
  Worker -->|siteverify| TS
  Worker --> MailAPI --> Inbox
  Profiles -. preference only: no subscriber sync .-> D1
  Account -. not implemented .-> Future
```

The dotted profile-to-D1 line means there is **no implemented synchronization**. Account marketing consent is a stored preference; it does not create a Notify Me subscription.

## 2. Implementation status

| Part | Current evidence | Remaining uncertainty |
| --- | --- | --- |
| Email/password signup and login, email OTP, recovery, password update | Implemented in local source | Successful authenticated journeys remain pending in setup records |
| Google and Discord OAuth | Local buttons and PKCE callback; providers enabled in 11 October setup record | Actual consent scopes and returned identity fields need a successful user flow |
| Account session, protected account page, local sign-out | Implemented in source; auth/account proxy refreshes session | Real session persistence and sign-out need member verification |
| INFIRALS username and onboarding | Source implemented; required username and policy acceptance | Successful profile submission, duplicate username and two-member isolation tests pending |
| account_profiles table, RPC, RLS and grants | PROFILE-SETUP records migration applied and permissions verified on 12 October | Not re-inspected live during this audit |
| Username login secret | Resolver implemented | Setup record says SUPABASE_SECRET_KEY still needs configuration; no secret file inspected |
| Resend SMTP and accounts Turnstile | Dashboard configuration recorded; one signup verification email reported Delivered | Inbox placement and successful code verification pending |
| Notify Me Worker and D1 | Existing source and deployment configuration; separate service | Current live resource/row state not audited here |
| Public auth launch | Feature flag exists and defaults off without complete public configuration | Website/Worker deployment remains on hold per owner instructions |
| YouTube, games, coins, profile edit, manual link/unlink, deletion UI | Future phase | No corresponding implementation or app tables found in current auth source |
| V3 Clerk / MongoDB cleanup | Legacy systems noted in WORKFLOW | Inventory, backup, deletion/revocation not completed in records |

The original setup section predates the profile migration. The newer PROFILE-SETUP.md and implementation addendum are the current migration-status records. Superseded backend diagram exports were removed during the 12 October cleanup; current diagrams are indexed in figma-uml/README.md.

## 3. Kisse kya data milta hai

| Source | Data received / handled | Where it goes | What is actually used |
| --- | --- | --- | --- |
| Member email signup | Chosen username, email, password, marketing boolean, terms acceptance | Email/password to Supabase Auth; chosen fields also supplied as Auth user metadata; final profile stored after authentication | Username and email on account screen; marketing preference; terms record |
| Member login/recovery | Username or email, password or entered OTP, CAPTCHA token | Transient browser form and Next.js /auth/email, then Supabase Auth | Authentication only; not profile columns |
| Google | Stable provider identity, email and basic profile fields as returned by provider, typically name/avatar | Managed Auth user/identity metadata | Account displays email and provider name; no custom Google profile table |
| Discord | Stable provider identity, email and provider metadata, including handle/avatar when returned | Managed Auth identities; RPC copies a handle into account_profiles.discord_username if present | Account displays provider name; separate Discord handle is not the INFIRALS username |
| Turnstile | Browser challenge signals and short-lived result token | Cloudflare; token passed to Auth for account email operations, or Worker siteverify for Notify Me | Anti-bot decision; no custom CAPTCHA-history table |
| Supabase Auth | Member UUID, email/verification state, password hash for password users, identity metadata and managed session state | Supabase-managed Auth storage; session cookies in browser | Server getUser validation, login, recovery, profile ownership |
| Auth email delivery | Recipient email, selectable code and branded email content | Supabase sends through Resend SMTP to inbox | Verification/recovery delivery; no Gmail inbox API integration |
| Notify Me | Email, explicit launch-update consent, optional remembered browser session | Cloudflare D1; Resend HTTP API receives confirmation mail | Confirmation, status lookup, unsubscribe and send limits |

Provider field availability is conditional on consent and provider response. No actual member payload was inspected. OAuth passwords never reach INFIRALS. Email passwords do pass through the chosen signup/login clients to Auth; only Auth owns the stored password hash. Codes are transient authentication inputs, not account_profiles data. Provider access tokens may exist in the managed OAuth session; there is no application-owned token vault or external API consumer in the reviewed auth code.

## 4. Permissions: approved app configuration versus each member's consent

| Service | Relevant permission | Current implementation / limit |
| --- | --- | --- |
| Google login | Standard identity access: openid, email, profile (expected managed login scopes) | signInWithOAuth uses provider=google and sets no extra scopes. Exact effective consent needs live user-flow verification. Basic profile is not Gmail/Drive access |
| Discord login | identify permits basic user identity; email adds email access | Source sets no extra scopes. Expected managed login permissions are identify/email; exact effective grant not audited. No guilds, guilds.join, messages or bot features implemented |
| YouTube | Existing Google app's youtube.readonly configuration is recorded as verified | API enabled/configuration does not grant access to every user's channel. Each member must consent; current V5 login requests no added YouTube scope and has no connection/API code |
| YouTube future phase | Owner confirmed channel verification and channel stats | Planned channels.list with mine=true; channel ID/name/avatar, subscribers, views, video count. No upload/delete, private Analytics/revenue implementation |
| Account policies | Required terms checkbox; version/time saved by RPC | UI also references Privacy Policy. Database has one terms_version/terms_accepted_at record, not separate privacy acceptance columns |
| Account news | Optional marketing_opt_in, defaults false | Preference saved once at onboarding; no settings edit or campaign sync exposed |
| Notify Me news | Explicit launch consent + confirmation | Separate subscription workflow; confirmation and unsubscribe tokens |

OAuth app verification, configured scopes, member consent, available API endpoint and persisted application data are separate things. None alone proves the others.

References: [Supabase Google](https://supabase.com/docs/guides/auth/social-login/auth-google), [Supabase Discord](https://supabase.com/docs/guides/auth/social-login/auth-discord), [Discord OAuth scopes](https://discord.com/developers/docs/topics/oauth2), [Google API scopes](https://developers.google.com/identity/protocols/oauth2/scopes#youtube), [Supabase provider tokens](https://supabase.com/docs/guides/auth/social-login).

## 5. Database relationships

```mermaid
erDiagram
  AUTH_USERS ||--o{ AUTH_IDENTITIES : has
  AUTH_USERS ||--o| ACCOUNT_PROFILES : owns
  AUTH_USERS ||--o{ AUTH_SESSIONS : managed_by_supabase
  SUBSCRIBERS ||--o{ BROWSER_SESSIONS : remembers
  SUBSCRIBERS ||--o{ UNSUBSCRIBE_TOKENS : owns
  AUTH_USERS {
    uuid id PK
    string email
    string encrypted_password
    json user_metadata
  }
  AUTH_IDENTITIES {
    uuid user_id FK
    string provider
    json identity_data
  }
  AUTH_SESSIONS {
    uuid user_id FK
  }
  ACCOUNT_PROFILES {
    uuid user_id PK,FK
    text username UK
    boolean marketing_opt_in
    timestamptz marketing_preference_at
    text terms_version
    timestamptz terms_accepted_at
    text discord_username
    timestamptz created_at
  }
  SUBSCRIBERS {
    text id PK
    text email UK
    text status
    integer consent_at
    text consent_version
    text confirm_hash
    integer confirm_expires
    text unsubscribe_hash
    integer last_send
    integer attempt_window
    integer attempts
  }
  BROWSER_SESSIONS {
    text hash PK
    text subscriber_id FK
    integer verified
    integer expires
  }
  UNSUBSCRIBE_TOKENS {
    text hash PK
    text subscriber_id FK
  }
  SEND_BUDGET {
    text day PK
    integer count
  }
```

AUTH_USERS, AUTH_IDENTITIES and AUTH_SESSIONS are selected conceptual views of managed Auth tables, not their complete schema or new tables from our migration. account_profiles is the exact application migration. D1 tables are the notification schema; send_budget has no subscriber relationship. There is no foreign key between Supabase accounts and D1 subscribers, even when email addresses match.

Profile user_id references auth.users(id) ON DELETE CASCADE. Username is unique, normalized lowercase, 3–24 letters/numbers/underscores and starts with a letter/number. Missing profile is valid before onboarding. discord_username is nullable. Marketing defaults false; timestamps default now(); RPC records terms version 2026-10-11. Existing profiles cause the RPC to return without editing consent or username. D1 browser_sessions declares subscriber cascade; unsubscribe_tokens declares a foreign key without cascade. Runtime FK enforcement was not inspected.

## 6. Kis user/service ko database access hai

| Caller | Allowed by reviewed source/migration | Not allowed / boundary |
| --- | --- | --- |
| Anonymous browser | Public auth operations with publishable key, subject to Auth controls | account_profiles SELECT or creation RPC denied |
| Authenticated member | SELECT own profile through RLS; execute complete_account_profile | Direct INSERT/UPDATE/DELETE grants removed; another member's profile denied |
| Profile creation RPC | SECURITY DEFINER validates session, username, required terms; derives UUID from auth.uid() | No caller-supplied user ID; cannot act as another member; does not edit existing row |
| Next.js username resolver | Server secret gives elevated profile UUID lookup + Auth admin user lookup | Secret is server-only and broader than member RLS. Route never returns resolved email; key configuration pending in record |
| Next.js account routes | Validate member with getUser; same-origin POSTs and input limits | Auth metadata is not an authorization role. No admin/wallet routes |
| Notification Worker | D1 DB binding; confirmation/unsubscribe token validation; mail provider secret | Browser has no D1 database credential; masked subscription status |
| Browser session | Supabase SSR cookies; SameSite=Lax, Secure over HTTPS; proxy refresh | Auth cookies are browser-accessible for Supabase client; notification cookie is separate HttpOnly session |

No custom application role/permission, admin-role table or coins ledger exists in the reviewed auth migration. Browser publishable key is not a privileged database credential. Owner policy acceptance is still required for actual onboarding.

## 7. API and service inventory

| API / method | Who calls it | Purpose |
| --- | --- | --- |
| Supabase auth.signUp | Signup browser form | Email/password signup, CAPTCHA token and provisional metadata |
| Supabase auth.signInWithOAuth | Browser Google/Discord button | Start provider consent via managed Auth |
| Supabase /auth/v1/callback | Google/Discord redirects | Provider callback, separate from the website callback |
| GET /auth/callback → exchangeCodeForSession | Browser redirected by Supabase | PKCE session exchange; fixed destination /account |
| POST /auth/email | Browser form | password/send/verify/recovery actions; origin, payload and CAPTCHA checks |
| signInWithPassword / signInWithOtp / verifyOtp / resetPasswordForEmail | /auth/email server | Login, code and recovery. Sign-in OTP uses shouldCreateUser=false |
| verifyOtp(type=signup) / updateUser(password) | Browser Auth client | Signup confirmation / verified recovery password update |
| account_profiles SELECT + admin.getUserById | Server-only username resolver | Translate username to Auth email internally |
| POST /account/profile → complete_account_profile | Signup/onboarding form | Validate session and save first profile through authenticated RPC |
| GET /account, GET /account/onboarding | Next.js server | Protected own-account view and missing-profile onboarding |
| getClaims in proxy; getUser in private routes | Next.js | Session refresh and server validation on auth/account routes |
| signOut(scope=local) | Account browser button | Sign out current local session, not all devices |
| smtp.resend.com:465 | Supabase SMTP | Authentication messages from auth@infirals.in |
| /api/notifications/{config,status,subscribe,confirm,unsubscribe,session} | Website notification UI → Next.js proxy → Worker | Separate launch-update subscription operations; session DELETE forgets browser |
| challenges.cloudflare.com/turnstile/v0/siteverify | Notification Worker; accounts verification managed by Supabase | Validate anti-bot challenge |
| POST api.resend.com/emails | Notification Worker | Launch confirmation from updates@infirals.in; no campaign triggered by this audit |
| Cloudflare D1 prepared SQL | Notification Worker | Subscribers, hashed tokens/browser sessions and daily send budget |
| YouTube Data API v3 | No V5 auth caller found | Existing API configuration; channel connection remains future |

Google/Discord client secrets, SMTP and accounts CAPTCHA server secret live in Supabase according to setup records. Worker secrets are separate. Required public environment names: NEXT_PUBLIC_ACCOUNTS_ENABLED, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_TURNSTILE_SITE_KEY. Server-only username key: SUPABASE_SECRET_KEY. Notification proxy accepts NOTIFICATIONS_API_URL. No values are included here.

## 8. What needs verification next

1. Configure/check the server-only username key without exposing it.
2. Owner completes email/password/OTP/recovery and Google/Discord flows; record actual OAuth consent and returned identity field names without credentials.
3. Verify profile creation, duplicate usernames, owner-only reads, forged-session rejection and two-member isolation.
4. Verify session persistence, local sign-out, mobile/keyboard and CAPTCHA expiry.
5. Review privacy, deletion/retention and optional marketing management before public launch.
6. Build YouTube/linking/games/coins only in their authorized phase; separately review legacy cleanup targets and backups.

Evidence: src/components/accounts/auth-form.tsx; src/components/accounts/profile-form.tsx; src/app/auth/email/route.ts; src/app/auth/callback/route.ts; src/app/account/profile/route.ts; src/app/account/page.tsx; src/lib/accounts/resolve-identifier.ts; src/lib/supabase/server.ts; src/proxy.ts; supabase/migrations/202610110001_account_profiles.sql; workers/notifications/schema.sql; workers/notifications/worker.mjs; docs/accounts/PROFILE-SETUP.md; docs/accounts/SETUP-STATUS.md; docs/accounts/IMPLEMENTATION.md; docs/accounts/WORKFLOW.md. This audit did not rerun application login/build tests or change the application.
