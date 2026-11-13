# Esports automation and 2026 coverage

Yeh INFIRALS website ke `/esports` pages aur existing Esports Studio ke liye hai. SocialMediaAutomation project alag hai aur usmein changes nahi kiye gaye.

## Automatic mode follow-up — 13 November 2026

Owner requested automatic non-image work. The follow-up connects the canonical source records to all seven public live feeds, adds source-backed event lifecycle/closure, stable automatic corrections with retained history, broadcast links, and separate manual artwork uploads. Date-only schedules open an event feed; only fresh explicit match evidence can show a LIVE badge. Source-confirmed completion closes the feed immediately; an expired schedule closes an unconfirmed feed without inventing final results. Failed polls retain last verified scores and clear LIVE claims.

The original Studio remains read-only to workers. Its image-only edits no longer pause automation. Manual images can also be uploaded from Automation → event → Manual images; this changes only artwork and leaves automated publishing enabled. Explicit data edits and locks remain protected. Native BGMI imports include source-ranked cumulative tables, roster IDs and explicit per-match player eliminations; no default-zero damage/statistics are inferred. AI enrichment in automatic mode is limited to event-scoped scalar facts and source-listed broadcasts. It cannot change score participants, stages or numeric results.

Production release `cd97444c5d651c5055af6fd6366781d7d77c1bcc` is active on Oracle's blue slot, port `3100`. The separately selected worker package uses the same release. `automaticMode=true`, `autoPublishCalendar=true`, and `autoPublishResults=true` are enabled, with publishing enabled for the registered result sources. Direct source-read allowance is `5000` per UTC day; paid limits remain `30` searches, `60` fetches, `60` model calls and **$0.25 estimated**, not a fixed charge. New sources inherit automatic publishing; explicit locks and manual data edits remain protected.

Live verification at **13 November 2026, 22:45 IST** confirmed all seven feed endpoints return `200` with the expected release header. The CEGC BGMI feed shows the 32-team standings through match `64`; its full event retains all 64 scorecards and 3960 sourced player-stat rows, while the polling payload includes only recent matches. BLAST Hong Kong shows eight series and two broadcast links. FFWS shows twelve source-listed broadcasts/session links; numerical standings are still unavailable from this image-only source. BMIC's event page returns `200` and is absent from the current feed. Private automation access without authentication returns `403`. The automated verification checks published-only payloads and writes the private local proof to `output/esports-full-auto-live-proof.json` in the main workspace.

There are **147 published records** at this checkpoint, including calendars and partial records; this is not complete result coverage. The worker heartbeat was verified at `22:45:50 IST`; both the esports timer and original website deployment timer are enabled and active. Current same-day estimated usage is approximately **$0.1338**, including the earlier backfill. Discovery runs at `07:00 / 17:00 / 23:00 IST`; active event sources normally poll every 15 minutes. Historical readers get a second stability check after ten minutes instead of waiting a full day. Failed historical discovery retries daily and older successful month coverage refreshes weekly, within the same budgets.

Validation: **80 esports tests passed**, focused lint and TypeScript passed, and Oracle's final production build and health switch passed. Browser checks covered the public BGMI/CS2 feeds, event result/statistic tabs and narrow mobile tables. The authenticated production artwork-upload flow was not exercised: this verification browser did not have Esports Studio access. The real media-save API tests verify game scope, stale revisions and preserving automation mode.

The pre-upgrade SQLite online backup and production/worker configuration backup are retained privately under `/etc/infirals/esports-backups/20261113-aa103718be88`. Existing Studio PostgreSQL data was not overwritten. Invalid, ambiguous, blocked or image-only numerical source data stays pending and retries. BMIC's external scoreboard differs from some existing scorecards, so its original verified results remain intact while reconciliation is held; no replacement was guessed.

## Initial live activation — 13 November 2026

Owner ki explicit deployment approval ke baad production release `60466914524f9a4b68b40099915e04d84ad4d9b5` Oracle green slot par deploy hui. Release production `70ebcc15` se isolated checkout mein bani; unrelated local homepage/navbar/WIP changes include nahi hue.

