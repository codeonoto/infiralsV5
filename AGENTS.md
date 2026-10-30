# Repository Guidelines

## Required animation, 3D and video skills (30 October 2026)

For all animation and transition work, read and apply the relevant globally installed `gsap-*` skills from https://github.com/greensock/gsap-skills, starting with `gsap-core` and `gsap-react` for React. For all 3D work, read and apply the relevant `threejs-*` skills from https://github.com/cloudai-x/threejs-skills, starting with `threejs-fundamentals`. Skills live under `C:/Users/onoto/.codex/skills/<skill-name>/SKILL.md`.

Use the installed `remotion-*` skills from https://github.com/remotion-dev/skills for website promotional videos, together with the GSAP and Three.js skills. Keep video animation and 3D state deterministic and driven by the Remotion frame for consistent seeking and rendering. These required defaults preserve existing design, accessibility, reduced-motion and performance requirements and do not authorize unrelated redesigns or video generation.

## Project Scope

INFIRALS is a public brand and community website. The application uses the Next.js App Router with static public pages. The attached `info.md` provides the project brief; newer explicit user instructions take precedence. The intended stack is Next.js, TypeScript, Tailwind CSS, shadcn/ui, GSAP, and Three.js.

Keep the main site focused on Home, Realms, Creators, Esports, xStudios, xSkills, and Store. xStudios and xSkills are marketing pages for future separate applications. Do not add authentication, commerce, or application backends until requirements are defined.

## Project Structure & Module Organization

Follow these directories:

- `src/app/`: App Router pages, layouts, and global styles.
- `src/components/ui/`: shadcn/ui primitives.
- `src/components/`: shared navigation, sections, and motion components.
- `src/lib/`: utilities and shared configuration.
- `src/content/`: structured brand, team, and ecosystem content.
- `public/`: supplied logos, optimized images, and other static assets.
- [`assets/landing/`](assets/landing/): generated illustration originals and their prompt/placement manifest.
- `public/assets/landing/`: optimized landing-page illustrations, served at `/assets/landing/...`.
- `tests/`: integration and browser tests when introduced.

## Build, Test, and Development Commands

Use npm and keep package-lock.json current:

- `npm run dev`: start local development.
- `npm run build`: create and validate the production build.
- `npm run start`: serve the production build.
- `npm run lint`: run ESLint.
- `npm run typecheck`: check TypeScript without emitting files.

Commit one package-manager lockfile. Document test commands when a test runner is installed.

## Coding Style & Naming Conventions

Use TypeScript, two-space indentation, PascalCase component names, camelCase functions, and lowercase route folders. Prefer Server Components; isolate browser-dependent GSAP and Three.js effects in Client Components. Centralize visual tokens and reuse UI primitives. Run ESLint before review.

## Icon Guidelines

Use `@phosphor-icons/react` for functional UI icons. Third-party brand logos must use `@fortawesome/free-brands-svg-icons` through `src/components/brand-icons.tsx`; never use Phosphor brand marks. This is the owner's project-wide default from 11 October 2026. In Server Components, import from `@phosphor-icons/react/dist/ssr`; in Client Components, import from `@phosphor-icons/react`. Reuse `src/components/icon.tsx` for shared icons. Keep weights and sizes consistent. Mark decorative icons `aria-hidden="true"` and give icon-only controls accessible labels. Replace other functional UI icon libraries with Phosphor when editing their components; keep third-party brand marks in the dedicated brand library.

## Testing Guidelines

No testing framework or coverage threshold is configured. Add meaningful tests for interactive behavior using `*.test.ts` or `*.test.tsx`; use `*.spec.ts` for browser tests. Before review, check navigation, mobile layouts, keyboard access, reduced-motion behavior, and production builds.

## Commit & Pull Request Guidelines

No historical commit convention exists. Adopt descriptive prefixes such as `feat:`, `fix:`, and `docs:`. Keep changes focused. PRs should explain the outcome, link relevant issues, record validation, and include screenshots for visual changes.

## Shared footer

Use the homepage `SiteFooter` as the default footer on every existing and new page. It is rendered by the root layout; do not add duplicate page footers or route-specific variants. `/auth` explicitly omits the footer at the owner's request (11 October 2026). `/account/profile/edit` also omits the footer at the owner's request (15 October 2026); its workspace fits the viewport without document scrolling. `/realms` alone uses its existing `RealmsFooter` within that page. Preserve the homepage footer design and the Realms footer design.

## Email design

