<p align="center">
  <a href="https://infirals.in">
    <img src="public/brand/infirals-mark.svg" alt="INFIRALS" width="88" />
  </a>
</p>

<h1 align="center">INFIRALS</h1>

<p align="center"><strong>A home for gaming, creators and community.</strong></p>
<p align="center">The official INFIRALS website and member platform, built with expressive design, connected profiles and a shared love of games.</p>

<p align="center">
  <a href="https://infirals.in"><strong>Explore the website â†—</strong></a>
  &nbsp; Â· &nbsp;
  <a href="#getting-started">Get started</a>
  &nbsp; Â· &nbsp;
  <a href="docs/README.md">Documentation</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-111111?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Supabase-1C4935?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
</p>

---

## Built around the community

INFIRALS V5 brings the brand's public website and member experience into one application. Visitors can explore creators, esports and the history of Realms. Members can build a public identity around their games, interests and connected accounts.

The experience combines editorial layouts, interactive artwork and considered motion with responsive interfaces and reduced-motion support.

| Explore | Make it yours | Stay connected |
| --- | --- | --- |
| Brand stories, creators and esports | Customizable member profiles | Supported social and gaming accounts |
| The historical Realms archive | Game libraries, favorites and category charts | Provider-based ownership verification |
| News and ecosystem updates | Character artwork, profile images and music | Community tools and account notifications |

> **Product scope:** Store, xStudios and xSkills introduce planned offerings. Checkout, course delivery and separate applications are not provided by those marketing pages. Historical Minecraft servers are identified as closed or archived. Features marked â€œComing soonâ€ remain unavailable.

## The member experience

**A profile from the start.** Required signup and onboarding create the member profile automatically. The owner workspace and public visitor page serve different purposes, with private account information kept outside the public view.

**Games with context.** Members can organize a library, choose favorites and record supported ranks, playtime and completion. Steam import is available where configured. Category charts account for games that belong to multiple categories.

**Connections with clear meaning.** Provider-authorized accounts, unverified links and manually entered statistics are represented distinctly. Availability depends on provider configuration, approval, account eligibility and privacy settings.

**Control over the account.** Session controls, blocking, notifications and verified deletion workflows support account management. Confirmed deletion requests deactivate the profile and become eligible for permanent deletion after 24 hours. Members can cancel before the deadline or complete the verified immediate-deletion action. Inactivity alone does not trigger deletion.

## Technology

| Layer | Tools |
| --- | --- |
| Application | Next.js App Router Â· React Â· TypeScript |
| Interface | Tailwind CSS Â· CSS Modules Â· Radix/shadcn primitives |
| Motion and graphics | GSAP Â· Motion Â· Three.js |
| Iconography | Phosphor interface icons Â· Font Awesome brand marks |
| Identity and persistence | Supabase Auth Â· PostgreSQL Â· private Storage |
| Hosting and operations | Vercel Â· Cloudflare Workers Â· transactional email services |

## Getting started

### 1. Install dependencies

Use **Node.js 24** and **npm**. The repository uses `package-lock.json`.

```sh
npm ci
```

### 2. Configure your environment

Copy [`.env.example`](.env.example) to `.env.local`, then configure the services needed for your work. The example documents variable names and feature gates without credentials.

Public pages can be developed with account features disabled. The complete member experience requires Auth, PostgreSQL, Storage and the relevant provider services. Start with the [profile setup guide](docs/accounts/PROFILE-SETUP.md) and [provider setup notes](docs/accounts/SETUP-STATUS.md).

### 3. Start the application

```sh
npm run dev
```

Open **[127.0.0.1:3001](http://127.0.0.1:3001)**.

For account and provider flows, use the hostname configured in `MEMBER_PROFILE_ORIGIN` consistently. `localhost` and `127.0.0.1` have different cookie scopes. Provider callbacks must match their registered URLs.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run the development server on port 3001 |
| `npm run lint` | Check source code with ESLint |
| `npm run typecheck` | Validate TypeScript without emitting files |
| `npm run test:unit` | Run Node tests with the required client/server conditions |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |

If the Windows mapped-drive environment prevents a Turbopack build, use:

```sh
npm run build -- --webpack
```

Some tests provision disposable PostgreSQL instances. Broader service harnesses require isolated Auth, REST and Storage services. Review their prerequisites before running them. Local test results, real provider authorization and production verification are separate forms of evidence.

## Inside the repository

```text
src/
â”œâ”€â”€ app/                 Routes, layouts and API handlers
â”œâ”€â”€ components/          Site sections, account screens and shared UI
â”œâ”€â”€ content/             Brand, legal and catalog content
â””â”€â”€ lib/                 Account, profile, provider and validation logic

public/                  Served brand assets and optimized media
assets/                  Source artwork and generation manifests
supabase/migrations/     Versioned database changes
workers/                 Email services and the account-deletion scheduler
scripts/                 Catalog preparation and operational tooling
tests/                   Unit, database and isolated service checks
docs/                    Architecture, setup, design and release guides
```

## Privacy and security

Public profiles use a saved, sanitized projection. Email addresses, dates of birth, private names, sessions and internal account records must remain outside visitor responses. Authorization belongs in the server and database boundaries.

- **Secrets stay server-side.** Privileged database credentials, provider secrets, moderation keys and email keys belong in private environment settings. Never place them in `NEXT_PUBLIC_*`, source files or logs.
- **Media stays controlled.** Profile uploads use private storage and application access checks.
- **Source stays clean.** Environment files, database exports, recovery keys, private captures and user records do not belong in Git.
- **Verification stays explicit.** A manual link or count is not proof of account ownership. Passing tests does not establish absolute security.

Read the published [Privacy Policy](https://infirals.in/privacy) and [Terms of Service](https://infirals.in/terms).

## Deployment and operations

The website is hosted on Oracle Cloud. Production requires the canonical origin, server environment settings, a trusted database CA and approved provider callback URLs. Keep local test overrides disabled on hosting.

Website releases, database migrations and Worker activation are separate operations. Check the intended target and current release record before making changes.

The dedicated [account-deletion Worker](workers/account-deletion/README.md) checks for due, confirmed requests once per minute. A development process timer is not a replacement for production scheduling. Its protected processing endpoint performs deletions and must never be used as a health probe. Profile-media maintenance has independent controls.

## Further reading

| Guide | What it covers |
| --- | --- |
| [Documentation index](docs/README.md) | Starting points across the project |
| [Account implementation](docs/accounts/IMPLEMENTATION.md) | Account behavior and implementation |
| [Profile setup](docs/accounts/PROFILE-SETUP.md) | Member-profile configuration |
| [Provider setup](docs/accounts/SETUP-STATUS.md) | Integration requirements and availability |
| [Architecture and data flow](docs/architecture/data-map.md) | Application boundaries and data movement |
| [Profile design baseline](docs/accounts/profile/CARD-DESIGN-DEFAULT.md) | Shared profile design conventions |
| [Account emails](docs/accounts/emails/README.md) | Approved templates and preview instructions |

---

<p align="center"><strong>INFIRALS</strong><br />Gaming, creators and community.</p>
<p align="center"><a href="https://infirals.in">Website</a> Â· <a href="https://infirals.in/privacy">Privacy</a> Â· <a href="https://infirals.in/terms">Terms</a></p>

<sub>INFIRALS branding and supplied third-party media retain their respective rights. This repository does not grant permission to reuse third-party assets or imply affiliation with their owners.</sub>

