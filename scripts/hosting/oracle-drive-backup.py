"""Upload verified encrypted snapshots to a dedicated Google Drive root.

No synchronization/mirror, no Drive-wide cleanup, no plaintext uploads. Keeps at
most five verified snapshots per category, moving older managed files to Trash
only after current copies pass remote checksum and download verification.
"""
from contextlib import nullcontext
import configparser
from datetime import datetime, timezone
import fcntl
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys

BASE = Path('/etc/infirals/drive-backup')
STATE = Path('/var/lib/infirals-drive-backup')
REMOTE = 'infirals-drive:'
MARKER = '_infirals-backup-target.json'
KEEP = 5
APP_NAME = re.compile(r'backup-(\d{4}-\d{2}-\d{2}T\d{6}Z)\.infbackup')
WORLD_NAME = re.compile(r'world-(\d{8}T\d{6}Z)\.infbackup')
SOURCE_WORLD = re.compile(r'world-(\d{8}T\d{6}Z)\.tar\.gz')
WORLD_SOURCE = Path('/var/backups/infirals-minecraft')
CATEGORIES = {'supabase': (Path('/var/backups/infirals-supabase'), APP_NAME),
              'website': (Path('/var/backups/infirals'), APP_NAME),
              'minecraft': (STATE / 'minecraft', WORLD_NAME)}


def now():
    return datetime.now(timezone.utc).isoformat()


def atomic_json(path, data):
    temporary = path.with_suffix(path.suffix + '.pending')
    with open(temporary, 'w', encoding='utf8') as output:
        os.chmod(temporary, 0o600)
        json.dump(data, output, indent=2)
        output.flush()
        os.fsync(output.fileno())
    os.replace(temporary, path)


def safe_file(path, parent, limit):
    path, parent = Path(path), Path(parent)
    info = path.lstat()
    if (not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or
            path.resolve() != path.absolute() or path.parent != parent or
            not 0 < info.st_size <= limit):
        raise ValueError('BACKUP_FILE_UNSAFE')
    return info


def digests(path):
    sha, md5 = hashlib.sha256(), hashlib.md5(usedforsecurity=False)
    with open(path, 'rb') as source:
        while chunk := source.read(1024 * 1024):
            sha.update(chunk)
            md5.update(chunk)
    return {'sha256': sha.hexdigest(), 'md5': md5.hexdigest()}


def valid_name(category, name):
    match = CATEGORIES[category][1].fullmatch(name)
    if not match:
        return False
    try:
        datetime.strptime(match[1], '%Y%m%dT%H%M%SZ' if category == 'minecraft' else '%Y-%m-%dT%H%M%SZ')
        return True
    except ValueError:
        return False


def remote_inventory(category, rows):
    result, ids = {}, set()
    for row in rows:
        name = row.get('Name', '')
        hashes = row.get('Hashes', {})
        md5 = hashes.get('md5', hashes.get('MD5', '')) if isinstance(hashes, dict) else ''
        if (row.get('IsDir') or row.get('Path') != name or not valid_name(category, name)
                or name in result or not row.get('ID') or row['ID'] in ids
                or not isinstance(row.get('Size'), int) or row['Size'] <= 0
                or not isinstance(md5, str) or not re.fullmatch(r'[0-9a-fA-F]{32}', md5)
                or ('md5' in hashes and 'MD5' in hashes and hashes['md5'].lower() != hashes['MD5'].lower())):
            raise ValueError('REMOTE_BACKUP_LAYOUT_UNEXPECTED')
        ids.add(row['ID'])
        result[name] = {**row, 'Hashes': {'MD5': md5.lower()}}
    return result


def retention_candidates(category, inventory, verified, selected):
    if not selected or any(name not in inventory for name in selected):
        raise ValueError('CURRENT_UPLOAD_NOT_VERIFIED')
    for name, row in inventory.items():
        saved = verified.get(name)
        if (not saved or saved.get('id') != row['ID'] or saved.get('bytes') != row['Size'] or
                saved.get('md5') != row['Hashes']['MD5'].lower() or not saved.get('downloadVerifiedAt')):
            raise ValueError('REMOTE_UNVERIFIED_FILE_RETENTION_REFUSED')
    return sorted(inventory)[:-KEEP]


