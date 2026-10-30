# Handoff: INFIRALS V5 context for Cursor

## Session Metadata

- Created: 30 October 2026, 12:44 IST (Asia/Calcutta).
- Project: S:/CoreProjects/infiralsV5
- Branch: codex/studio-access-egress
- HEAD: 20da94a — feat: add scoped studio roles and reduce esports database egress.
- Purpose: Transfer project context to Cursor. This session installed session-handoff and prepared documentation; it did not implement or deploy application changes.
- Evidence: Current local source, package.json, git status, root and admin AGENTS.md, and the project documents listed below. Production was not contacted. Implementation presence does not prove production deployment or working behavior.

## Current State Summary

INFIRALS V5 is an existing Next.js public brand/community site with real account/profile features, editorial content, public esports and protected admin/Studio tools. The repository has a large pre-existing dirty working tree: 79 tracked files changed at inspection, plus many untracked directories and files. Recent work spans Article Room persistence/publishing, admin operations, esports standings/posters/nationalities and Oracle hosting/backup tools. Preserve these changes. Do not treat HEAD alone as the current project or reset files to make the tree clean. No new implementation task has been assigned in this handoff; load context and wait for the owner's next feature request.

## Important Context

- Read root AGENTS.md first, then any nested AGENTS.md for files being edited. The old static-only scope text is historical: current source already includes auth, profiles and backends. Do not remove those systems or add new product backends without requirements.
- Local Oracle mode shares real production database and Storage. Local Save, Delete, Publish, profile updates and role grants can affect real data. Read docs/articles/PERSISTENT-BACKEND.md before Article Room work. Use isolated storage/data for mutation tests.
- Deployment remains on hold until explicitly requested. No deploy, Worker publish, migration, DNS edit or remote write is authorized merely by receiving this handoff. Historical production branch is codex/oracle-production; verify the actual running release and branch before future release work.
- Keep secrets out of chat, documents, Git and screenshots. Use existing local configuration without printing values. Do not copy private environment files or SSH material into handoffs.
- Owner prefers focused work: inspect relevant files, apply required skills, reuse approved components, make scoped changes and run meaningful focused checks. Do not repeat passed checks without a new reason, broaden small edits into audits, or spawn agents unless asked.
- English website copy; Hinglish planning/handoffs is the owner's default. This transfer is written in English for portability. Preserve supplied copy, dates, sources, planned status and branding.
- xStudio and xSkill are separate applications; this repository's marketing pages are not their application backends. Shared identity does not imply shared product permissions or data. Wallet/Coins/social services must not be assumed complete.

## Architecture Overview

- Next.js App Router, TypeScript, React; Server Components by default, client boundaries for browser interactions. CSS Modules, Tailwind and shared Radix/shadcn primitives coexist.
- package.json currently declares Next 16.4.2, React 19.3.0, TypeScript ^6.0.3, GSAP ^3.15.0, Three ^0.186.1 and Supabase JS 2.117.3. Check package-lock.json for resolved versions.
- Public routes include Home, About, Realms, Creators, Esports, Blog, Guides, News, Store and ecosystem marketing routes. Member routes include auth, account and public profiles; admin includes Article Room and operations. Inspect src/app for exact route ownership.
- src/components holds feature UI; src/lib owns services/models/access/data logic; src/content includes structured and legacy editorial data. src/proxy.ts handles shared request behavior.
- Oracle self-hosted Supabase provides Auth, database and Storage. Server adapters and permission boundaries matter; do not expose server credentials to client components.
- Article Room: private article_room PostgreSQL schema through article-repository.mjs, selected when ARTICLE_DATABASE_URL is present. article-workspace.ts supports disk fallback in .local/article-room or an explicit isolated directory. Draft and published snapshots are separate; saving must not publish. Revision checks protect writes.
- Article media uses a private bucket and immutable hash-based names; public serving depends on published references. Draft-only assets require editor access. Public editorial routes use the published workspace and metadata helpers while legacy content participates in migration/projection.

## Critical Files

