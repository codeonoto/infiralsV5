# Oracle encrypted backup and portable recovery

These files are prepared for installation by the migration owner. Merely adding
them to the repository does not install timers or create a portable private key.
No private key, passphrase, database credential or plaintext upload belongs in Git.

## Included files and format

`oracle-backup.py` creates `INFIRALS-RECOVERY-2` archives. Each archive has a fresh
AES-256-GCM key/nonce. RSA-OAEP-SHA256 encrypts that key to the existing migration
RSA public recipient. The encrypted tar stream contains a SHA-256 manifest. Its
header is authenticated as GCM additional data. Verification consumes the entire
ciphertext and authenticates the tag, even after tar's end marker.

The default server snapshot contains these allowlisted entries:

| Archive path | Source |
| --- | --- |
| `media/<owner UUID>/<asset UUID>.webp` | `/srv/infirals/shared/profile-media/` |
| `config/production.json` | `/etc/infirals/production.json` |
| `config/infirals.service` | `/etc/systemd/system/infirals.service` |
| `config/nginx.conf` | `/etc/nginx/sites-available/infirals` |
| `metadata/deployment.json` | `/etc/infirals/deployment.json` |
| `metadata/deploy-state.json` | `/srv/infirals/deploy-state.json` |

When installed, the snapshot also includes the blue/green slot service, slot
configuration, deployment configuration and Nginx upstream file. Their archive
names are explicitly allowlisted. The Git deploy key and its systemd-protected
passphrase are excluded; issue a fresh read-only deploy key during recovery.

The production configuration contains credentials, so the archive must remain
encrypted. Source files are read into memory/stream buffers; no plaintext tar is
written on either computer. Media and config sources reject symlinks, hardlinks,
unexpected names and size changes. A failed run removes only its own incomplete
ciphertext. Completed backups are published without overwriting an existing file.

Default limits are 20,000 entries and 1 GiB of plaintext. Individual media is
limited to 15 MiB, configuration to at most 1 MiB and optional database dumps to
256 MiB. Exceeding a limit fails rather than producing an incomplete archive.

## Server installation

Install root-owned source scripts at:

- `/usr/local/lib/infirals/oracle-backup.py`
- `/usr/local/lib/infirals/oracle-backup-pull.py`
- `/usr/local/sbin/infirals-backup-run` from `oracle-backup-run.sh`
- `/etc/systemd/system/infirals-backup.service`
- `/etc/systemd/system/infirals-backup.timer`

Use the official Ubuntu `python3-cryptography` package. Store only the existing
RSA public recipient key at `/etc/infirals/backup-recipient.pub`; the private
recipient key stays off the VM. The existing Ed25519 SSH key cannot unwrap these
RSA-encrypted archives and is not the backup recipient.

Create `/var/backups/infirals` root-owned, mode `700`. Create deployment metadata
without secret values. It should identify the release commit/manifest, deployed
source directory, application service, production config path, private media
root, Node version and the fact that Auth/Database remain on Supabase. Do not
include environment-variable values or cookies in metadata.

After a successful manual snapshot and verification, enable the timer. The
prepared schedule runs daily around `02:00 IST` (with up to five minutes of
random delay), catches a missed schedule at next start, and keeps the seven
newest completed VM snapshots. The service uses a lock to prevent overlap.

```sh
sudo systemctl daemon-reload
sudo systemctl start infirals-backup.service
sudo systemctl enable --now infirals-backup.timer
systemctl list-timers infirals-backup.timer
sudo journalctl -u infirals-backup --since '1 day ago' --no-pager
```

The VM snapshots alone do not protect against losing the VM or account. The
off-VM pull below is a separate required step. A failed backup must be treated
as a failed job, not as proof that a current recovery copy exists.

## Ciphertext-only PC pull

Use the bundled Python runtime and schedule this command under the owner's
Windows account after logon and periodically while the PC is running:

```powershell
python scripts/hosting/oracle-backup-pull.py pull --folder output/oracle-migration-20261026/backups --keep 14
```

