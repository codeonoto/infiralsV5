# Security release — 4 November 2026

Owner ke deployment request ke baad reviewed security fixes production par deploy kiye.

- Commit: `978a21dfc3f96eb2ceaa012c32d5415526b4e66d`.
- Baseline/retained rollback: `e55680466a41b628a81a5b8c84cc386aa0bf2bcb`.
- Production branch: `codex/oracle-production`; release prepared on `codex/security-hardening-20261104` in an isolated worktree. Unrelated main-workspace changes include nahi kiye.
- Deployment manager result: `deployed`; green slot active; Nginx and `infirals-slot@green` active.
- Release checkout: 64 unique focused tests passed, full lint passed with 14 existing warnings, TypeScript passed. Server deployment build/checks passed.
- Nine live HTTP checks passed: Home/About/Auth 200, anonymous admin/profile APIs 401, unknown poll 404, missing-origin poll write 403, unauthenticated same-origin poll write 401, oversized sign-in body 413.
- Public homepage release header independently checked. Enforced structural CSP, nosniff, framing/referrer headers and HSTS present.
- Security-only release worktree clean after deployment. No database migration or Worker deployment needed for this release.

Initial findings and remaining limits are in [the review](2026-11-04-review.md). Its “deploy pending” statements describe the pre-deployment review state; this record supersedes those statements. Development-only minimatch alerts, the existing esports test fixture gap, strict script CSP and poll storage limitations remain as documented.
