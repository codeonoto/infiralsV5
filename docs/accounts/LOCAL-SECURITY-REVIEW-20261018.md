# Local changes and security review — 18 October 2026

Follow-up: [connected hosted DB and provider checks](LIVE-SECURITY-CHECK-20261018.md) now record the live evidence and remaining permission/plan/provider limits. The notes below describe the earlier local-only review.

## Changes

- Overview and visitor connection badges use the existing ribbon in muted grey for unverified ownership. Tooltip and accessible label explicitly identify it as unverified. Manual counts use a pencil with a descriptive tooltip. The public-profile editor was not changed.
- Shared category radar counts a game and its full playtime in every assigned category, once per normalized category. This also applies to My Games, which uses the same radar.
- Homepage full refresh uses the shared strip transition. First entry retains its existing loader, removes the 4.5-second text delay, and completes once readiness settles. An eight-second fallback prevents stalled assets from holding the loader indefinitely.

## Evidence

- TypeScript check passed; focused ESLint passed. Full ESLint passed with one existing unused-variable warning in `scripts/import-profile-game-catalog.mjs`.
- 33 focused tests passed: category radar, category normalization, manual/verified connection rules, state/PKCE/callback handling, owner/browser binding, Instagram relay isolation, Spotify public identity, input/media boundaries and moderation fail-closed behavior.
- Isolated production webpack build passed, including TypeScript and 41 static pages. The running development output was not used for the build.
- Production dependency audit: zero reported vulnerabilities at review time.
- 1,123 non-ignored text files scanned for configured secret values and common credential signatures: no matches. Compared 17 secret configuration values without printing their contents.
- 143 generated client asset files checked against configured secret values: no matches.

## Security assessment and limits

Inspected profile requests authenticate with the auth service, check the session, and enforce same-origin writes. Connection flows bind owner, provider, browser cookie and expiring state; callback exchanges are consumed before use. Provider credentials are read from server environment variables. Provider access tokens in the inspected connection exchange are used only for identity checks and are not returned or persisted. Database errors are reduced to safe public codes.

No confirmed credential leak was found in the scanned files or generated client assets, so no credential relocation was necessary. Environment files are already ignored except the example. Public/publishable Supabase keys are intentionally client-visible; privileged keys must remain server-only, as described in [Supabase's key guidance](https://supabase.com/docs/guides/getting-started/api-keys).

This is a scoped local code/test review, not a penetration test or proof of zero risk. The scan does not cover Git history, ignored backups/logs, external dashboards, or unknown secret formats. Live provider flows, hosted database policy/state, production callback URLs, deployment environment and browser appearance were not verified. No database schema changes were needed for these edits. Build/test success is not production authorization or a guarantee that deployment needs no configuration work.

No browser verification, screenshots, commit, push, provider configuration changes or deployment were performed. Deployment remains on hold for explicit approval.