| File | Purpose |
| --- | --- |
| AGENTS.md | Owner requirements and workflow rules |
| README.md | Product overview and setup |
| docs/README.md | Documentation index |
| docs/design-defaults.md | About Us-based page defaults |
| DESIGN.md | Approved homepage/shared navbar visual guide |
| src/components/admin/AGENTS.md | Approved operations admin theme and primitives |
| src/components/admin/admin-ui.tsx | Shared admin components |
| src/components/admin/admin-tokens.ts | Admin visual tokens |
| src/components/admin/article-room.tsx | Article workspace UI |
| src/components/admin/use-article-workspace.ts | Client workspace behavior |
| src/lib/admin/article-editor-model.ts | Editor data model |
| src/lib/admin/article-workspace.ts | Validation, revisions and backend selection |
| src/lib/admin/article-repository.mjs | Database persistence |
| src/app/api/admin/articles/workspace/route.ts | Protected workspace endpoint |
| src/lib/content/published-workspace.ts | Published editorial data projection |
| docs/articles/PERSISTENT-BACKEND.md | Article persistence, migration and release checks |
| supabase/migrations/20261029160000_article_room.sql | Article schema migration |
| src/lib/esports/studio-repository.mjs | Studio database adapter |
| src/lib/esports/admin-page-access.ts | Studio/admin access boundary |
| src/lib/esports/standings-poster.ts | Standings poster model |
| docs/architecture/data-map.md | Whole-site data ownership map |
| docs/accounts/IMPLEMENTATION.md | Account implementation context |
| docs/accounts/profile/CODEX-HANDOFF.md | Earlier profile-specific handoff |
| docs/hosting/SUPABASE-ORACLE-20261027.md | Historical production migration and recovery record |
| docs/hosting/ADMIN-OBSERVATIONS.md | Operations observation documentation |
| scripts/dev.mjs | Local development entry point |
| scripts/dev-oracle.mjs | Oracle-connected local development |
| scripts/test-unit.mjs | Unit-test grouping and runtime conditions |
| next.config.ts | Standalone output, tracing, images and redirects |

## Key Patterns Discovered

- Functional UI icons: Phosphor; use SSR imports in Server Components. Brand marks: Font Awesome through brand-icons.tsx. Reuse shared icon.tsx.
- About Us is the default for new/redesigned pages; reuse page-design.module.css and read company.module.css. Homepage/navbar and Realms retain their explicit visual guides. Admin operations has its own approved theme; do not spread it into Article Room or Esport Studio.
- Footer is owned by root layout with explicit route exceptions in AGENTS.md. Do not duplicate page footers.
- Every animation task requires gsap-core and relevant GSAP skills, including gsap-react for React. Every 3D task starts with threejs-fundamentals. Promotional video uses Remotion plus GSAP/Three, driven deterministically by frame. Honor reduced motion and cleanup.
- Website-facing prose requires Humanizer. Illustrations require the installed illustration skill and approved recurring cast/order; preserve cover photographs unless replacement is requested.
- Read relevant bundled Next guides in node_modules/next/dist/docs before writing framework code; this version has changed conventions.
- Shared admin controls must reuse admin-ui.tsx and tokens. Keep unavailable/stale states truthful. Never invent metric trends or test grants on real accounts.

## Work Completed

- Installed softaworks/agent-toolkit skills/session-handoff into C:/Users/onoto/.codex/skills/session-handoff using the official skill-installer helper.
- Read the installed skill and template; generated this file using create_handoff.py.
- Inspected current branch, recent commits, file inventory, package commands, admin rules, Article Room model/backend and hosting handover.
- No application source changes, commits, remote writes or deployment were performed during this transfer session.

## Files Modified

This session creates only this handoff and its companion working-tree inventory. All application/configuration modifications in the inventory predate this task and must be preserved. The inventory includes untracked paths because the scaffold's tracked-file list alone would omit much of the current work.

Major pre-existing groups:

- Article Room UI, API, preview/media serving, persistence, analytics, authors, content routes/metadata and article tests.
- Operations admin UI, charts, logs, access and hosting observation scripts/tests.
- Esports event/logo variants, team nationality, standings downloads/posters, Studio editors and tests.
- Hosting/Supabase recovery, backups, monitoring, CSP/request limits and local Oracle adapters.
- Package/configuration, shared navigation/footer/profile integration and generated source/media assets.

See working-tree-status.txt beside this document for exact paths as captured during handoff creation. Do not infer implementation correctness from a filename.

## Decisions Made

| Decision | Rationale |
| --- | --- |
| Preserve current dirty working tree | It contains substantial owner work beyond the latest commit |
| Use current Article Room persistence docs/source | Older prototype-only descriptions are superseded locally |
| Separate local implementation from production claims | No live environment verification was performed here |
| Keep handoff in .claude/handoffs | Matches the requested skill's convention; Cursor can read ordinary Markdown |
| Avoid adding Cursor rules or changing application code | The request is context transfer, not a tooling redesign or feature change |

## Immediate Next Steps

