"""Initialize one new dedicated Drive folder after owner OAuth authorization.

Never reuses/deletes an existing destination or prints OAuth credentials. Only
drive.file-scoped files created by this OAuth client are visible to the uploader.
"""
import configparser
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import uuid
import urllib.request

BASE = Path('/etc/infirals/drive-backup')
STATE = Path('/var/lib/infirals-drive-backup')


def main():
    if os.geteuid() != 0:
        raise ValueError('ROOT_REQUIRED')
    os.umask(0o077)
    if (BASE / 'target.json').exists():
        raise ValueError('DRIVE_ALREADY_INITIALIZED')
    config = configparser.ConfigParser(interpolation=None)
    config.read(BASE / 'rclone.conf')
    remote = config['infirals-drive']
    if remote.get('scope') != 'drive.file' or remote.get('type') != 'drive' or remote.get('root_folder_id'):
        raise ValueError('INITIAL_DRIVE_CONFIG_INVALID')
    token = json.loads(remote['token'])
    if not token.get('refresh_token'):
        raise ValueError('OFFLINE_GOOGLE_AUTH_REQUIRED')
    spec = importlib.util.spec_from_file_location('recovery', Path(__file__).with_name('oracle-backup.py'))
    recovery = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(recovery)
    recipient = recovery.fingerprint(recovery.load_public('/etc/infirals/backup-recipient.pub'))

    def run(*args):
        result = subprocess.run(['/usr/bin/rclone', '--config', str(BASE / 'rclone.conf'),
                                 '--log-level', 'ERROR', *args], capture_output=True, timeout=180)
        if result.returncode:
            raise ValueError('DRIVE_INITIALIZATION_OPERATION_FAILED')
        return result.stdout

    quota = json.loads(run('about', 'infirals-drive:', '--json'))
    # rclone may have refreshed its token during about. Confirm the real account
    # before creating any backup folder; never trust just a local label.
    refreshed = configparser.ConfigParser(interpolation=None)
    refreshed.read(BASE / 'rclone.conf')
    remote = refreshed['infirals-drive']
    token = json.loads(remote['token'])
    request = urllib.request.Request('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)',
                                     headers={'Authorization': 'Bearer ' + token['access_token']})
    with urllib.request.urlopen(request, timeout=30) as response:
        actual = json.load(response).get('user', {}).get('emailAddress', '').lower()
    if actual != 'sblockgamer1@gmail.com':
        raise ValueError('WRONG_GOOGLE_DRIVE_ACCOUNT')
    folder = 'INFIRALS-VPS-Backups-20261027'
    rows = json.loads(run('lsjson', 'infirals-drive:', '--dirs-only'))
    if any(x.get('Name') == folder for x in rows):
        raise ValueError('DESTINATION_FOLDER_ALREADY_EXISTS')
    run('mkdir', 'infirals-drive:' + folder)
    rows = json.loads(run('lsjson', 'infirals-drive:', '--dirs-only'))
    selected = [x for x in rows if x.get('Name') == folder and x.get('IsDir')]
    if len(selected) != 1 or not re.fullmatch(r'[A-Za-z0-9_-]{10,200}', selected[0].get('ID', '')):
        raise ValueError('DESTINATION_FOLDER_NOT_UNIQUE')
    target = {'account': 'sblockgamer1@gmail.com', 'folderId': selected[0]['ID'],
              'installationId': str(uuid.uuid4()), 'recipientSha256': recipient}
    remote['root_folder_id'] = target['folderId']
    temporary = BASE / 'rclone.conf.pending'
    with open(temporary, 'w') as output:
        os.chmod(temporary, 0o600)
        refreshed.write(output)
        output.flush()
        os.fsync(output.fileno())
    os.replace(temporary, BASE / 'rclone.conf')
    STATE.mkdir(mode=0o700, exist_ok=True)
    marker = STATE / 'target-marker.json'
    marker.write_text(json.dumps(target))
    marker.chmod(0o600)
    run('copyto', str(marker), 'infirals-drive:_infirals-backup-target.json', '--immutable')
    for category in ['supabase', 'website', 'minecraft']:
        run('mkdir', 'infirals-drive:' + category)
    if json.loads(run('cat', 'infirals-drive:_infirals-backup-target.json')) != target:
        raise ValueError('DRIVE_MARKER_VERIFICATION_FAILED')
    path = BASE / 'target.json'
    path.write_text(json.dumps(target, indent=2))
    path.chmod(0o600)
    print(json.dumps({'initialized': True, 'account': target['account'],
                      'folder': folder, 'folderUrl': 'https://drive.google.com/drive/folders/' + target['folderId'],
                      'quota': quota, 'scope': 'drive.file', 'keepPerCategory': 5}))


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        code = str(error) if re.fullmatch(r'[A-Z_]+', str(error)) else 'DRIVE_INITIALIZATION_FAILED'
        print(json.dumps({'ok': False, 'code': code, 'rawDetailsWithheld': True}), file=sys.stderr)
        raise SystemExit(1)
