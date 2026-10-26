#!/bin/sh
# Owner-authorized install, supplied directory contains reviewed public scripts.
set -eu
umask 077
source_dir=${1:?source directory required}
test -f "$source_dir/oracle-backup.py"
test -f "$source_dir/backup-recipient.pub"
test -d /srv/infirals/releases/migration-20261026
install -d -o root -g root -m 755 /usr/local/lib/infirals
install -d -o root -g root -m 700 /var/backups/infirals
install -o root -g root -m 644 "$source_dir/oracle-backup.py" /usr/local/lib/infirals/oracle-backup.py
install -o root -g root -m 644 "$source_dir/oracle-backup-pull.py" /usr/local/lib/infirals/oracle-backup-pull.py
install -o root -g root -m 755 "$source_dir/oracle-backup-run.sh" /usr/local/sbin/infirals-backup-run
install -o root -g root -m 644 "$source_dir/oracle-backup.service" /etc/systemd/system/infirals-backup.service
install -o root -g root -m 644 "$source_dir/oracle-backup.timer" /etc/systemd/system/infirals-backup.timer
install -o root -g root -m 644 "$source_dir/backup-recipient.pub" /etc/infirals/backup-recipient.pub
python3 - <<'PY'
import json, os
from datetime import datetime, timezone
records = {
 '/etc/infirals/deployment.json': {
  'version': 1, 'release': 'migration-20261026',
  'source': 'verified Vercel file manifest plus approved Oracle disk/privacy/metrics overlays',
  'service': 'infirals', 'releaseDirectory': '/srv/infirals/releases/migration-20261026',
  'productionConfig': '/etc/infirals/production.json',
  'mediaRoot': '/srv/infirals/shared/profile-media',
  'databaseAndAuth': 'Supabase uvyolagblkpfmagfxskg', 'nodeVersion': 'v24.22.1',
  'recordedAt': datetime.now(timezone.utc).isoformat()},
 '/srv/infirals/deploy-state.json': {
  'activeSlot': 'blue', 'slots': {'blue': {'sha': 'migration-20261026',
   'release': '/srv/infirals/releases/migration-20261026', 'port': 3100, 'service': 'infirals'}},
  'previous': None, 'lastResult': 'migration-baseline'},
 '/srv/infirals/releases/migration-20261026/release.json': {
  'sha': 'migration-20261026', 'legacyMigrationBaseline': True}
}
for filename, value in records.items():
 if os.path.lexists(filename):
  raise RuntimeError('INITIAL_METADATA_ALREADY_EXISTS_REQUIRES_REVIEW')
 with open(filename, 'x', encoding='utf8') as destination:
  json.dump(value, destination, indent=2)
  destination.write('\n')
 os.chmod(filename, 0o640)
os.chown('/srv/infirals/releases/migration-20261026/release.json', 0,
         __import__('grp').getgrnam('infirals').gr_gid)
PY
systemctl daemon-reload
systemctl start infirals-backup.service
systemctl is-active infirals
python3 /usr/local/lib/infirals/oracle-backup-pull.py manifest --folder /var/backups/infirals