1. Open S:/CoreProjects/infiralsV5 in Cursor and read this entire file and root AGENTS.md. Inspect git status without resetting or stashing owner work.
2. Ask the owner for the next intended implementation task if none accompanies the handoff. This document is context, not authorization to execute the backlog.
3. Read only the relevant source, nested instructions and required skills for that task. Confirm whether the chosen environment uses shared Oracle data before any mutation.
4. Implement the requested scope, run appropriate focused validation, and report what actually passed. Check current release/baseline only if deployment is explicitly requested.

## Pending Work

These are verification/review candidates, not newly authorized work:

- Before a future Article Room release, docs/articles/PERSISTENT-BACKEND.md requires authenticated Save/reload, anonymous workspace denial, public article/list/share responses and draft image privacy checks on the actual candidate. Keep Save and Publish separate.
- Review the broad uncommitted changes by feature before a future commit/release; do not bulk-stage outputs, environment files or unrelated work.
- Determine the currently deployed release if relevant. The October 27 hosting document is a historical baseline, and outputs/release-20261029 exists locally; neither alone proves current remote state.
- Historical operational caveats include real inbox email rendering and full OAuth/linking coverage. Verify current evidence before calling these complete.

## Blockers/Open Questions

No blocker prevents context transfer. The next feature request is unspecified. Running dev-server state, current production release, today's test results and complete correctness of the uncommitted changes were not checked in this documentation session.

## Assumptions Made

- The owner wants context for this INFIRALS V5 workspace rather than a combined handoff for the separate xSkill/xStudio codebases.
- Existing local configuration and dependency installation should be preserved.
- Project documentation records past outcomes; it must be reconciled with current source and actual environment when consequential actions depend on it.

## Potential Gotchas

- npm run dev can connect to production through INFIRALS_LOCAL_BACKEND. A localhost URL does not imply an isolated backend.
- Large untracked outputs and copied release directories exist. Avoid recursive searches that confuse copied source with the owning src tree, and review files before committing.
- Earlier Windows builds have encountered .next/standalone locks/permissions. No build failure was reproduced in this handoff session; diagnose current evidence before using workarounds.
- Several tests rely on --conditions=react-server and tests/register-typescript.mjs. Use the runner or inspect its setup rather than blindly running test files with incompatible conditions.
- Do not reseed Article Room over an active database or assume file-based editing is isolated while ARTICLE_DATABASE_URL is configured.
- Root instructions mention future product boundaries alongside older scope statements. Explicit current owner instructions and actual implemented features take precedence.

## Environment State

- Windows PowerShell, workspace on S:; user timezone Asia/Calcutta.
- npm run dev starts through scripts/dev.mjs at 127.0.0.1:3001 by default; optional --webpack behavior is implemented there.
- Commands: npm run lint; npm run typecheck; npm run build; npm run test:unit. Service/integration commands in package.json may need isolated configuration and must be understood before running.
- Python is available at C:/Users/onoto/AppData/Local/Python/pythoncore-3.14-64/python.exe, discoverable with uv python find. The python command on PATH was a Windows Store alias during this session.
- Relevant variable names only: INFIRALS_LOCAL_BACKEND, ARTICLE_DATABASE_URL, ARTICLE_WORKSPACE_DIRECTORY, INFIRALS_DEV_COMPILER, INFIRALS_BUILD_WEBPACK. Refer to .env.example and owning adapters for other configuration; never publish values.
- No server/process was started or stopped. Existing process state was not inspected.

## Validation

Application tests, lint, typecheck, build and browser verification were not run because this task changes documentation only. The handoff is checked using the installed skill's validate_handoff.py; its score checks document completeness and secret patterns, not application behavior.

## Handoff Chain

Fresh project-wide transfer; no preceding session-handoff document was selected. Earlier profile-specific context remains in docs/accounts/profile/CODEX-HANDOFF.md. This handoff does not supersede root instructions or the current source.

## Related Resources

- Skill source: https://github.com/softaworks/agent-toolkit/tree/main/skills/session-handoff
- Local installed instructions: C:/Users/onoto/.codex/skills/session-handoff/SKILL.md
- Main project documentation entry: docs/README.md

## Cursor Starter Prompt

```text
Read AGENTS.md and .claude/handoffs/2026-10-30-124408-cursor-project-context.md completely. Review the companion working-tree-status.txt, then inspect current git status. Preserve all existing changes. Treat this as project context; do not execute the pending-work list automatically. Local Oracle mode can write to real production data. Do not deploy, run migrations or mutate shared data without explicit task authorization. Follow scoped owner workflow and relevant nested instructions. Summarize your understanding briefly, then follow my next implementation request.
```
