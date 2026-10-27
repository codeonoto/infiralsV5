"""Encrypted self-hosted Supabase snapshots and compatible recovery entry point.

Uses the existing off-server RSA recipient and authenticated recovery format.
Database and media snapshots remain independent, not point-in-time recovery.
Never prints dump bytes, role password hashes or configuration values.
"""
from datetime import datetime, timezone
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys

spec = importlib.util.spec_from_file_location('infirals_recovery', Path(__file__).with_name('oracle-backup.py'))
recovery = importlib.util.module_from_spec(spec)
spec.loader.exec_module(recovery)

SUPABASE_ENTRIES = {
    'config/supabase.env': 1024 * 1024,
    'config/supabase-compose-base.yml': 1024 * 1024,
    'config/supabase-compose.yml': 1024 * 1024,
    'config/supabase-production.json': 1024 * 1024,
    'config/supabase-nginx.conf': 65536,
    'config/supabase-templates.json': 4 * 1024 * 1024,
    'database/supabase.dump': 256 * 1024 * 1024,
    'database/supabase-roles.sql': 4 * 1024 * 1024,
    'database/supabase-aux.json': 4 * 1024 * 1024,
    'metadata/supabase.json': 4 * 1024 * 1024,
}
recovery.EXTRAS.update(SUPABASE_ENTRIES)


def docker_bytes(arguments, limit=256 * 1024 * 1024):
    result = subprocess.run(['docker', 'exec', 'supabase-db', *arguments], capture_output=True, timeout=180)
    if result.returncode or len(result.stdout) > limit:
        raise ValueError('SUPABASE_BACKUP_EXPORT_FAILED')
    return result.stdout


def snapshot():
    if os.name != 'posix' or os.geteuid() != 0:
        raise ValueError('SUPABASE_BACKUP_REQUIRES_ROOT')
    os.umask(0o077)
    root = Path('/srv/infirals-supabase')
    stack = root / 'stack'
    destination = Path('/var/backups/infirals-supabase')
    destination.mkdir(mode=0o700, exist_ok=True)
    if destination.is_symlink() or destination.resolve() != destination:
        raise ValueError('SUPABASE_BACKUP_DIRECTORY_UNSAFE')
    size = int(docker_bytes(['psql', '-U', 'supabase_admin', '-d', 'postgres', '-XqAtc', 'select pg_database_size(current_database())'], 1024))
    if size > SUPABASE_ENTRIES['database/supabase.dump']:
        raise ValueError('SUPABASE_BACKUP_DATABASE_TOO_LARGE')
    dump = docker_bytes(['pg_dump', '-U', 'supabase_admin', '-d', 'postgres', '--format=custom'])
    if not dump.startswith(b'PGDMP'):
        raise ValueError('SUPABASE_BACKUP_DUMP_INVALID')
    roles = docker_bytes(['pg_dumpall', '-U', 'supabase_admin', '--roles-only'], SUPABASE_ENTRIES['database/supabase-roles.sql'])
    aux = docker_bytes(['psql', '-U', 'supabase_admin', '-d', 'postgres', '-XqAtc', "select json_build_object('jobs',coalesce((select json_agg(j) from (select jobname,schedule,command,database,username,active from cron.job) j),'[]'::json),'memberships',(select json_agg(m) from (select r.rolname as role,u.rolname as member,a.admin_option from pg_auth_members a join pg_roles r on r.oid=a.roleid join pg_roles u on u.oid=a.member) m));"], SUPABASE_ENTRIES['database/supabase-aux.json'])
    images = subprocess.run(['docker', 'compose', 'config', '--images'], cwd=stack, capture_output=True, check=True, timeout=30).stdout.decode().splitlines()
    revision = subprocess.run(['git', '-C', str(root / 'source'), 'rev-parse', 'HEAD'], capture_output=True, check=True, timeout=10).stdout.decode().strip()
    templates = [{'name': path.name, 'html': path.read_text()} for path in sorted((stack / 'volumes/templates').glob('*.html'))]
    timestamp = datetime.now(timezone.utc)
    metadata = {'createdAt': timestamp.isoformat(), 'sourceRevision': revision, 'images': images, 'databaseBytes': size, 'fullDatabaseDump': True, 'mediaSnapshotSeparate': True}
    extras = {
        'config/supabase.env': stack / '.env',
        'config/supabase-compose-base.yml': stack / 'docker-compose.yml',
        'config/supabase-compose.yml': stack / 'docker-compose.infirals.yml',
        'config/supabase-production.json': Path('/etc/infirals/production-supabase.json'),
        'config/supabase-nginx.conf': Path('/etc/nginx/snippets/infirals-supabase.conf'),
    }
    payloads = {'database/supabase.dump': dump, 'database/supabase-roles.sql': roles, 'database/supabase-aux.json': aux, 'metadata/supabase.json': json.dumps(metadata).encode(), 'config/supabase-templates.json': json.dumps(templates).encode()}
    filename = destination / ('backup-' + timestamp.strftime('%Y-%m-%dT%H%M%SZ') + '.infbackup')
    result = recovery.create_archive(None, recovery.load_public('/etc/infirals/backup-recipient.pub'), filename, extras, payloads)
    # Retention is limited to regular, singly-linked files with the exact format.
    previous = sorted(path for path in destination.iterdir() if recovery.re.fullmatch(r'backup-\d{4}-\d{2}-\d{2}T\d{6}Z\.infbackup', path.name))
    for path in previous[:-14]:
        info = path.lstat()
        if path.is_symlink() or not path.is_file() or info.st_nlink != 1 or path.resolve().parent != destination:
            raise ValueError('SUPABASE_BACKUP_RETENTION_UNSAFE')
        path.unlink()
    return {'ok': True, 'archive': str(filename), 'encrypted': True, 'fullDatabaseDump': True, 'mediaSnapshotSeparate': True, 'files': result['files']}


if __name__ == '__main__':
    if sys.argv[1:] == ['snapshot']:
        try:
            print(json.dumps(snapshot()))
        except Exception:
            print(json.dumps({'ok': False, 'code': 'SUPABASE_BACKUP_FAILED', 'rawDetailsWithheld': True}), file=sys.stderr)
            raise SystemExit(1)
    else:
        raise SystemExit(recovery.main())
