# Repository Guidelines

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

Use `@phosphor-icons/react` for all UI icons. In Server Components, import from `@phosphor-icons/react/dist/ssr`; in Client Components, import from `@phosphor-icons/react`. Reuse `src/components/icon.tsx` for shared icons. Keep weights and sizes consistent. Mark decorative icons `aria-hidden="true"` and give icon-only controls accessible labels. Replace other icon libraries with Phosphor when editing their components.

## Testing Guidelines

No testing framework or coverage threshold is configured. Add meaningful tests for interactive behavior using `*.test.ts` or `*.test.tsx`; use `*.spec.ts` for browser tests. Before review, check navigation, mobile layouts, keyboard access, reduced-motion behavior, and production builds.

## Commit & Pull Request Guidelines

No historical commit convention exists. Adopt descriptive prefixes such as `feat:`, `fix:`, and `docs:`. Keep changes focused. PRs should explain the outcome, link relevant issues, record validation, and include screenshots for visual changes.

## Content & Motion Rules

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
