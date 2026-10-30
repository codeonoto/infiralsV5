"""Encrypt a completed world archive with the existing off-server recovery key.

The recovered file is a stopped-world tar.gz; inspect it before extracting it
into a fresh Minecraft directory. This wrapper does not touch the live world.
"""
import importlib.util
import json
import os
from pathlib import Path
import re
import shutil
import sys
import tarfile

spec = importlib.util.spec_from_file_location('minecraft_recovery', Path(__file__).with_name('oracle-backup.py'))
recovery = importlib.util.module_from_spec(spec)
spec.loader.exec_module(recovery)
recovery.MAX_TOTAL = 20 * 1024 ** 3
recovery.EXTRAS['minecraft/world.tar.gz'] = recovery.MAX_TOTAL


def encrypt_world(source, output, public_key='/etc/infirals/backup-recipient.pub'):
    source, output = Path(source).absolute(), Path(output).absolute()
    with_source, info = recovery.checked_open(source)
    with with_source:
        if not 0 < info.st_size <= recovery.MAX_TOTAL:
            raise ValueError('MINECRAFT_ARCHIVE_SIZE_INVALID')
    # Check only headers, with bounded member count, and stream the known archive.
    # We never unpack world files during backup encryption.
    with tarfile.open(source, 'r:gz') as archive:
        count = 0
        initialized = False
        for member in archive:
            count += 1
            if count > 200000 or member.issym() or member.islnk() or not (member.isfile() or member.isdir()):
                raise ValueError('MINECRAFT_ARCHIVE_ENTRY_UNSAFE')
            path = recovery.PurePosixPath(member.name)
            if path.is_absolute() or '..' in path.parts or '\\' in member.name:
                raise ValueError('MINECRAFT_ARCHIVE_PATH_UNSAFE')
            initialized |= member.isfile() and member.name == 'world/level.dat'
        if not initialized:
            raise ValueError('MINECRAFT_WORLD_MISSING')
    if shutil.disk_usage(output.parent).free < info.st_size + 10 * 1024 ** 3:
        raise ValueError('MINECRAFT_ENCRYPTION_FREE_SPACE_REQUIRED')
    return recovery.create_archive(None, recovery.load_public(public_key), output,
                                   {'minecraft/world.tar.gz': source})


if __name__ == '__main__':
    if sys.argv[1:2] == ['encrypt-latest'] and len(sys.argv) == 3:
        try:
            if os.geteuid() != 0:
                raise ValueError('ROOT_REQUIRED')
            folder = Path('/var/backups/infirals-minecraft')
            files = sorted(p for p in folder.iterdir() if re.fullmatch(r'world-\d{8}T\d{6}Z\.tar\.gz', p.name))
            if not files:
                raise ValueError('MINECRAFT_BACKUP_MISSING')
            print(json.dumps(encrypt_world(files[-1], sys.argv[2])))
        except Exception as error:
            code = str(error) if re.fullmatch(r'[A-Z_]+', str(error)) else 'MINECRAFT_ENCRYPTION_FAILED'
            print(json.dumps({'ok': False, 'code': code, 'rawDetailsWithheld': True}), file=sys.stderr)
            raise SystemExit(1)
    else:
        raise SystemExit(recovery.main())