Website health checks, production build, TypeScript, lint aur 63 focused esports tests passed. Existing PostgreSQL permission tests ke 2 checks bhi passed. Authenticated admin UI ke browser flow ka live write test nahi kiya: verification browser signed out tha; private admin route hidden thi aur automation API ne unauthenticated request ko `403` diya. Existing BGMS public page aur CS2 events page ne new release par `200` diya.

Initial activation mein 166 event records persistent Oracle SQLite mein migrated the. These include partial imports/calendar records; full 2026 coverage complete nahi thi. Us initial checkpoint par automatic publications off the (`autoPublishCalendar=false`, `autoPublishResults=false`); **the automatic-mode follow-up above is the current production state**. Existing Studio data remains intact.

`infirals-esports-automation.timer` enabled hai. First worker run successfully exited with code `0`; heartbeat `13 November 2026, 19:41:20 IST` verified. Discovery slots `07:00`, `17:00`, `23:00` IST hain; queue timer every five minutes aur per-source intervals active hain. Daily ceiling owner ke cost concern ke baad **$0.25 estimated**, searches `30`, AI fetches/model calls `60` each aur direct reads `1000` configured hain. Imported same-day usage estimate approximately `$0.1309` hai, including initial backfill; yeh fixed daily charge nahi hai. Same-day search count already lowered request quota se above tha, so new paid searches pause until the next UTC budget day; direct source checks completed successfully.

