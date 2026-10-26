#!/bin/sh
# Initial installation only. Does not enable the polling timer or fetch source.
set -eu
umask 077
source_dir=${1:?source directory required}
test -f "$source_dir/oracle-deploy.mjs"
test -f /srv/infirals/deploy-state.json
test ! -e /etc/infirals/deploy.json
test ! -e /etc/nginx/conf.d/infirals-upstream.conf
if ! getent passwd infirals-build >/dev/null; then
  useradd --system --user-group --home-dir /srv/infirals-build/home --shell /usr/sbin/nologin infirals-build
fi
test "$(id -Gn infirals-build)" = infirals-build
install -d -o root -g infirals-build -m 750 /srv/infirals-build /srv/infirals-build/releases
install -d -o infirals-build -g infirals-build -m 700 /srv/infirals-build/home
chown root:infirals /srv/infirals /srv/infirals/releases /srv/infirals/shared
chmod 750 /srv/infirals /srv/infirals/releases /srv/infirals/shared
chown root:root /etc/infirals
chmod 711 /etc/infirals
install -d -o root -g infirals -m 750 /etc/infirals/slots
install -d -o root -g root -m 700 /etc/infirals/git /etc/credstore.encrypted
for filename in oracle-deploy.mjs oracle-deploy-lib.mjs oracle-deploy-build.mjs oracle-deploy-slot.mjs oracle-deploy-access.mjs; do
  install -o root -g root -m 644 "$source_dir/$filename" "/usr/local/lib/infirals/$filename"
done
install -o root -g root -m 700 "$source_dir/oracle-deploy-askpass.mjs" /usr/local/lib/infirals/oracle-deploy-askpass.mjs
install -o root -g root -m 644 "$source_dir/infirals-slot@.service" /etc/systemd/system/infirals-slot@.service
install -o root -g root -m 644 "$source_dir/infirals-deploy.service" /etc/systemd/system/infirals-deploy.service
install -o root -g root -m 644 "$source_dir/infirals-deploy.timer" /etc/systemd/system/infirals-deploy.timer
install -o root -g root -m 640 "$source_dir/oracle-deploy.example.json" /etc/infirals/deploy.json
python3 - <<'PY'
import base64, grp, hashlib, json, os, secrets, subprocess
from pathlib import Path
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ed25519
config = json.loads(Path('/etc/infirals/production.json').read_text())
public = {key: value for key, value in config.items() if key.startswith('NEXT_PUBLIC_')}
if not public.get('NEXT_PUBLIC_SUPABASE_URL') or not (public.get('NEXT_PUBLIC_SUPABASE_ANON_KEY') or public.get('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY')):
 raise RuntimeError('PUBLIC_BUILD_CONFIGURATION_MISSING')
with open('/etc/infirals/build-public.json', 'x') as destination:
 json.dump(public, destination)
os.chown('/etc/infirals/build-public.json', 0, grp.getgrnam('infirals-build').gr_gid)
os.chmod('/etc/infirals/build-public.json', 0o640)
private_path = Path('/etc/infirals/git/id_ed25519')
credential_path = Path('/etc/credstore.encrypted/infirals-git-passphrase')
if private_path.exists() or credential_path.exists():
 raise RuntimeError('DEPLOY_IDENTITY_ALREADY_EXISTS')
password = secrets.token_urlsafe(48).encode('ascii')
key = ed25519.Ed25519PrivateKey.generate()
encoded = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.OpenSSH,
                            serialization.BestAvailableEncryption(password))
with open(private_path, 'xb') as destination:
 destination.write(encoded)
os.chmod(private_path, 0o600)
subprocess.run(['systemd-creds', 'setup'], check=True, stdout=subprocess.DEVNULL)
subprocess.run(['systemd-creds', 'encrypt', '--with-key=host', '--name=git-passphrase', '-', str(credential_path)],
               input=password, check=True, stdout=subprocess.DEVNULL)
os.chmod(credential_path, 0o600)
public_key = key.public_key().public_bytes(serialization.Encoding.OpenSSH, serialization.PublicFormat.OpenSSH)
Path('/etc/infirals/git/id_ed25519.pub').write_bytes(public_key + b' infirals-oracle-production-readonly-20261026\n')
os.chmod('/etc/infirals/git/id_ed25519.pub', 0o600)
# Official GitHub Ed25519 host key and fingerprint, verified against GitHub Docs.
github_key = 'AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl'
fingerprint = 'SHA256:' + base64.b64encode(hashlib.sha256(base64.b64decode(github_key)).digest()).decode().rstrip('=')
if fingerprint != 'SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU':
 raise RuntimeError('GITHUB_HOST_FINGERPRINT_MISMATCH')
Path('/etc/infirals/git/known_hosts').write_text('github.com ssh-ed25519 ' + github_key + '\n')
os.chmod('/etc/infirals/git/known_hosts', 0o600)
PY
# Keep old hashed assets available to newly deployed clients and open tabs.
test ! -e /srv/infirals/shared/next-static
cp -a /srv/infirals/releases/migration-20261026/.next/standalone/.next/static /srv/infirals/shared/next-static
chown -R root:infirals /srv/infirals/shared/next-static
chmod -R u=rwX,g=rX,o= /srv/infirals/shared/next-static
git init --bare /srv/infirals/repository.git >/dev/null
git --git-dir=/srv/infirals/repository.git remote add origin git@github.com:codeonoto/infiralsV5.git
chmod -R go-rwx /srv/infirals/repository.git
python3 - <<'PY'
from pathlib import Path
import os, subprocess
site = Path('/etc/nginx/sites-available/infirals')
upstream = Path('/etc/nginx/conf.d/infirals-upstream.conf')
before = site.read_text()
needle = 'proxy_pass http://127.0.0.1:3100;'
if before.count(needle) != 1:
 raise RuntimeError('NGINX_BASELINE_NOT_RECOGNIZED')
backup = Path('/etc/infirals/nginx-before-git-deploy.conf')
with backup.open('x') as destination:
 destination.write(before)
os.chmod(backup, 0o600)
upstream.write_text('upstream infirals_app { server 127.0.0.1:3100; keepalive 16; }\nmap $host $infirals_release { default "migration-20261026"; }\n')
os.chmod(upstream, 0o644)
after = before.replace(needle, 'proxy_pass http://infirals_app;\n        add_header X-Infirals-Release $infirals_release always;\n        add_header Strict-Transport-Security "max-age=63072000" always;')
# A location-level add_header replaces inherited headers, so retain HSTS here.
site.write_text(after)
try:
 subprocess.run(['/usr/sbin/nginx', '-t'], check=True)
 subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
except BaseException:
 site.write_text(before)
 upstream.unlink()
 subprocess.run(['/usr/sbin/nginx', '-t'], check=True)
 subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
 raise
PY
systemctl daemon-reload
if runuser -u infirals-build -- test -r /etc/infirals/production.json; then exit 1; fi
if runuser -u infirals-build -- test -r /srv/infirals/shared/profile-media; then exit 1; fi
runuser -u infirals-build -- test -r /etc/infirals/build-public.json
systemctl is-active infirals
echo 'DEPLOY_INSTALLED_TIMER_STILL_DISABLED'
