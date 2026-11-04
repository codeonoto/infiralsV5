#!/usr/bin/python3
"""Stopped-world local snapshot. Private plaintext backup; excludes plugin keys."""
from datetime import datetime, timezone
import fcntl
import os
from pathlib import Path
import re
import shutil
import signal
import stat
import subprocess
import sys
import tarfile

ROOT = Path('/srv/minecraft')
DESTINATION = Path('/var/backups/infirals-minecraft')
NAME = re.compile(r'^world-\d{8}T\d{6}Z\.tar\.gz$')
RESTART_MARKER = Path('/run/infirals-minecraft-backup-restart')
MAX_SOURCE_BYTES = 10 * 1024 ** 3
FREE_RESERVE_BYTES = 10 * 1024 ** 3
CONTENTS = ['world', 'world_nether', 'world_the_end', 'server.properties',
            'whitelist.json', 'ops.json', 'banned-players.json', 'banned-ips.json']


def command(*args):
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL)


def regular_tree(source):
    info = source.lstat()
    if stat.S_ISREG(info.st_mode):
        if info.st_nlink != 1:
            raise ValueError('Backup source hardlink rejected')
        return info.st_size, 1
    elif not stat.S_ISDIR(info.st_mode):
        raise ValueError('Backup source link/special file rejected')
    if source.is_dir():
        size, entries = 0, 1
        for child in source.iterdir():
            child_size, child_entries = regular_tree(child)
            size += child_size
            entries += child_entries
            if size > MAX_SOURCE_BYTES:
                raise ValueError('World snapshot exceeds 10 GiB source limit')
        return size, entries


def restore_if_marked():
    if not RESTART_MARKER.exists():
        return
    info = RESTART_MARKER.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_uid != 0 or info.st_nlink != 1 or info.st_mode & 0o077:
        raise ValueError('Unsafe restart marker')
    command('systemctl', 'start', 'infirals-minecraft')
    RESTART_MARKER.unlink()


def main():
    if os.getuid() != 0:
        raise ValueError('Root backup manager required')
    if ROOT.resolve() != ROOT or not ROOT.is_dir():
        raise ValueError('Unexpected Minecraft root')
    DESTINATION.mkdir(mode=0o700, exist_ok=True)
    info = DESTINATION.lstat()
    if not stat.S_ISDIR(info.st_mode) or DESTINATION.resolve() != DESTINATION or info.st_uid != 0 or info.st_mode & 0o077:
        raise ValueError('Unsafe backup destination')
    with open('/run/lock/infirals-deploy.lock', 'w') as deploy_lock, open('/run/lock/infirals-minecraft-maintenance.lock', 'w') as lock:
        fcntl.flock(deploy_lock, fcntl.LOCK_EX)
        fcntl.flock(lock, fcntl.LOCK_EX)
        active = subprocess.run(['systemctl', 'is-active', '--quiet', 'infirals-minecraft']).returncode == 0
        archive = DESTINATION / ('world-' + datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ') + '.tar.gz')
        temporary = archive.with_suffix('.gz.partial')
        try:
            if active:
                with open(RESTART_MARKER, 'x') as marker:
                    os.chmod(RESTART_MARKER, 0o600)
                    marker.write('restart previous running service\n')
                command('systemctl', 'stop', 'infirals-minecraft')
            if subprocess.run(['systemctl', 'is-active', '--quiet', 'infirals-minecraft']).returncode == 0:
                raise ValueError('Server did not stop')
            selected = [ROOT / name for name in CONTENTS if (ROOT / name).exists()]
            if not (ROOT / 'world/level.dat').is_file():
                raise ValueError('World not initialized')
            source_bytes, source_entries = 0, 0
            for source in selected:
                size, entries = regular_tree(source)
                source_bytes += size
                source_entries += entries
                if source_bytes > MAX_SOURCE_BYTES:
                    raise ValueError('World snapshot exceeds 10 GiB source limit')
            # Budget for incompressible gzip content, tar/PAX headers and padding.
            # Refuse a new copy before writing rather than deleting old recovery
            # points to make space. The server restarts through finally on failure.
            worst_archive_bytes = source_bytes + source_bytes // 100 + source_entries * 8192 + 1024 * 1024
            if shutil.disk_usage(DESTINATION).free < worst_archive_bytes + FREE_RESERVE_BYTES:
                raise ValueError('World snapshot requires 10 GiB free reserve after estimated archive')
            with open(temporary, 'xb') as output:
                os.chmod(temporary, 0o600)
                with tarfile.open(fileobj=output, mode='w:gz', dereference=False) as bundle:
                    for source in selected:
                        bundle.add(source, arcname=source.name)
                output.flush()
                os.fsync(output.fileno())
            with tarfile.open(temporary, 'r:gz') as check:
                if 'world/level.dat' not in check.getnames():
                    raise ValueError('World archive verification failed')
            os.link(temporary, archive)
            temporary.unlink()
            # Drive upload/download verification owns retention. Never remove a
            # recovery point here, even after multiple off-site upload failures.
            print('World snapshot verified; local retention waits for verified Drive upload.')
        finally:
            if temporary.exists():
                temporary.unlink()
            if active:
                restore_if_marked()


if __name__ == '__main__':
    if sys.argv[1:] == ['restore-only']:
        if os.getuid() != 0:
            raise ValueError('Root recovery manager required')
        with open('/run/lock/infirals-deploy.lock', 'w') as deploy_lock, open('/run/lock/infirals-minecraft-maintenance.lock', 'w') as maintenance_lock:
            fcntl.flock(deploy_lock, fcntl.LOCK_EX)
            fcntl.flock(maintenance_lock, fcntl.LOCK_EX)
            restore_if_marked()
    elif sys.argv[1:]:
        raise SystemExit('Usage: backup.py [restore-only]')
    else:
        def interrupted(*_):
            raise InterruptedError('Backup interrupted; restore previously running service')
        signal.signal(signal.SIGTERM, interrupted)
        signal.signal(signal.SIGINT, interrupted)
        main()