Live entry: [Esports Studio](https://infirals.in/admin/esports) → choose game → Automation. Sign in with an existing authorized account first. Runtime key is private, worker package is root-owned, app/worker share the persistent database, and the original website deployment timer was resumed. Initial migration backup and pre-change production configuration backup were retained privately.

## Kahan dekhein

- Local read-only report: `http://127.0.0.1:3014`, jab report server running ho.
- Report file: `output/esports-automation-review/index.html`. Refresh: `node scripts/esports/review-report.mjs`.
- Authenticated admin: `/admin/esports` → game choose karein → **Automation**.
- Reviewed publications: `/esports/<game-slug>/events/<event-id>`. Drafts public routes/search mein nahi aate.

Report private local drafts dikhata hai. `output/` ko website assets ya public hosting mein upload na karein. Report server ko loopback par bind karein:

```powershell
python -m http.server 3014 --bind 127.0.0.1 --directory output/esports-automation-review
```

## Implemented workflow

Morning/evening/night slots default `07:00`, `17:00`, `23:00` IST hain. Har due slot current-month discovery aur inventory refresh queue karta hai. Source readers active events ko priority dete hain; per-source interval `5–10080` minutes configurable hai. Historical/far-future source default daily hai, active-window default 15 minutes. Worker timer every five minutes queue process karta hai. Budget, backlog, source failure aur host cooldown freshness delay kar sakte hain.

DeepSeek Search/Fetch event discovery karta hai. AI metadata extraction organizer, venue, prize pool, teams, stages aur explicit awards ko exact source excerpts ke saath **review proposals** mein rakhti hai. Numerical results registered structured source readers se aate hain. Source JS execute nahi hota: Nuxt literals, React Flight JSON aur Remix transport data deserialize hote hain.

| Game | Structured source | Imported scope |
| --- | --- | --- |
| BGMI | eSportsAmaze + existing Studio | 2026 inventory, published completed BR scorecards |
| PUBG Mobile | official public event API | event inventory, phase standings, team metrics, match schedule labels |
| Free Fire / FF MAX | official Garena Indonesia + existing Studio | 2026 session schedule, broadcast/team/result-graphic links, existing archived scores |
| PUBG PC | official PUBG Esports | 2026 inventory, stage standings, per-match **points tables**, published player statistics |
| Valorant | official Riot esports | 2026 tournament/stage inventory, series, winner/loser destinations |
| CS2 | BLAST | 2026 reported inventory, series, completed map scorecards and bracket destinations when exposed |
| COD Mobile | PLAYMOBILE WCPS | EU/IN/JP/NA/SA tournament recap inventories and source series brackets |

BLAST inventory includes other organizers' events and is labelled as a reported record. Garena session coverage is not a global Free Fire event inventory. Source inventories and monthly search do **not** prove exhaustive 2026 coverage.

BR finishing placement, cumulative rank and per-match points-table rank are separate fields. PUBG points-table rank never becomes a survival placement. Unknown counts/scores remain `null`. CODM walkovers and Riot matches without a confirmed best-of stay `reported`. Missing maps, modes, player stats and rosters are explicitly listed. No OCR numbers or inferred match winners are published.

## Admin controls and publication

The Automation desk provides schedule/game selection, daily limits, recorded calls/tokens and estimated cost, source status/errors, manual checks, per-source intervals/context/publishing, event metadata, format-specific previews, advanced data editing, protected drafts, editor locks, proposal review, revision restore and duplicate linking.

Auto-publication needs global result publishing **and** the individual source's publishing switch, two unchanged observations separated by the configured stability window (default 600 seconds), valid game-specific results and an enabled publication mode. In review mode, changed published scores and AI details wait for review. In automatic mode, stable validated corrections and event-scoped metadata publish automatically; invalid/ambiguous source data stays held. Saving manually protects the draft; **Resume automation** explicitly returns control to readers. Unpublishing also locks the event.

Existing Studio PostgreSQL data is read only. Catalog/published records are mirrored with stable legacy IDs, rosters, archived BR scores and player stats. Existing non-image publications changing upstream create proposals and locks; image-only edits stay separate. Upstream deletion unpublishes/locks the mirror and remains hidden on public routes. In review mode, the first canonical publication of a legacy event requires review; automatic mode permits validated stable adapter publication after a recent original-Studio sync. The admin explains that it will become that event's public page. Original Studio data is retained. Reconcile duplicate source stages/scorecards before that migration. Later legacy auto-publication additionally requires a successful original-Studio sync within 30 minutes.

Known BGMI slugs, official PUBG Mobile event IDs and FFWS naming aliases link to existing event IDs. Other ambiguous identities remain held. Linking an unpublished duplicate transfers source registrations with publishing off, keeps the old draft/history and hides it from the active list. Restoring its pre-link revision can recover the draft.

BGMI scorecard refreshes reuse a legacy match ID only after a unique stage/map/full-lobby placement-and-elimination match, a previously recorded source ID, or an explicit reviewed `matchIds` mapping. The source's canonical/display team names resolve sponsored-name variants without changing roster/stat IDs. Ambiguous lobbies are held. A changed result attached to a known source match is a correction, not a new match. Imported source copies of an already matched legacy scorecard are removed from the active draft.

## Persistence, budgets and limits

Node **24.5+** with builtin `node:sqlite` is required. Website processes and worker share one persistent local SQLite file; WAL, atomic reservations, fenced leases and optimistic revisions coordinate writers. Do not share it across network filesystems or separate hosts. Multi-host use needs a PostgreSQL implementation.

Local default: `.local/esports-automation.sqlite`. Oracle target: `/srv/infirals/shared/esports-automation/state.sqlite`. The containing directory is writable by the website/worker user and outside releases. Database files, WAL/SHM, backups, downloaded source fixtures and private configuration are ignored by Git.

Daily defaults: 30 searches, 60 AI page fetches, 60 model calls, 5000 direct source reads, $0.25 estimated. Budget day is UTC, resetting at 05:30 IST. Model usage comes from provider response tokens. Conservative estimates use Flash peak rates; provider billing may be lower/different. Timeouts retain uncertain paid reservations. Direct source reads have no model fee but count toward the read limit. Shared provider-account spending from other projects is outside this ledger.

Pricing verified against [DeepSeek models/pricing](https://api-docs.deepseek.com/quick_start/pricing/) and [Search/Fetch documentation](https://api-docs.deepseek.com/guides/search/) on 13 November 2026. Review rates when the provider changes them. Hosts are spaced and HTTP 403/429 triggers a one-hour cooldown; blocked pages are not bypassed.

## Local commands

```powershell
node scripts/esports/automation-worker.mjs --seed --status
node scripts/esports/automation-worker.mjs --seed-sources --sources-only --backfill --max-sources 25
node scripts/esports/automation-worker.mjs --backfill --max-jobs 2 --max-pages 3 --env-file <private-worker-env>
node scripts/esports/review-report.mjs
node scripts/esports/backup-state.mjs
node --conditions=react-server --import ./tests/register-typescript.mjs --test tests/esports-*.test.mjs
```

`--backfill` explicitly processes queued work even while scheduled scans are paused. Normal timer invocation respects the pause. Seeding is idempotent; Retry requeues held work without removing history. `--status` does not make provider requests. A worker with `ESPORTS_STUDIO_DATABASE_URL` also reads the existing published/catalog snapshot. Credentials stay in its environment; it never grants itself a Studio role.

The backup command uses SQLite's online backup API. Never copy only the main database file while a WAL writer is active. Backups default to `.local/esports/backups/`; `--db` and `--out` select explicit paths. Existing backup destinations are not overwritten.

## Deployment setup

The activation above was explicitly approved by the owner. The general `AGENTS.md` hold still applies to future deployments; this approval covered this esports release and scheduled checks.

The existing Oracle site uses blue/green releases. A worker cannot assume `/srv/infirals/current` or depend on source scripts being present in Next's standalone bundle. `scripts/esports/package-worker.mjs` creates an explicit eleven-module worker package under `output/esports-worker` with pinned runtime dependencies and source hashes. No config, keys or database are included. Generate its isolated lockfile and test it before transfer:

```powershell
node scripts/esports/package-worker.mjs
npm install --package-lock-only --ignore-scripts --no-audit --no-fund --prefix output/esports-worker
npm ci --ignore-scripts --no-audit --no-fund --prefix output/esports-worker
node output/esports-worker/scripts/esports/automation-worker.mjs --db :memory: --status
```

After explicit deployment approval, the concrete installation is:

1. Take an online backup. Retain the checked local database as private migration input; never include it in the public web bundle.
2. Deploy the website with its established isolated build/blue-green release process. Set `ESPORTS_AUTOMATION_DB=/srv/infirals/shared/esports-automation/state.sqlite` and `ESPORTS_AUTOMATION_ENABLED=true` in the private runtime config.
3. Create that data directory, owner `infirals:infirals`, mode `0700`. Install the backed-up database mode `0600` while worker writes are stopped.
4. Install the tested worker package plus its dependencies under `/srv/infirals/workers/esports/releases/<release-id>`, owned `root:infirals`, directories/group-readable executables `0750`, ordinary files `0640`. Run dependency installation with scripts disabled. Every parent of the selected release must be root-owned and not writable by group/others.
5. Install `deploy/run-worker.mjs` as `/usr/local/lib/infirals/esports-worker-run.mjs`, root-owned. Set `/etc/infirals/esports-worker.json` to `{"release":"/srv/infirals/workers/esports/releases/<release-id>"}`, `root:infirals`, `0640`. The launcher reads only Studio DB configuration from existing production config and uses the fixed persistent SQLite path.
6. Put the existing authorized DeepSeek key into `/etc/infirals/esports-automation.env`, root-owned `0600`, as `DEEPSEEK_API_KEY=...`. Never copy it into public config, Git, chat or build logs.
7. Install the service/timer templates from `scripts/esports/deploy/`. Install `esports-storage.conf` as a drop-in for `infirals-slot@.service` so the strict website sandbox can write only the new data directory. Confirm `/usr/local/bin/node` meets the version requirement.
8. Reload systemd, restart the website slots through the deployment workflow, run one worker check and verify the authenticated Automation desk against the same database. Then enable the five-minute timer.
9. Enable schedule/publication settings in the desk according to the approved activation scope. Existing defaults remain paused/private until that decision. Verify real worker heartbeat, source freshness, budget records and a reviewed public event before treating activation as complete.

For rollback, stop the esports timer, pause its config and disable `ESPORTS_AUTOMATION_ENABLED`; the original Studio publications remain available. Keep the database/backup for review. Switching the website slot alone does not roll back SQLite data. The worker release selector can independently return to the prior root-owned package.

## Remaining data work

The local report gives current counts and held reasons. 2026 events absent from accessible inventories still need sources. Some source responses are blocked, expose only graphics, omit brackets/rosters/statistics or contain inconsistent totals. These gaps need source recovery or editorial review; enabling a scheduler cannot establish missing facts. Calendar coverage, result coverage, full rosters and individual statistics are separate completion measures.