class Rclone:
    def __init__(self, config=BASE / 'rclone.conf'):
        self.config = config

    def command(self, *args):
        return ['/usr/bin/rclone', '--config', str(self.config), '--log-level', 'ERROR',
                '--retries', '3', '--low-level-retries', '5', '--contimeout', '30s',
                '--timeout', '2m', '--bwlimit', '12M', *map(str, args)]

    def run(self, *args, timeout=3600):
        try:
            result = subprocess.run(self.command(*args), capture_output=True, timeout=timeout)
            if result.returncode:
                raise ValueError('DRIVE_OPERATION_FAILED')
            return result.stdout
        except subprocess.TimeoutExpired:
            raise ValueError('DRIVE_OPERATION_TIMEOUT') from None

    def listing(self, category):
        return remote_inventory(category, json.loads(self.run('lsjson', REMOTE + category, '--hash')))

    def downloaded_hash(self, path, expected_bytes):
        process = subprocess.Popen(self.command('cat', REMOTE + path), stdout=subprocess.PIPE,
                                   stderr=subprocess.DEVNULL)
        digest, size = hashlib.sha256(), 0
        try:
            while chunk := process.stdout.read(1024 * 1024):
                size += len(chunk)
                if size > expected_bytes:
                    raise ValueError('DRIVE_DOWNLOAD_OVERSIZE')
                digest.update(chunk)
            if process.wait(timeout=30) or size != expected_bytes:
                raise ValueError('DRIVE_DOWNLOAD_FAILED')
            return digest.hexdigest()
        finally:
            if process.poll() is None:
                process.kill()
                process.wait()
            process.stdout.close()


def upload_category(category, files, remote, state, save):
    verified = state.setdefault(category, {})
    inventory = remote.listing(category)
    uploaded, downloaded = 0, 0
    selected = []
    for path in files:
        info = safe_file(path, CATEGORIES[category][0], 20 * 1024 ** 3 + 32 * 1024 ** 2)
        hashes = digests(path)
        after = path.stat()
        if (after.st_size, after.st_mtime_ns) != (info.st_size, info.st_mtime_ns):
            raise ValueError('BACKUP_SOURCE_CHANGED')
        name = path.name
        if not valid_name(category, name):
            raise ValueError('BACKUP_NAME_INVALID')
        selected.append(name)
        if name not in inventory:
            remote.run('copyto', path, REMOTE + category + '/' + name,
                       '--immutable', '--checksum', '--transfers', '1', '--checkers', '2')
            uploaded += 1
            inventory = remote.listing(category)
        row = inventory.get(name)
        if not row or row['Size'] != info.st_size or row['Hashes']['MD5'].lower() != hashes['md5']:
            raise ValueError('DRIVE_UPLOAD_CHECKSUM_MISMATCH')
        saved = verified.get(name)
        if (not saved or saved.get('id') != row['ID'] or saved.get('sha256') != hashes['sha256']
                or saved.get('md5') != hashes['md5'] or saved.get('bytes') != info.st_size):
            if remote.downloaded_hash(category + '/' + name, info.st_size) != hashes['sha256']:
                raise ValueError('DRIVE_DOWNLOADED_SHA256_MISMATCH')
            verified[name] = {**hashes, 'bytes': info.st_size, 'id': row['ID'],
                              'downloadVerifiedAt': now()}
            downloaded += 1
            save()
    inventory = remote.listing(category)
    candidates = retention_candidates(category, inventory, verified, selected)
    for name in candidates:
        # Re-list immediately before each recoverable deletion. Never target IDs
        # outside this exact managed category/name; refuse unknown state.
        current = remote.listing(category)
        allowed = retention_candidates(category, current, verified, selected)
        if name not in allowed:
            raise ValueError('REMOTE_RETENTION_CHANGED')
        remote.run('deletefile', REMOTE + category + '/' + name, '--drive-use-trash=true')
        if name in remote.listing(category):
            raise ValueError('DRIVE_RETENTION_NOT_APPLIED')
        verified.pop(name, None)
        save()
    final = remote.listing(category)
    if len(final) > KEEP:
        raise ValueError('DRIVE_RETENTION_INCOMPLETE')
    return {'uploaded': uploaded, 'downloadVerified': downloaded, 'retained': len(final),
            'trashed': len(candidates), 'latest': max(final) if final else None}


