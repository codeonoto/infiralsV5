# Oracle Supabase migration — 27 October 2026

Production switched to self-hosted Supabase at **16:14:30 IST** (10:44:30 UTC).
The old `infirals-v5` Cloud project was paused by the owner and its Auth endpoint
returned an explicit paused response (HTTP 540). It was not deleted.

## Production state

- Website: `https://infirals.in`; Supabase API: `https://infirals.in/supabase`.
- Release: `5c9e1e90d6128b2b4d5a626925e198edc7f62367`, green slot, port 3101.
- Production Git branch: `codex/oracle-production`; the migration commit was pushed
  there. Unrelated local admin changes were excluded using a temporary Git index.
- Final backup/monitoring scripts and this handover are saved separately on
  `codex/oracle-supabase-ops`; their installed copies were verified without another
  website rebuild.
- Official Supabase source tag: `self-hosted/v0.8.3`, source commit
  `bc27d2661edd09a5d0b8d76ce33da6d4071a756e`. Deployed images are locked to ARM64
  digests in the private Compose override.
- Root-only stack: `/srv/infirals-supabase/stack`. Services use restart policies,
  bounded memory and rotated Docker logs. All published gateway/database/pooler
  ports bind to `127.0.0.1` (18000, 55432, 55433, 55434).
- Public proxy exposes Auth, REST, Storage and Realtime API paths. Studio and
  other gateway routes are not publicly exposed. The existing domain certificate
  is used; no DNS or new public database port was needed.
- Minecraft stayed running throughout installation, builds and cutover.

## Data preservation and verification

The final repeatable-read source snapshot covered **85 tables** across `auth`,
`public`, `storage`, `member_profile`, `esports_studio`, `content_feedback` and
`supabase_migrations`. It preserved **21 Auth users**, **19 account profiles**,
**20 Storage objects**, roles/memberships, policies, functions, triggers and
migration history. Source password hashes were copied as part of Auth data;
no passwords or private records were printed.

All 85 table counts and stable fingerprints matched in both a fresh local restore
and the Oracle restore before services restarted. All 20 physical Storage files
were hash-verified. Thirteen attached profile media records resolved to existing
Oracle disk files. Studio's restricted database role read 19 events and 3 members.

Final sync held SHARE locks on 81 writable tables, including users, identities,
sessions and all application data. Four managed tables did not permit that lock:
Auth/Storage migration tables and unused Storage vector tables. They were included
in the repeatable-read export. Both source scheduled jobs were temporarily disabled
and are now enabled on Oracle with their original schedules:

- `infirals-profile-p7-usage-monitor`: hourly.
- `esports-deleted-events-28-days`: every 15 minutes.

Google and Discord client credentials, Turnstile protection, manual linking,
email confirmation, 20 exact redirect URLs and 13 approved email templates were
configured on the target. Both provider consoles retain the Cloud callback and
also contain `https://infirals.in/supabase/auth/v1/callback`. SMTP TLS/authentication
passed using the existing Resend provider. No real email was sent as a migration
test; actual inbox rendering and every OAuth/linking variant were not independently
exercised. The owner confirmed an existing-account login and profile after cutover.

Private Auth smoke checks passed (16 checks), and the production-build preview
passed 21 checks covering routes, existing public profiles, feeds, restricted
Studio access, feedback/CSRF, disposable-account onboarding, session validation
and profile save. Test accounts were removed before final sync.

After the owner's first login attempt, Nginx rejected a large cookie header. The
request-header allowance and Node's `--max-http-header-size=32768` were aligned.
Synthetic 12 KB and 24 KB cookie requests then returned HTTP 200; the owner
confirmed login/profile worked. The shared Nginx setting is recorded in
`scripts/hosting/infirals-request-headers.conf` and included in Supabase backups.

Build/lint/typecheck passed on the isolated ARM64 production source (existing lint
warnings only). Focused migration checks passed: 18 JavaScript tests and 3 Python
recovery tests. The build used a 3 GiB cap and left Minecraft running.

## Backups and operator checks

`infirals-supabase-backup.timer` creates encrypted snapshots every six hours, with
14 retained on the VM under `/var/backups/infirals-supabase`. Each snapshot contains:

