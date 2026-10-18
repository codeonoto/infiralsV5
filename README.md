<p align="center">
  <img src="public/brand/infirals-mark.svg" alt="INFIRALS" width="96" />
</p>

<h1 align="center">INFIRALS V5</h1>
<p align="center">The INFIRALS website and member experience for gaming, creators and community.</p>
<p align="center">
  <a href="https://infirals.in">Website</a> ·
  <a href="https://infirals.in/privacy">Privacy</a> ·
  <a href="https://infirals.in/terms">Terms</a>
</p>

## About the project

INFIRALS V5 brings the brand's public pages, creator and esports content, historical Realms archive and member profiles into one Next.js application. The visual experience combines editorial layouts, interactive artwork and motion with responsive layouts and reduced-motion support.

Store, xStudios and xSkills are presented as planned offerings. Their marketing pages do not provide checkout, course delivery or a separate application backend. Historical Minecraft servers are identified as closed or archived.

## What is included

- Public pages for Home, Realms, Creators, Esports, About, Blog, Careers and planned platforms.
- Account authentication, verified signup, username and private date-of-birth onboarding.
- Automatic member-profile creation after signup, with a separate owner workspace and sanitized public visitor view.
- Profile images, character artwork, bios, regional information and supported external links.
- Provider-based ownership verification where configured, with distinct unverified links and manually entered statistics.
- Game libraries, favourites, provider-supported Steam imports, ranks, playtime, completion and category charts.
- Supported music links and players, session controls, account notifications, blocking and account-deletion workflows.
- Optional launch announcements with email confirmation, unsubscribe controls and separate browser-memory preferences.

Provider configuration, approval, account eligibility and privacy settings determine which integrations are available. A listed integration is not a guarantee of universal provider access. Billing, coin and progression screens must not be interpreted as an active payment or rewards service where the interface marks them unavailable or coming soon.

## Technology

| Area | Implementation |
| --- | --- |
| Application | Next.js App Router, React, TypeScript |
| Interface | Tailwind CSS, CSS Modules, Radix/shadcn primitives |
| Motion | GSAP, Motion, Three.js and scoped browser effects |
| Icons | Phosphor for interface icons, Font Awesome for brand marks |
| Accounts and data | Supabase Auth, PostgreSQL and private Storage |
| Delivery | Vercel website hosting, Cloudflare Workers and transactional email services |
| Safety | Server-side validation, owner/session checks, database access policies and image screening |

## Local development

Use Node.js 24 and npm. Keep `package-lock.json` as the package-manager lockfile.

```sh
npm ci
```

Copy `.env.example` to `.env.local` and configure only the services you need. The example contains variable names and feature gates, without credentials. Public pages can be developed with account features disabled. Full profile functionality needs the configured Auth, database, Storage and relevant provider services.

```sh
npm run dev
```

The development server listens on port **3001**. For account flows, use the hostname configured in `MEMBER_PROFILE_ORIGIN` consistently. Switching between `localhost` and `127.0.0.1` can change the browser's cookie scope. Spotify's local loopback callback has a dedicated return handler.

## Checks and builds

```sh
npm run lint
npm run typecheck
npm run test:unit
npm run build
```

If the Windows mapped-drive environment prevents a Turbopack production build, the supported local fallback is:

```sh
npm run build -- --webpack
```

Focused tests use Node's test runner. Server-only modules require the React server condition:

```sh
node --conditions=react-server --test tests/profile-connections.test.mjs tests/profile-category-radar.test.mjs
node --test tests/account-onboarding-birthdate-db.test.mjs
```

The second command provisions a disposable local PostgreSQL instance. Broader service harnesses use isolated Auth, REST and Storage services; read their prerequisites before running them. A passing disposable test is separate from a live provider or production verification.

## Repository map

```text
src/app/             Pages, route handlers and shared application styles
src/components/      Site sections, account screens and reusable UI
src/content/         Brand, legal and catalog content
src/lib/             Account, profile, provider and validation boundaries
public/              Served brand and optimized media assets
assets/              Source artwork and generation manifests
supabase/migrations/ Versioned database changes
workers/             Notifications, account email templates and deletion scheduler
scripts/             Catalog preparation, diagnostics and operational tooling
tests/               Unit, database and isolated service checks
docs/                Design, setup, architecture and release documentation
```

## Data and security boundaries

The public profile is a saved, sanitized projection. Email, date of birth, private names, session information and internal account records do not belong in visitor responses. Keep authorization in the server/database boundary rather than relying on hidden interface controls.

Privileged database credentials, provider secrets, moderation keys and email keys stay in server-only environment settings. Never place them in `NEXT_PUBLIC_*`, committed files, examples or logs. Public/publishable client keys are distinct from privileged service keys. Uploaded profile media uses private storage and application access checks.

Environment files, build output, local verification captures and recovery material are excluded from normal source publication. Do not commit database exports, recovery keys, private screenshots or user records.

## Deployment

The website is linked to the existing Vercel project. Production needs its own canonical origin, environment variables, trusted database CA and approved provider callback URLs. Local test overrides must remain disabled on hosting.

Account deletion requires a reliable production scheduler. The dedicated Cloudflare Worker is documented in [workers/account-deletion](workers/account-deletion/README.md); an in-process development timer is not a production serverless scheduler. Never invoke the deletion worker as a health probe, because it processes due, confirmed deletion requests.

Website deployment, database migration and Worker activation are separate operations. Verify their exact target and current release status before changing them. Preserve account data and the independently controlled media-maintenance gates.

## Project guides

- [Documentation index](docs/README.md)
- [Account implementation](docs/accounts/IMPLEMENTATION.md)
- [Profile setup](docs/accounts/PROFILE-SETUP.md)
- [Provider setup](docs/accounts/SETUP-STATUS.md)
- [Architecture and data flow](docs/architecture/data-map.md)
- [Profile design baseline](docs/accounts/profile/CARD-DESIGN-DEFAULT.md)
- [Account email templates](docs/accounts/emails/README.md)

INFIRALS branding and supplied third-party media retain their respective rights. This repository does not grant permission to reuse third-party assets or imply an affiliation with their owners.