Use the approved launch-updates email theme for all existing and new emails: cream content, yellow INFIRALS branding, the shared header and dark footer. Reuse `workers/email/brand-email.mjs` for account email chrome, with `workers/notifications/confirmation-email.mjs` as the approved source. Keep email HTML table-based with inline styles and selectable OTP text. Never add a nonfunctional clipboard button or put an OTP into a URL. Account templates and preview instructions are in `docs/accounts/emails/README.md`. Website and Worker deployments remain on hold until the user explicitly requests deployment.
## Default page design (2026-10-11)

The user selected the existing About Us page (`/about`) as the default for all future pages and requested redesigns, including account screens. Read [docs/design-defaults.md](docs/design-defaults.md) and `src/components/company/company.module.css` before designing. Reuse `src/components/ui/page-design.module.css` for the baseline typography, theme, spacing, cards and links. Body copy and controls use About Us's Arial/Helvetica; headings use the existing display/editorial fonts with the About Us weights and line heights. Do not fall back to unrelated fonts, themes or generic spacing. This default takes precedence over generic skill presets and the original DESIGN.md's substitute-font recommendations. Explicit user/page-specific instructions take precedence. Preserve approved homepage/navbar and Realms treatments unless their redesign is requested.

## Profile card default (2026-10-13)

For all existing and future profile cards, reuse Overview's Game Activities font, theme, colors and content insets. Read `docs/accounts/profile/CARD-DESIGN-DEFAULT.md` and use `ProfileGlassCard` with its default `standard` variant. Overview's Hello hero and Spotify card are the only current custom exceptions. Profile tooltips and controls must follow the same light/dark theme.

## Content & Motion Rules

### Website writing skills (owner instruction, 19 October 2026)

Always apply [Humanizer](C:/Users/onoto/.codex/skills/humanizer/SKILL.md) when writing, rewriting or reviewing website-facing copy, including Guides/News, headings, controls, forms, messages and emails. Read the skill and use its mark, rewrite and claim-check process; publish only the final prose. Keep English website copy and Hinglish planning/handoffs. Preserve facts, source/link targets, proper names, code, development/planned status and necessary disclosures. Never invent evidence, dates, authors, results or first-hand experience to make writing sound human. Explicit owner wording and required legal/safety text take precedence. This rule applies to future website copy; it does not authorize unrelated redesigns or a site-wide rewrite without scope.

[Research Paper Writing](C:/Users/onoto/.codex/skills/research-paper-writing/SKILL.md) is installed for later explicitly requested research-paper work. Do not apply it to the current content prototype or treat it as a factual research/source-verification tool.

Preserve supplied branding. Label planned products and historical servers accurately; never invent metrics, testimonials, or achievements. Mark unresolved requirements `TBD`. Respect reduced-motion preferences, clean up animation resources, and keep mobile experiences responsive and readable. Never commit secrets; document required environment variables without values.

For the homepage and shared navbar, use [DESIGN.md](DESIGN.md) as the active visual guide, copied exactly from the user-supplied Dayos reference document. The user approved the homepage section mapping: teddy video hero, Passion/Hustle/Empowered, vision, xStudio, xSkills with Learn/Apply/Earn, three service slides, eight creator slots, five SMP cards, Register Now/About Us, and a grouped footer. Use this mapping for the homepage redesign. Do not redesign other pages until the user explicitly requests them. This supersedes earlier mandates for six full-width ecosystem chapters and an expanded navigation menu. Preserve truthful INFIRALS content, supplied branding, Phosphor icons, and accessible reduced-motion behavior. Generate approved raster assets with the image model, store originals and prompt manifests in assets/landing/, and publish optimized exports in public/assets/landing/. Do not copy Dayos branding, business claims, or proprietary media.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->






## Realms page scope (2026-10-08)

The user explicitly authorized a separate redesign of `/realms`. Its visual guide is [docs/realms/DESIGN.md](docs/realms/DESIGN.md), an exact copy of `C:/Users/onoto/Downloads/realmsDESIGN.md`. Root `DESIGN.md` remains the homepage guide. Use `.agents/skills/design-taste-frontend/SKILL.md` for Realms only; the user's Miranda reference and explicit design requests take precedence over generic skill defaults. Do not use Sites skills or website-building plugins for this work.

Use `S:/CoreProjects/info.md` for current facts and `S:/CoreProjects/infiralsV3` only for historical content and supplied media, never its theme or implementation. Tell the story from present to past. Spirals MC operated July 2025 to May 2026 and is closed; its server IP is historical. Dates or claims found only in V3 require confirmation before publication.

