"""Encrypted self-hosted Supabase snapshots and compatible recovery entry point.

Uses the existing off-server RSA recipient and authenticated recovery format.
Database and media snapshots remain independent, not point-in-time recovery.
Never prints dump bytes, role password hashes or configuration values.
"""
from datetime import datetime, timezone
import importlib.util
import io
import json
import os
import re
from pathlib import Path
import subprocess
import sys
import tarfile

spec = importlib.util.spec_from_file_location('infirals_recovery', Path(__file__).with_name('oracle-backup.py'))
recovery = importlib.util.module_from_spec(spec)
spec.loader.exec_module(recovery)

SUPABASE_ENTRIES = {
    'config/supabase.env': 1024 * 1024,
    'config/supabase-compose-base.yml': 1024 * 1024,
    'config/supabase-compose.yml': 1024 * 1024,
    'config/supabase-production.json': 1024 * 1024,
    'config/supabase-nginx.conf': 65536,
    'config/supabase-request-headers.conf': 65536,
    'config/supabase-templates.json': 4 * 1024 * 1024,
    'database/supabase.dump': 256 * 1024 * 1024,
    'database/supabase-roles.sql': 4 * 1024 * 1024,
    'database/supabase-aux.json': 4 * 1024 * 1024,
    'metadata/supabase.json': 4 * 1024 * 1024,
}
recovery.EXTRAS.update(SUPABASE_ENTRIES)
STORAGE = re.compile(r'^supabase-storage/stub/stub/(?:profile-media/' + recovery.UUID + '/' + recovery.UUID + r'\.webp|article-media/[a-f0-9]{64}\.(?:webp|png|jpeg|avif)|subject-logos/[A-Za-z0-9_-][A-Za-z0-9_.-]{0,79}/[A-Za-z0-9_-][A-Za-z0-9_.-]{0,199}|note-data/[A-Za-z0-9_-][A-Za-z0-9_.-]{0,199})/' + recovery.UUID + '$')
base_valid_name = recovery.valid_name
base_limit_for = recovery.limit_for
recovery.valid_name = lambda name: base_valid_name(name) or (isinstance(name, str) and bool(STORAGE.fullmatch(name)))
recovery.limit_for = lambda name: 15 * 1024 * 1024 if STORAGE.fullmatch(name) else base_limit_for(name)


def verify_snapshot(filename, private):
    result = recovery.verify_archive(filename, private)
    names = []
    database_valid = False
    with recovery.DecryptReader(filename, private) as stream:
        with tarfile.open(fileobj=io.BufferedReader(stream), mode='r|gz') as archive:
            for entry in archive:
                names.append(entry.name)
                if entry.name == 'database/supabase.dump':
                    database_valid = archive.extractfile(entry).read(5) == b'PGDMP'
        stream.finish()
    if not database_valid or 'config/supabase.env' not in names:
        raise ValueError('SUPABASE_RECOVERY_CONTENT_INCOMPLETE')
    return {**result, 'includesConfig': True, 'includesDatabase': True,
            'fullDatabaseDump': True, 'storageFiles': sum(bool(STORAGE.fullmatch(name)) for name in names)}


def docker_bytes(arguments, limit=256 * 1024 * 1024):
    result = subprocess.run(['docker', 'exec', 'supabase-db', *arguments], capture_output=True, timeout=180)
    if result.returncode or len(result.stdout) > limit:
        raise ValueError('SUPABASE_BACKUP_EXPORT_FAILED')
    return result.stdout