def validate_encrypted(path, recipient):
    with open(path, 'rb') as source:
        if source.read(20) != b'INFIRALS-RECOVERY-2\n':
            raise ValueError('PLAINTEXT_OR_UNKNOWN_BACKUP_REFUSED')
        size = int.from_bytes(source.read(4), 'big')
        if not 1 <= size <= 16384:
            raise ValueError('BACKUP_HEADER_INVALID')
        header = json.loads(source.read(size))
    if header.get('version') != 2 or header.get('recipientSha256') != recipient:
        raise ValueError('BACKUP_RECOVERY_KEY_MISMATCH')


def prune_minecraft_local(latest, remote, state):
    """Keep one encrypted recovery point only after Drive verifies this exact file."""
    folder = CATEGORIES['minecraft'][0]
    check_private(folder, True)
    check_private(WORLD_SOURCE, True)
    info = safe_file(latest, folder, 20 * 1024 ** 3 + 32 * 1024 ** 2)
    if not valid_name('minecraft', latest.name):
        raise ValueError('BACKUP_NAME_INVALID')
    hashes = digests(latest)
    row = remote.listing('minecraft').get(latest.name)
    saved = state.get('minecraft', {}).get(latest.name, {})
    if (not row or not saved.get('downloadVerifiedAt') or saved.get('id') != row['ID']
            or saved.get('bytes') != info.st_size or row['Size'] != info.st_size
            or saved.get('sha256') != hashes['sha256'] or saved.get('md5') != hashes['md5']
            or row['Hashes']['MD5'] != hashes['md5']):
        raise ValueError('MINECRAFT_LOCAL_RETENTION_UNVERIFIED')
    stamp = WORLD_NAME.fullmatch(latest.name)[1]
    candidates = []
    for parent, pattern in [(WORLD_SOURCE, SOURCE_WORLD), (folder, WORLD_NAME)]:
        for path in parent.iterdir():
            match = pattern.fullmatch(path.name)
            if not match or path == latest:
                continue
            checked = safe_file(path, parent, 20 * 1024 ** 3 + 32 * 1024 ** 2)
            if match[1] > stamp:
                raise ValueError('MINECRAFT_NEWER_LOCAL_BACKUP_PRESENT')
            candidates.append((path, checked))
    # Validate the whole plan before removing anything. The maintenance lock
    # excludes the stopped-world writer throughout selection, upload and cleanup.
    for path, before in candidates:
        after = path.lstat()
        if (after.st_ino, after.st_size, after.st_mtime_ns) != (before.st_ino, before.st_size, before.st_mtime_ns):
            raise ValueError('BACKUP_SOURCE_CHANGED')
    for path, _ in candidates:
        path.unlink()
    return {'removed': len(candidates), 'freedBytes': sum(info.st_size for _, info in candidates),
            'retained': latest.name, 'localCopies': 1}


def check_private(path, directory=False):
    info = path.lstat()
    good_type = stat.S_ISDIR(info.st_mode) if directory else stat.S_ISREG(info.st_mode)
    if not good_type or path.is_symlink() or info.st_uid != 0 or info.st_mode & 0o077:
        raise ValueError('PRIVATE_CONFIGURATION_PERMISSIONS_UNSAFE')


def read_marker(remote):
    # cat's --head bounds output without a global file filter. Older rclone
    # rejects --max-size when the source is one file rather than a directory.
    raw = remote.run('cat', REMOTE + MARKER, '--head', '16385')
    if len(raw) > 16384:
        raise ValueError('DRIVE_TARGET_MARKER_OVERSIZE')
    return json.loads(raw)