- A full custom-format PostgreSQL dump and role definitions/password hashes.
- Application-table fingerprints tied to the dump's exported snapshot.
- Cron definitions and role memberships.
- Supabase environment, pinned Compose configuration, target application config,
  private templates, proxy configuration and request-header settings.
- Actual private Supabase Storage bytes, with a strict reviewed path allowlist.

The existing daily website snapshot separately protects Oracle profile/esports
disk media and application/deployment configuration. These are independent
snapshots; this is **not** coordinated point-in-time recovery. New content after
the last snapshot can be lost. Unexpected storage layouts, size limits or unsafe
files fail the job rather than silently omitting data.

The existing Windows task `INFIRALS Oracle encrypted backup` now pulls Oracle
Supabase ciphertext and media snapshots, verifies SHA-256, and authenticates the
Supabase archive using the existing CurrentUser-DPAPI recovery key. Its installed
scripts are under `C:/Users/onoto/.infirals-oracle-ops/scripts/hosting`; results are
in `C:/Users/onoto/.infirals-oracle-ops/logs/last-run.log`. The installed entry point
was run successfully after cutover. The PC must be on, connected, and its SSH key
available to the Windows agent; server backups continue independently if it is off.

An authenticated off-server archive was restored into a separate, network-disabled
temporary Supabase Postgres container. All 84 application-table fingerprints in
that rehearsal archive matched; the final source import additionally verified
the migration-history table, giving 85 tables. The disposable restore container
was removed. Snapshot verification is separate from a full restore drill.

The existing `INFIRALS-P7-Profile-Alerts` task now reads Oracle aggregate metrics
through `oracle-profile-monitor.mjs`. Its backend selector is the ignored local
`output/qa/p7-release/operations-backend.json`. No alert email was sent as a
migration test. The hourly monitor function was run successfully once after
cutover; natural scheduled cadence should be checked after the next hourly run.

Useful checks on the VM:

```sh
sudo systemctl list-timers 'infirals*' --no-pager
sudo systemctl show infirals-supabase-backup.service -p Result
sudo journalctl -u infirals-supabase-backup.service --since '1 day ago' --no-pager
sudo sh -c 'cd /srv/infirals-supabase/stack && docker compose ps'
sudo systemctl is-active infirals-minecraft infirals-slot@green
```

Private Studio access can use an authenticated SSH tunnel; do not publish port
18000 or the PostgreSQL ports. Never run `docker compose config` without filtering
its output: the rendered configuration includes secrets.

## Recovery and rollback boundary

Use `oracle-supabase-backup.py` alongside `oracle-backup.py` when verifying or
extracting these archives; the wrapper registers the Supabase-specific allowlist.
Keep the existing portable encrypted recovery key and its passphrase separately
from the encrypted snapshots. Do not put either key or decrypted configuration in
Git or chat. Restore only into a fresh isolated target, using the recorded Supabase
source/digests and compatible Postgres/Auth/Storage versions. Restore roles,
database, configuration and Storage files, then verify fingerprints and app flows
before directing traffic there. Re-enabling the original Cloud project alone will
not include any writes made after cutover.

Original release/configuration snapshots are root-only under
`/srv/infirals-supabase/rollback-*`. The first migration deliberately clears the
deployment manager's ordinary previous-slot pointer: rolling back across the
database migration needs coordinated configuration and data reconciliation.
Later website-only releases can use ordinary blue/green rollback while retaining
the same Oracle database.

Local `.env.local` was not silently repointed to live Oracle data. Existing hosted
export scripts remain source-specific and fail against other targets. Local
development requiring the live database needs an explicitly configured private
SSH tunnel or an isolated restored development copy; never expose PostgreSQL just
to make local tools connect.

## Capacity and performance limits

After migration, the 12 GB ARM64 VM reported roughly 6.6 GB available memory and
78 GB free disk while Minecraft and the website were running. These are samples,
not future capacity guarantees. An earlier five-request warm profile-API sample
had a median around 39 ms with Cloud and 19 ms with Oracle. It does not establish
whole-site speed, concurrent-game capacity or protection from Oracle reclamation.

References: [Supabase self-hosting](https://supabase.com/docs/guides/self-hosting/docker),
[platform restore](https://supabase.com/docs/guides/self-hosting/restore-from-platform),
[private email templates](https://supabase.com/docs/guides/self-hosting/custom-email-templates).