Complete the reference breakdown, content plan, and image plan before implementation or image generation. The initial request is planning-first; do not generate images until the user agrees to the image plan. Keep homepage styles, copy, and teddy behavior intact. Scope Realms styles and fonts to its route; any Realms-specific header/footer treatment must not alter other pages. Store future generated originals and prompt manifests in `assets/realms/`, with optimized exports in `public/assets/realms/`.

## Homepage layout direction

The user has disabled the design-taste-frontend skill for the homepage work. For the homepage, follow explicit user requests and root DESIGN.md rather than that skill's constraints. Use fluid desktop content widths with responsive page gutters instead of fixed 1200–1296px caps. Preserve the current navbar and hero copy. The supplied Mainframe example governs teddy interaction: paused video, horizontal movement scrubs forward/reverse, no autoplay, with touch and keyboard support.

## Illustration skill default (20 October 2026)

For every illustration creation or editing request, read and use [ian-xiaohei-illustrations](C:/Users/onoto/.codex/skills/ian-xiaohei-illustrations/SKILL.md). Use its article-specific concept, Xiaohei character, hand-drawn composition and QA workflow with the built-in image_gen tool. Explicit owner instructions, existing page themes and English website copy take precedence over the skill defaults. Preserve existing cover photos unless their replacement is requested. Save generated PNG originals and prompts in assets/<article-slug>-illustrations/ and use optimized exports in the page. This rule applies to illustration work, not functional icons, brand logos or supplied photographs.

## Illustration cast order (20 October 2026)

Owner-approved recurring human cast replaces anonymous Xiaohei blobs in illustration requests. Use the first N people from this fixed order: 1. SBlock, 2. Aruhi, 3. BEASTwyy, 4. Rashmi, 5. Rupesh, 6. Darky. SBlock is the single-character lead; any two-character scene uses SBlock and Aruhi. Choose the character count needed by the concept, then follow this prefix order. Use the latest references and full prompts in assets/team-miniatures-illustrations/manifest.json. SBlock, Aruhi and Rashmi have no bags or bag straps. Aruhi wears a black crop top, black ankle-length plain wide-leg pants and shoulder-length layered waves with curtain bangs; Rashmi wears her modern western outfit. BEASTwyy has no forehead tika. Darky has a black top. Preserve identity cues and adapt poses to the scene. Keep existing cover photos unless explicitly asked to replace them.


## Article inline-code formatting (owner instruction, 20 October 2026)

Use Discord-style inline code for exact filesystem paths, filenames, commands, configuration keys/values, menu paths and setting controls, software versions, dates and times inside Blog/Guides/News paragraphs, lists and step instructions. Reuse src/components/content/article-text.tsx and src/lib/content/inline-code.mjs. For new content, wrap precise literals or setting labels in single backticks when automatic recognition is insufficient. Preserve wording, links, facts and dates; do not turn entire paragraphs, section headings, normal scores or source/citation labels into code. Keep multiline commands in the existing CodeBlock component. Inline code must inherit the article theme, remain selectable, and wrap on mobile. This rule applies to future articles.


## Focused UI workflow (owner instruction, 27 October 2026)

Default to a lightweight workflow for small UI changes: inspect only relevant files, use only applicable required skills, implement the requested scope, and run focused validation appropriate to the change. Do not repeat successful checks, builds, browser captures, or file/document reads unless a new edit, failure, or unresolved concern justifies it. Do not turn minor spacing, color, text, or component edits into a full redesign, broad audit, research task, or documentation project. Reuse approved components and design defaults. Use broader checks for new pages, substantial redesigns, shared behavior, or material risk. Do not spawn subagents unless the user or applicable instructions explicitly request them. Keep tool output and progress reports concise. This scope-specific workflow supersedes blanket full-build or whole-site verification expectations for minor UI-only edits; preserve mandatory relevant skills and meaningful correctness checks.

### Owner-approved page-work defaults (27 October 2026)

1. Small edit: relevant files, required skill, focused checks.
2. New page: reuse existing approved components and relevant design guidance.
3. Large redesign: planning and broader browser checks.
4. Reread the same files/docs or rerun passed checks only when a new reason justifies it.
5. Use subagents only when the user asks. This owner preference takes precedence over optional skill suggestions to delegate.
6. Do not add redesign, research, or documentation outside the requested scope.
