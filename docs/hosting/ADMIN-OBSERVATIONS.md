# Admin observations and local development

`npm run dev` reads the ignored `.env.local` flag `INFIRALS_LOCAL_BACKEND=oracle`. With that flag it opens loopback SSH forwards, loads the selected production credentials into process memory and starts Next at `http://localhost:3001`. It stops Next if the SSH connection closes. Saves, deletes and publication actions affect production data. Source changes remain local.

`scripts/dev-oracle.mjs` uses the existing trusted SSH identity. It never writes credentials to the repository. Profile API requests use the production authorization and disk-media API; the development bridge requires local origins for writes. Studio continues to use its existing database authorization and media service. No Studio UI is redesigned.

The local flag `INFIRALS_DEV_COMPILER=webpack` selects the existing webpack-compatible CSS configuration on this mapped Windows drive. `npm run dev -- --turbopack` explicitly selects Turbopack instead.

The admin's operational data comes from `scripts/hosting/oracle-admin-observer.py`. It reads an allowlist of service/container status, RAM, CPU, uptime, bounded logs, release manifests, Git refs and aggregated Nginx access logs. The website has a loopback HTTP HEAD check; Minecraft has a TCP listening check, which does not prove gameplay compatibility. It writes a private, atomic JSON snapshot. It cannot deploy, restart services, run submitted commands or edit application data. Application roles gate the API; secrets, raw client addresses, email addresses and request query values are omitted. Traffic requests include bots/assets and are not labeled visitors.

The prepared systemd timer runs a short observation every 15 seconds after the preceding run completes. CPU service percentages require two samples and can exceed 100% across cores. The browser polls the private snapshot every 15 seconds while visible. Local startup copies an installed snapshot through SSH. History retains 90 samples and the UI marks observations older than 90 seconds as stale.

Traffic windows cover the last hour (five-minute buckets), today in IST (hourly buckets), and up to seven days (daily buckets). The collector reads current/rotated access logs with a five-MiB limit per file, refreshes aggregates at most once a minute, and labels incomplete coverage. Retained logs may cover less than seven days. Container timestamps are parsed separately from sanitized message text.

The separate `/api/admin/members` directory projects assigned staff names, avatars, emails and workspace roles only after admin authorization. Unassigned accounts appear only in an explicit owner-only exact email/username lookup. Owners save changes through the existing protected Studio grant operation; other admin roles can only read. Weekly metric sparklines use retained creation/publication records, not a historical deletion ledger.

## Production installation requires separate owner approval

After approval: `node scripts/hosting/install-admin-observer.mjs --install`.

This installs only the collector and its service/timer, creates `/var/lib/infirals-admin-observer` with root/infirals access and starts the timer. It opens no ports and does not deploy the website. The service runs as root to read Docker/system logs, with `NoNewPrivileges`, a read-only system filesystem and one writable snapshot directory. Restart local development afterward to start copying the installed snapshots.

Verify the timer is active, service result is successful and the private snapshot timestamp advances across two runs. To stop collection: `sudo systemctl disable --now infirals-admin-observer.timer` followed by `sudo systemctl stop infirals-admin-observer.service`. The retained JSON is a historical observation and will be marked stale. Keep the files for inspection or remove only the three exact installed files after stopping the unit.

Without installation, `node scripts/hosting/collect-admin-observation.mjs` makes one read-only observation and stores it under ignored `output/qa/admin-observer`. It installs nothing. This is a recorded snapshot, not continuous monitoring.

## Validation

`node --conditions=react-server --test tests/admin-operations.test.mjs`

`python tests/oracle-admin-observer.test.py`

BoardUI's free MIT table primitive is adapted in `src/components/admin/board-table.tsx`, with React Aria behavior and scoped INFIRALS styling. Source: https://github.com/mertcanesmergul/boardui and https://www.boardui.com/components/table.

Free BoardUI Revenue and Orders chart sources were downloaded with the official CLI and adapted in `admin-charts.tsx` using Recharts and shared admin tokens. Their global theme and demo values are not imported. References: https://www.boardui.com/components/revenue-chart-card and https://www.boardui.com/components/orders-chart-card.

Selected service logs use `/api/admin/logs` SSE and the bounded `oracle-admin-live-logs.py` follower, separate from the 15-second observation snapshots. Local Oracle mode runs the follower over the existing trusted SSH identity without installing a daemon, opening a port or changing permissions. Each source session expires within 55 seconds and reconnects through authorization; client buffers retain 250 entries and close when hidden or unmounted. Linux runs the same allowlisted follower under the application user; production deployment must verify that user can read the chosen journal/container sources before enabling this route. Do not grant broad Docker or sudo access to the website user.