Use absolute paths in an installed task. `PYTHONPATH` is unnecessary for the pull
script because it uses Python's standard library only. It uses the existing
passphrase-protected Oracle SSH key through the already-unlocked SSH agent and
strict host verification. It never saves a new unencrypted SSH key or a plaintext
key passphrase. If the PC is off, disconnected or the SSH agent key is locked,
the pull fails; the VM keeps producing its own daily snapshots. After a reboot,
the owner may need to unlock the SSH key before off-VM pulls can resume.

The pull downloads only `.infbackup` ciphertext, checks the exact byte count,
format marker and SHA-256 against the server manifest, atomically publishes it
without overwriting earlier copies, and keeps the 14 newest local snapshots. It
fails when the newest server snapshot is more than 36 hours old or more than
five minutes in the future. Each stream is terminated after 120 seconds, so a
stalled connection cannot keep a scheduled task waiting indefinitely. It
does not claim to decrypt or authenticate GCM without the private recovery key.
Full verification is a separate restore drill. Record successful pull times and
check missed runs; this design does not create an alert channel.

## Portable private key: owner action

The previous RSA private key is protected by Windows CurrentUser DPAPI. To make
a portable encrypted copy, the owner runs this in a normal interactive local
terminal. The passphrase is entered twice there and must never be pasted in chat.

```powershell
python scripts/hosting/oracle-backup.py portable-key --source "$env:USERPROFILE/.ssh/infirals-oracle-migration-20261026" --dpapi "$env:USERPROFILE/.ssh/infirals-oracle-migration-20261026.dpapi" --output "$env:USERPROFILE/.ssh/infirals-oracle-backup-portable.pem" --verify-archive "C:/Users/onoto/.infirals-oracle-ops/backups/backup-YYYY-MM-DDTHHMMSSZ.infbackup"
```

The command requires 16 or more characters, decrypts the existing RSA key only in
memory, re-encrypts it as passphrase-protected PKCS#8, reloads that encrypted form
to verify the public identity, and refuses to overwrite a file. On Windows it
sets a current-user-only ACL before writing the encrypted bytes. Keep the new
passphrase in the owner's password manager, separately from the recovery package.
The new encrypted copy can recover both old RSA-wrapped media archives and new
version-2 archives. The recovery script detects the old `INFIRALS-MEDIA-1` format
and verifies its authenticated encryption; that older format has no embedded
per-file manifest. This command does not authorize a new key on the VM.

Replace the archive placeholder with the exact current encrypted server snapshot
from the installed OracleOps backups folder. `--verify-archive` authenticates that
snapshot with the newly reloaded portable key in memory before writing the key
file. It uses the same two local passphrase entries, makes no extra prompt and
extracts no plaintext. If verification fails, the new key file is not created;
existing key files are always refused and preserved. A successful report includes
`archiveVerifiedBeforeExport: true` and the archive's file/media counts. Without
this optional argument, the export verifies the key roundtrip only.

## Recovery package and drill

Prepare an ordinary private folder for the owner to copy to their chosen backup
destination. It should contain:

- A recent `.infbackup` snapshot and a matching separate encrypted DB snapshot.
- `infirals-oracle-backup-portable.pem`, encrypted with the owner's passphrase.
- The passphrase-protected SSH key and its public half, if needed for existing VM
  access. Copying these is an owner action; they are not committed to Git.
- This guide, the verified deployment/rollback instructions and the Python
  recovery script. Pin or record the tested Python/cryptography versions.
- Account recovery details stored separately by the owner. Scripts do not
  retrieve Oracle, Supabase, GitHub or domain account recovery codes.

Run `verify` against the saved ciphertext using the portable key, then extract
only to a new private directory for a deliberate restore drill. Existing target
directories are refused. Neither command restores to production or changes
hosted database records.

```powershell
python scripts/hosting/oracle-backup.py verify --archive backups/backup-YYYY-MM-DDTHHMMSSZ.infbackup --private-key "$env:USERPROFILE/.ssh/infirals-oracle-backup-portable.pem"
python scripts/hosting/oracle-backup.py extract --archive backups/backup-YYYY-MM-DDTHHMMSSZ.infbackup --private-key "$env:USERPROFILE/.ssh/infirals-oracle-backup-portable.pem" --destination private-restore-drill-new
```

