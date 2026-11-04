# Laptop continuation handoff — 5 November 2026

## Current State Summary
Owner laptop par development continue karega. Is session ne current desktop checkout ka complete non-ignored source/assets snapshot preserve kiya; application code change ya production deployment nahi kiya. Snapshot branch: `codex/laptop-continuation-20261105`. Original base: `vibe-deepseek` at `c4a1a1d0`. This is a work-in-progress backup, not a tested release.

Remote checked during this session: `origin/vibe-deepseek` = `c4a1a1d0`; `origin/main` = `dad42010`; `origin/codex/oracle-production` = `70ebcc15`. Production branch contains newer release commits including monetization, consent, font fixes, and preferred-source badge removal. Remote branch state does not by itself prove the currently running server release. Do not deploy this WIP snapshot over production without reconciling those changes.

## Important Context
Read root `AGENTS.md` before edits. Owner prefers focused changes, approved components, concise Hinglish handoffs, English website copy, no subagents unless requested. GSAP skills required for motion; Three.js for 3D; Remotion for promotional videos; Humanizer for website prose. About page is baseline for new page design; homepage and Realms have separate approved guides. Keep INFIRALS, xSkill and xStudio separate.

Ignored `.env.local`, `.local/`, `output/`, `node_modules/`, build caches and private SSH material are not included in Git. Transfer necessary local configuration privately. Git does not contain production database state, uploaded runtime media, Minecraft worlds or operational backups. Do not publish credentials or recovery material.

## Immediate Next Steps
1. Laptop par repository clone karo, then `git switch codex/laptop-continuation-20261105`; read this handoff and `AGENTS.md`.
2. Install compatible Node/npm (prefer Node 22 LTS), run `npm ci`, privately restore required `.env.local` and SSH identity, then verify access before starting development.
3. Run `npm run typecheck` and `npm run lint`; use focused tests for next changes. Before release, compare against freshly fetched `origin/codex/oracle-production`; reconcile intentionally and inspect actual server release. No deployment requested here.

## Architecture Overview
Next.js 16 App Router, React, TypeScript, npm lockfile, Tailwind, GSAP and Three.js. Public content under `src/app`, shared components under `src/components`, server access/data helpers under `src/lib`; supplied/static assets under `public`. Oracle deployment and operations scripts live in `scripts/hosting`. Database migrations under `supabase/migrations`.

## Critical Files
- `scripts/dev.mjs`: loads environment and starts local dev at loopback port 3001.
- `scripts/dev-oracle.mjs`: optional trusted SSH tunnels and Oracle-backed local development.
- `.env.example`: configuration names, no secret values.
- `docs/security/2026-11-04-development.md`: minimatch compatibility preload and previous test evidence.
- `docs/monetization.md`: monetization setup and constraints.
- `package.json`: use `npm run lint`, which includes the required compatibility preload.

## Files Modified
Snapshot includes 152 previously tracked modified files plus 651 initially untracked files (many teddy sequence frames), about 19.3 MiB before this handoff. Areas: theme/navbar/teddy, public page styles, Article Room author controls and image/resources blocks, article metadata/ads, esports search/logo/podium, security request/poll handling, Oracle backup/deployment helpers, migrations and tests. These were pre-existing changes; this session did not reconstruct their individual authorship or verify every feature. Use the snapshot commit's file list as the precise inventory.

## Decisions Made
Preserve all non-ignored current work on a dedicated WIP branch rather than mixing it into production. Keep remote release branches intact. No automatic merge, deployment, migration or application redesign. Snapshot security check covers common private-key/token/credential URL patterns in changed text; it is not a complete historical secrets audit. Three database URL pattern matches were inspected and use generated temporary test credentials.

## Assumptions Made
Owner's request to have everything on Git and continue on laptop authorizes committing/pushing this backup and handoff. Existing ignored directories remain local artifacts rather than portable source. Previous session verification is recorded in existing docs and must not be represented as fresh testing of this combined snapshot.

## Potential Gotchas
`INFIRALS_LOCAL_BACKEND=oracle` makes local saves/deletes/publication affect production data. Starting a local UI is not an isolated database sandbox. `.env.local` is not recoverable from a normal clone.

Default dev SSH identity is resolved from the current user's home: `~/.ssh/infirals-oracle-20261025-secure`; host default is `ubuntu@92.4.89.121`. Same private key can work on laptop if its public key remains authorized on server. Place it under laptop user's `.ssh` folder with the same filename; original Windows username/drive need not match. Override with `INFIRALS_ORACLE_SSH_KEY` if using a different path. Transfer securely and restrict file permissions to laptop account. Preserve the verified Oracle entry from `known_hosts` or compare its fingerprint through a trusted existing machine; do not disable strict host checking. The `.pub` file alone cannot authenticate.

## Validation and Pending Work
Git remote heads verified; candidate snapshot size checked, no oversized GitHub files detected; common credential-pattern scan reviewed. Handoff validator runs separately after document creation. No application tests/build/browser checks were run because this session only preserves existing work; WIP correctness remains unverified. Production running commit and ignored local assets/configuration still require separate verification/transfer.

## Backup Completion and Live Verification
Snapshot commit `9a5b16262873f2655601a0472dedbc26f751c540` successfully pushed to `origin/codex/laptop-continuation-20261105`; remote SHA matched and working tree was clean. Owner explicitly confirmed full pending work commit/push.

Live `https://infirals.in` returned HTTP 200 with `X-Infirals-Release: 70ebcc157c3076057e86e3ff3e45891553164e74`, matching the verified production branch tip. This proves the website is on that production release, not on the WIP laptop snapshot. No deployment performed. Header verification only; not a browser or application-flow test.
