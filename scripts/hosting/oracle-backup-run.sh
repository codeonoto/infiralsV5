#!/bin/sh
# Installed root-owned at /usr/local/sbin/infirals-backup-run.
set -eu
umask 077
exec 9>/run/lock/infirals-backup.lock
flock -n 9 || exit 0
backup_dir=/var/backups/infirals
test -d "$backup_dir"
test ! -L "$backup_dir"
stamp=$(date -u +%Y-%m-%dT%H%M%SZ)
set -- create \
  --media-root /srv/infirals/shared/profile-media \
  --public-key /etc/infirals/backup-recipient.pub \
  --output "$backup_dir/backup-$stamp.infbackup" \
  --include config/production.json=/etc/infirals/production.json \
  --include config/infirals.service=/etc/systemd/system/infirals.service \
  --include config/nginx.conf=/etc/nginx/sites-available/infirals \
  --include metadata/deployment.json=/etc/infirals/deployment.json \
  --include metadata/deploy-state.json=/srv/infirals/deploy-state.json
# Capture the installed blue/green controls when present. The legacy service
# snapshot remains usable before the first automatic deployment is installed.
for entry in \
  'config/nginx-upstream.conf=/etc/nginx/conf.d/infirals-upstream.conf' \
  'config/infirals-slot@.service=/etc/systemd/system/infirals-slot@.service' \
  'config/deploy.json=/etc/infirals/deploy.json' \
  'config/slot-blue.json=/etc/infirals/slots/blue.json' \
  'config/slot-green.json=/etc/infirals/slots/green.json'
do
  source=${entry#*=}
  if test -e "$source" || test -L "$source"; then set -- "$@" --include "$entry"; fi
done
/usr/bin/python3 /usr/local/lib/infirals/oracle-backup.py "$@"
# Retain the seven newest completed snapshots on this VM. Never follow links or
# enumerate elsewhere; incomplete/unknown files are not eligible for removal.
/usr/bin/python3 /usr/local/lib/infirals/oracle-backup-pull.py prune \
  --folder "$backup_dir" --keep 7
