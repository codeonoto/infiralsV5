"""Ciphertext-only pull and bounded retention for INFIRALS recovery snapshots.

The PC task uses its existing unlocked SSH agent. It fails visibly if the PC is
offline, the key is locked, or SSH cannot authenticate; it never stores a new
unencrypted login key. No server private key or plaintext data is downloaded.
"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import threading

NAME = re.compile(r'^backup-\d{4}-\d{2}-\d{2}T\d{6}Z\.infbackup$')
MAGIC = b'INFIRALS-RECOVERY-2\n'
MAX_FILE = 1024 * 1024 * 1024 + 32 * 1024 * 1024


def list_local(folder):
    folder = Path(folder).absolute()
    if not folder.is_dir() or folder.resolve() != folder:
        raise ValueError('BACKUP_DIRECTORY_UNSAFE')
    result = []
    for entry in folder.iterdir():
        if not NAME.fullmatch(entry.name):
            continue
        info = entry.lstat()
        if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or info.st_size > MAX_FILE:
            raise ValueError('BACKUP_FILE_UNSAFE')
        result.append(entry)
    return sorted(result, key=lambda path: path.name)


def prune(folder, keep):
    if not 2 <= keep <= 365:
        raise ValueError('BACKUP_RETENTION_INVALID')
    files = list_local(folder)
    removed = 0
    for entry in files[:-keep]:
        # Recheck exactly the verified path immediately before deletion.
        if entry.parent != Path(folder).absolute() or entry.resolve() != entry:
            raise ValueError('BACKUP_DELETE_PATH_UNSAFE')
        info = entry.lstat()
        if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
            raise ValueError('BACKUP_FILE_UNSAFE')
        entry.unlink()
        removed += 1
    return {'retained': min(len(files), keep), 'removed': removed}


def ssh_command(args):
    if not re.fullmatch(r'[a-z][a-z0-9_-]{0,31}@[a-zA-Z0-9.-]+', args.host):
        raise ValueError('SSH_TARGET_INVALID')
    return ['ssh', '-i', str(Path(args.identity)), '-o', 'IdentitiesOnly=yes',
            '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes',
            '-o', 'ConnectTimeout=15', args.host]


def require_recent(entries, now=None):
    newest = max(item['name'] for item in entries)
    created = datetime.strptime(newest, 'backup-%Y-%m-%dT%H%M%SZ.infbackup').replace(tzinfo=timezone.utc)
    age = ((now or datetime.now(timezone.utc)) - created).total_seconds()
    if age < -300 or age > 36 * 60 * 60:
        raise ValueError('REMOTE_BACKUP_STALE_OR_FUTURE')


def remote_manifest(ssh):
    # Fixed server-owned producer path, no caller-controlled shell expansion.
    result = subprocess.run(ssh + ['sudo -n /usr/bin/python3 /usr/local/lib/infirals/oracle-backup-pull.py manifest --folder /var/backups/infirals'],
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False, timeout=120)
    if result.returncode or len(result.stdout) > 256 * 1024:
        raise ValueError('REMOTE_BACKUP_LIST_FAILED')
    entries = json.loads(result.stdout)['files']
    if not isinstance(entries, list) or len(entries) > 365:
        raise ValueError('REMOTE_BACKUP_MANIFEST_INVALID')
    for item in entries:
        if not isinstance(item, dict) or not NAME.fullmatch(item.get('name', '')) or not isinstance(item.get('bytes'), int) or not len(MAGIC) < item['bytes'] <= MAX_FILE or not re.fullmatch(r'[0-9a-f]{64}', item.get('sha256', '')):
            raise ValueError('REMOTE_BACKUP_MANIFEST_INVALID')
    if len({item['name'] for item in entries}) != len(entries):
        raise ValueError('REMOTE_BACKUP_MANIFEST_INVALID')
    return entries


def digest_file(filename):
    digest = hashlib.sha256()
    with open(filename, 'rb') as source:
        while chunk := source.read(65536):
            digest.update(chunk)
    return digest.hexdigest()


def pull(args):
    folder = Path(args.folder).absolute()
    folder.mkdir(parents=True, exist_ok=True, mode=0o700)
    list_local(folder)
    ssh = ssh_command(args)
    entries = remote_manifest(ssh)
    if not entries:
        raise ValueError('NO_REMOTE_BACKUP')
    require_recent(entries)
    copied = 0
    verified = 0
    for item in entries:
        destination = folder / item['name']
        if destination.exists() or destination.is_symlink():
            info = destination.lstat()
            if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or info.st_size != item['bytes'] or digest_file(destination) != item['sha256']:
                raise ValueError('LOCAL_BACKUP_MISMATCH')
            verified += 1
            continue
        partial = folder / (item['name'] + '.partial')
        descriptor = os.open(partial, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        try:
            with os.fdopen(descriptor, 'wb') as destination_file:
                # item.name is strictly allowlisted above, making this fixed cat
                # target safe without exposing any server private path to a shell.
                process = subprocess.Popen(ssh + ['sudo -n cat /var/backups/infirals/' + item['name']],
                                           stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
                digest = hashlib.sha256()
                length = 0
                first = b''
                timeout = threading.Timer(120, process.kill)
                timeout.daemon = True
                timeout.start()
                try:
                    while chunk := process.stdout.read(65536):
                        if not first:
                            first = chunk[:len(MAGIC)]
                        length += len(chunk)
                        if length > item['bytes']:
                            raise ValueError('REMOTE_BACKUP_SIZE_MISMATCH')
                        digest.update(chunk)
                        destination_file.write(chunk)
                    status = process.wait(timeout=120)
                finally:
                    timeout.cancel()
                    if process.poll() is None:
                        process.kill()
                    process.stdout.close()
                if status or first != MAGIC or length != item['bytes'] or digest.hexdigest() != item['sha256']:
                    raise ValueError('PULLED_BACKUP_VERIFICATION_FAILED')
                destination_file.flush()
                os.fsync(destination_file.fileno())
            os.link(partial, destination)
            partial.unlink()
            copied += 1
        except BaseException:
            partial.unlink(missing_ok=True)
            raise
    retention = prune(folder, args.keep)
    return {'checkedAt': datetime.now(timezone.utc).isoformat(), 'ciphertextOnly': True,
            'copied': copied, 'existingHashesVerified': verified, 'remoteSnapshots': len(entries), **retention}


def manifest(folder):
    files = []
    for entry in list_local(folder):
        with open(entry, 'rb') as source:
            if source.read(len(MAGIC)) != MAGIC:
                raise ValueError('BACKUP_MAGIC_INVALID')
        files.append({'name': entry.name, 'bytes': entry.stat().st_size, 'sha256': digest_file(entry)})
    return {'files': files}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='action', required=True)
    for mode in ['manifest', 'prune', 'pull']:
        command = commands.add_parser(mode)
        command.add_argument('--folder', required=True)
        if mode in ['prune', 'pull']:
            command.add_argument('--keep', type=int, default=7 if mode == 'prune' else 14)
        if mode == 'pull':
            command.add_argument('--host', default='ubuntu@92.4.89.121')
            command.add_argument('--identity', default=str(Path.home() / '.ssh/infirals-oracle-20261025-secure'))
    args = parser.parse_args()
    try:
        result = manifest(args.folder) if args.action == 'manifest' else prune(args.folder, args.keep) if args.action == 'prune' else pull(args)
        print(json.dumps(result))
    except Exception as error:
        code = str(error) if re.fullmatch(r'[A-Z0-9_]+', str(error)) else 'BACKUP_PULL_FAILED'
        print(json.dumps({'ok': False, 'code': code, 'rawDetailsWithheld': True}), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