Extraction writes plaintext and is therefore an explicit owner recovery action.
It first verifies the complete archive in memory, then makes a second pass into
the new directory. Remove the drill's plaintext according to the retention policy
after its hashes/configuration have been checked. The encrypted private key and
recent ciphertext are both required on another computer; DPAPI is not required
for the new portable copy. Do not declare portability tested until a saved archive
has actually been verified with that encrypted copy.

## Database coverage is separate

The daily server script does **not** dump the hosted Supabase database. A media
snapshot is not a database backup. `scripts/profile-p7-backup.mjs` is an existing
reference for TLS-verified, repeatable-read selected-schema dumps and isolated
restore verification, but its original `.p7bak` format wraps its key with Windows
DPAPI and is not portable merely by copying the file.

`oracle-backup-database.mjs` implements a selected-schema backup using the
existing configured project, TLS certificate verification and one consistent
read-only exported snapshot. It sends the bounded PostgreSQL custom-format dump
and recovery metadata through memory/stdout to the RSA-encrypted archive writer.
No plaintext dump is saved. `verify` restores into a fresh loopback-only test
database, compares every table's row count and fingerprint, and removes that
test database after success. A failed drill keeps its private test directory
for explicit investigation. No command restores to the hosted database.

Use the reviewed code's root separately from the checkout holding existing
credentials, tools and dependencies. For this installation, the explicit command
shape is:

```powershell
node C:/Users/onoto/.codex/worktrees/oracle-production/infiralsV5/scripts/hosting/oracle-backup-database.mjs daily --root C:/Users/onoto/.codex/worktrees/oracle-production/infiralsV5 --data-root S:/CoreProjects/infiralsV5 --dependencies-root S:/CoreProjects/infiralsV5 --backup-root C:/Users/onoto/.codex/worktrees/oracle-production/infiralsV5/output/oracle-migration-20261026/backups --python C:/Users/onoto/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe
```

Replace `daily` with `backup` for a new encrypted DB archive or `verify` to check
the latest one. `--archive` selects a particular encrypted DB archive for a drill.
`--data-root` supplies the existing `.env.local`, PostgreSQL tools and Python
cryptography package location. `--dependencies-root` supplies the existing `pg`
and `embedded-postgres` packages. Neither option copies source code from that
checkout. `--backup-root` selects the ciphertext/report destination. Use absolute
paths for these roots. A relative `MEMBER_PROFILE_DATABASE_CA_FILE` resolves
against `--data-root`, alongside its environment file. Use the owner's
interactive account in Task Scheduler. The daily job
attempts the independent DB backup even if the media pull fails, but reports the
whole job as failed until all required steps succeed. It retries a failed restore
drill on the next run; a previous successful drill is reused only when the exact
archive path and ciphertext hash still match. Never place `PGPASSWORD` in command
arguments or logs.

A DB archive is reused only on the same `Asia/Kolkata` calendar date and while
less than 23 hours old. A next-day `03:00 IST` run creates a new copy even after
a manual afternoon backup the previous day. Same-day logon runs can reuse their
verified copy. Invalid and future backup timestamps cannot skip a new backup.

The CLI exits with a nonzero status after a failed job or recovery drill, after
flushing its safe JSON report. A dependency's shutdown hook cannot turn a failed
scheduled task into a successful run.

A strict cross-database/media point-in-time recovery needs coordinated snapshot
boundaries or a brief upload pause. The default live media scan detects changed
source files but is not a transactional snapshot of Supabase. Supabase provider
configuration, external OAuth settings and account recovery are separate from a
selected-schema dump. State these limits in the final recovery record.

## Synthetic tests

```powershell
python tests/oracle-backup.test.py
node --test tests/oracle-backup-database.test.mjs
```

Tests use generated in-memory RSA keys and synthetic files only. They cover
streaming across chunk boundaries, complete encrypted restore, tamper rejection
before creating a destination, wrong recipients, source hardlinks, malicious tar
paths, ciphertext-only pull, bounded retention and optional database payloads.