def main():
    if os.geteuid() != 0:
        raise ValueError('ROOT_REQUIRED')
    os.umask(0o077)
    check_private(BASE, True)
    check_private(BASE / 'rclone.conf')
    check_private(BASE / 'target.json')
    STATE.mkdir(mode=0o700, exist_ok=True)
    check_private(STATE, True)
    target = json.loads((BASE / 'target.json').read_text())
    config = configparser.ConfigParser(interpolation=None)
    config.read(BASE / 'rclone.conf')
    section = config['infirals-drive']
    if (section.get('type') != 'drive' or section.get('scope') != 'drive.file'
            or section.get('root_folder_id') != target.get('folderId')
            or not re.fullmatch(r'[A-Za-z0-9_-]{10,200}', target.get('folderId', ''))
            or target.get('account') != 'sblockgamer1@gmail.com'
            or not re.fullmatch(r'[0-9a-f-]{36}', target.get('installationId', ''))):
        raise ValueError('DRIVE_TARGET_CONFIGURATION_INVALID')
    remote = Rclone()
    marker = read_marker(remote)
    if marker != target:
        raise ValueError('DRIVE_TARGET_MARKER_MISMATCH')
    statepath = STATE / 'verified.json'
    state = json.loads(statepath.read_text()) if statepath.exists() else {}
    save = lambda: atomic_json(statepath, state)
    report = {'startedAt': now(), 'ok': False, 'keepPerCategory': KEEP,
              'retention': 'Drive Trash; no permanent deletion', 'categories': {}}
    atomic_json(STATE / 'last-run.json', report)
    try:
        for category in ['supabase', 'website', 'minecraft']:
            with (open('/run/lock/infirals-minecraft-maintenance.lock', 'a') if category == 'minecraft' else nullcontext()) as maintenance:
                if maintenance is not None:
                    fcntl.flock(maintenance, fcntl.LOCK_EX)
                folder, pattern = CATEGORIES[category]
                if category == 'minecraft':
                    folder.mkdir(mode=0o700, exist_ok=True)
                    check_private(folder, True)
                    worlds = sorted(p for p in WORLD_SOURCE.iterdir()
                                    if SOURCE_WORLD.fullmatch(p.name))
                    if worlds:
                        source = worlds[-1]
                        safe_file(source, source.parent, 20 * 1024 ** 3)
                        latest = folder / (source.name[:-7] + '.infbackup')
                        if not latest.exists():
                            result = subprocess.run(['/usr/bin/python3', str(Path(__file__).with_name('oracle-minecraft-recovery.py')),
                                                     'encrypt-latest', str(latest)], capture_output=True, timeout=3600)
                            if result.returncode:
                                raise ValueError('MINECRAFT_ENCRYPTION_FAILED')
                    else:
                        cached = sorted(p for p in folder.iterdir() if WORLD_NAME.fullmatch(p.name))
                        if not cached:
                            raise ValueError('MINECRAFT_BACKUP_MISSING')
                        latest = cached[-1]
                    files = [latest]
                else:
                    files = sorted(p for p in folder.iterdir() if pattern.fullmatch(p.name))[-KEEP:]
                if not files:
                    raise ValueError('BACKUP_SOURCE_MISSING')
                for path in files:
                    safe_file(path, folder, 20 * 1024 ** 3 + 32 * 1024 ** 2)
                    validate_encrypted(path, target['recipientSha256'])
                report['categories'][category] = upload_category(category, files, remote, state, save)
                if category == 'minecraft':
                    report['categories'][category]['localRetention'] = prune_minecraft_local(latest, remote, state)
                atomic_json(STATE / 'last-run.json', report)
        report.update(ok=True, completedAt=now())
        atomic_json(STATE / 'last-success.json', report)
        return report
    finally:
        report['finishedAt'] = now()
        atomic_json(STATE / 'last-run.json', report)


if __name__ == '__main__':
    try:
        with open('/run/lock/infirals-drive-backup.lock', 'w') as lock:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                print(json.dumps({'skipped': True, 'reason': 'RUN_ALREADY_ACTIVE'}))
                raise SystemExit(0)
            print(json.dumps(main()))
    except Exception as error:
        code = str(error) if re.fullmatch(r'[A-Z0-9_]+', str(error)) else 'DRIVE_BACKUP_FAILED'
        print(json.dumps({'ok': False, 'code': code, 'rawDetailsWithheld': True}), file=sys.stderr)
        raise SystemExit(1)
