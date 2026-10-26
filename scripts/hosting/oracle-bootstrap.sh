#!/usr/bin/env bash
set -euo pipefail
# Run over an authenticated SSH session on the existing Ubuntu Oracle instance.
# Installs only Ubuntu repository packages; never changes OCI billing or DNS.
test "$(uname -m)" = aarch64
. /etc/os-release
test "$ID" = ubuntu
sudo -n true
sudo apt-get update
sudo env DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends nginx ca-certificates curl xz-utils
if ! id infirals >/dev/null 2>&1; then
  sudo useradd --system --home-dir /srv/infirals --shell /usr/sbin/nologin infirals
fi
sudo install -d -m 0750 -o infirals -g infirals /srv/infirals /srv/infirals/releases /srv/infirals/shared
sudo install -d -m 0700 -o infirals -g infirals /srv/infirals/shared/profile-media
sudo install -d -m 0700 -o root -g root /etc/infirals
printf 'Bootstrap complete; no app service, DNS change, or media transfer performed.\n'
df -h /