def consistent_dump():
    """Bind application fingerprints to the same exported snapshot as pg_dump."""
    tables = json.loads(docker_bytes(['psql', '-U', 'supabase_admin', '-d', 'postgres', '-XqAtc', "select jsonb_agg(schemaname||'.'||tablename order by schemaname,tablename) from pg_tables where schemaname in ('public','auth','storage','member_profile','esports_studio','content_feedback','article_room','supabase_migrations')"], 65536))
    queries = []
    for table in tables:
        if not re.fullmatch(r'[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*', table):
            raise ValueError('SUPABASE_TABLE_NAME_UNSAFE')
        schema, name = table.split('.')
        queries.append("select '" + table + "' name,count(*)::int rows,md5(coalesce(string_agg(md5(row_to_json(t)::text),'' order by md5(row_to_json(t)::text)),'')) fingerprint from \"" + schema + '"."' + name + '" t')
    session = subprocess.Popen(['docker', 'exec', '-i', 'supabase-db', 'psql', '-U', 'supabase_admin', '-d', 'postgres', '-XqAt', '-v', 'ON_ERROR_STOP=1'], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    try:
        session.stdin.write("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY; SET LOCAL idle_in_transaction_session_timeout='180s'; SET LOCAL timezone='UTC'; SELECT pg_export_snapshot();\n")
        session.stdin.flush()
        snapshot = session.stdout.readline().strip()
        if not re.fullmatch(r'[0-9A-Fa-f-]+', snapshot):
            raise ValueError('SUPABASE_EXPORT_SNAPSHOT_FAILED')
        session.stdin.write('select jsonb_agg(x) from (' + ' union all '.join(queries) + ') x;\n')
        session.stdin.flush()
        checks = json.loads(session.stdout.readline())
        dump = docker_bytes(['pg_dump', '-U', 'supabase_admin', '-d', 'postgres', '--format=custom', '--snapshot=' + snapshot])
        return dump, checks
    finally:
        try:
            session.communicate('ROLLBACK;\n', timeout=10)
        except (subprocess.TimeoutExpired, BrokenPipeError):
            session.kill()
            session.communicate()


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
    dump, checks = consistent_dump()
    if not dump.startswith(b'PGDMP'):
        raise ValueError('SUPABASE_BACKUP_DUMP_INVALID')
    roles = docker_bytes(['pg_dumpall', '-U', 'supabase_admin', '--roles-only'], SUPABASE_ENTRIES['database/supabase-roles.sql'])
    aux = docker_bytes(['psql', '-U', 'supabase_admin', '-d', 'postgres', '-XqAtc', "select json_build_object('jobs',coalesce((select json_agg(j) from (select jobname,schedule,command,database,username,active from cron.job) j),'[]'::json),'memberships',(select json_agg(m) from (select r.rolname as role,u.rolname as member,a.admin_option from pg_auth_members a join pg_roles r on r.oid=a.roleid join pg_roles u on u.oid=a.member) m));"], SUPABASE_ENTRIES['database/supabase-aux.json'])
    images = subprocess.run(['docker', 'compose', 'config', '--images'], cwd=stack, capture_output=True, check=True, timeout=30).stdout.decode().splitlines()
    revision = subprocess.run(['git', '-C', str(root / 'source'), 'rev-parse', 'HEAD'], capture_output=True, check=True, timeout=10).stdout.decode().strip()
    templates = [{'name': path.name, 'html': path.read_text()} for path in sorted((stack / 'volumes/templates').glob('*.html'))]
    timestamp = datetime.now(timezone.utc)
    metadata = {'createdAt': timestamp.isoformat(), 'sourceRevision': revision, 'images': images, 'databaseBytes': size, 'fullDatabaseDump': True, 'mediaSnapshotSeparate': True, 'checks': checks}
    extras = {
        'config/supabase.env': stack / '.env',
        'config/production.json': Path('/etc/infirals/production.json'),
        'config/supabase-compose-base.yml': stack / 'docker-compose.yml',
        'config/supabase-compose.yml': stack / 'docker-compose.infirals.yml',
        'config/supabase-production.json': Path('/etc/infirals/production-supabase.json'),
        'config/supabase-nginx.conf': Path('/etc/nginx/snippets/infirals-supabase.conf'),
        'config/supabase-request-headers.conf': Path('/etc/nginx/conf.d/infirals-request-headers.conf'),
    }
    storage_root = stack / 'volumes/storage'
    if storage_root.is_symlink() or storage_root.resolve() != storage_root:
        raise ValueError('SUPABASE_STORAGE_ROOT_UNSAFE')
    storage_files = 0
    for path in sorted(storage_root.rglob('*')):
        if path.is_symlink():
            raise ValueError('SUPABASE_STORAGE_SYMLINK_UNSAFE')
        if not path.is_file():
            continue
        relative = path.relative_to(storage_root).as_posix()
        if relative == '.gitkeep':
            continue
        name = 'supabase-storage/' + relative
        if not STORAGE.fullmatch(name):
            raise ValueError('SUPABASE_STORAGE_LAYOUT_UNREVIEWED')
        extras[name] = path
        storage_files += 1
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
    return {'ok': True, 'archive': str(filename), 'encrypted': True, 'fullDatabaseDump': True, 'storageFiles': storage_files, 'mediaSnapshotSeparate': True, 'files': result['files']}


if __name__ == '__main__':
    if sys.argv[1:2] == ['verify-snapshot-dpapi']:
        import argparse
        parser = argparse.ArgumentParser()
        parser.add_argument('action')
        parser.add_argument('--archive', required=True)
        parser.add_argument('--dpapi-source', required=True)
        parser.add_argument('--dpapi', required=True)
        args = parser.parse_args()
        try:
            print(json.dumps(verify_snapshot(args.archive, recovery.dpapi_private(args.dpapi_source, args.dpapi))))
        except Exception:
            print(json.dumps({'ok': False, 'code': 'SUPABASE_BACKUP_VERIFICATION_FAILED', 'rawDetailsWithheld': True}), file=sys.stderr)
            raise SystemExit(1)
    elif sys.argv[1:] == ['snapshot']:
        try:
            print(json.dumps(snapshot()))
        except Exception:
            print(json.dumps({'ok': False, 'code': 'SUPABASE_BACKUP_FAILED', 'rawDetailsWithheld': True}), file=sys.stderr)
            raise SystemExit(1)
    else:
        raise SystemExit(recovery.main())
