"""Read-only, bounded Oracle observations. Output contains no credentials or client IPs.

Runs as a local timer, writes an atomic sanitized snapshot for the admin reader.
It never starts, stops, deploys, alters permissions, or writes application data.
"""
import argparse
import gzip
from collections import Counter, defaultdict
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import shutil
import socket
import subprocess
import time
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

OUTPUT = Path('/var/lib/infirals-admin-observer/latest.json')
ROOT = Path('/srv/infirals')
SHA = re.compile(r'^[a-f0-9]{40}$')
SECRET = re.compile(r'(?i)(password|secret|authorization|cookie|api.?key|access.?token|refresh.?token|postgres(?:ql)?://|eyJ[A-Za-z0-9_-]{20})')


def run(args, timeout=7, limit=1024 * 1024):
    try:
        result = subprocess.run(args, capture_output=True, text=True, timeout=timeout)
        text = result.stdout + (result.stderr if args[:2] == ['docker', 'logs'] else '')
        return text[:limit] if result.returncode == 0 else ''
    except (OSError, subprocess.TimeoutExpired):
        return ''


def read_json(file, fallback=None):
    try:
        if file.stat().st_size > 3 * 1024 * 1024:
            return fallback
        return json.loads(file.read_text())
    except (OSError, ValueError):
        return fallback


def clean(value, limit=280):
    value = re.sub(r'\x1b\[[0-9;]*m', '', str(value))
    if SECRET.search(value):
        return '[Sensitive log fields omitted]'
    value = re.sub(r'\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b', '[email]', value)
    value = re.sub(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', '[address]', value)
    value = re.sub(r'([?&][\w.-]+=)[^\s&]+', r'\1[omitted]', value)
    value = re.sub(r'/u/[^\s/?]+', '/u/[member]', value)
    return value[:limit]


def iso(value):
    return datetime.fromtimestamp(value, timezone.utc).isoformat()


def journal(unit):
    rows = []
    for line in run(['journalctl', '-u', unit, '-n', '18', '--no-pager', '-o', 'json'], limit=180000).splitlines():
        try:
            item = json.loads(line)
            message = clean(item.get('MESSAGE', ''))
            if not message:
                continue
            rows.append({'at': iso(int(item.get('__REALTIME_TIMESTAMP', '0')) / 1e6), 'level': int(item.get('PRIORITY', 6)), 'message': message})
        except (ValueError, TypeError):
            continue
    return rows[-18:]


def service(name, label):
    data = dict(line.split('=', 1) for line in run(['systemctl', 'show', name, '-p', 'ActiveState', '-p', 'SubState', '-p', 'MemoryCurrent', '-p', 'CPUUsageNSec', '-p', 'ActiveEnterTimestampMonotonic', '-p', 'NRestarts']).splitlines() if '=' in line)
    uptime = float(Path('/proc/uptime').read_text().split()[0])
    def number(key):
        try:
            return int(data.get(key, ''))
        except ValueError:
            return None
    started = number('ActiveEnterTimestampMonotonic')
    return {'id': name, 'name': label, 'kind': 'service', 'state': data.get('ActiveState', 'unknown'), 'detail': data.get('SubState', ''), 'memoryBytes': number('MemoryCurrent'), 'cpuTotalNs': number('CPUUsageNSec'), 'uptime': max(0, uptime - started / 1e6) if started and data.get('ActiveState') == 'active' else None, 'restarts': number('NRestarts'), 'logs': journal(name)}


def byte_size(value):
    match = re.match(r'([\d.]+)\s*([KMGT]?i?B)', value)
    if not match:
        return None
    units = {'B': 1, 'kB': 1000, 'KB': 1000, 'MB': 1000**2, 'GB': 1000**3, 'KiB': 1024, 'MiB': 1024**2, 'GiB': 1024**3, 'TiB': 1024**4}
    return round(float(match[1]) * units.get(match[2], 1))


def application_probes(services, slot):
    website = next((s for s in services if s['name'] == 'Website'), None)
    if website and website['state'] == 'active':
        try:
            port = 3100 if slot == 'blue' else 3101
            with urlopen(Request('http://127.0.0.1:' + str(port) + '/', method='HEAD'), timeout=2) as response:
                website['detail'] = 'HTTP ' + str(response.status) if response.status < 400 else 'unhealthy'
        except (OSError, ValueError):
            website['detail'] = 'unhealthy'
    minecraft = next((s for s in services if s['name'] == 'Minecraft'), None)
    if minecraft and minecraft['state'] == 'active':
        try:
            with socket.create_connection(('127.0.0.1', 25565), timeout=2):
                minecraft['detail'] = 'listening'
        except OSError:
            minecraft['detail'] = 'unhealthy'


def containers():
    allowed = {'supabase-db': 'Database', 'supabase-storage': 'Storage API', 'supabase-auth': 'Authentication', 'supabase-rest': 'Database API', 'supabase-pooler': 'Connection pool', 'supabase-envoy': 'API gateway', 'realtime-dev.supabase-realtime': 'Realtime', 'supabase-imgproxy': 'Image processing'}
    stats = {}
    raw = run(['docker', 'stats', '--no-stream', '--format', '{{json .}}'], timeout=10)
    for line in raw.splitlines():
        try:
            item = json.loads(line)
            if item['Name'] in allowed:
                stats[item['Name']] = item
        except (ValueError, KeyError):
            continue
    result = []
    for name, label in allowed.items():
        info = run(['docker', 'inspect', '--format', '{{json .State}}', name], limit=4000)
        try:
            state = json.loads(info)
        except ValueError:
            state = {}
        stat = stats.get(name, {})
        started = state.get('StartedAt', '')
        try:
            age = max(0, time.time() - datetime.fromisoformat(started[:26].replace('Z', '+00:00')).replace(tzinfo=timezone.utc).timestamp()) if state.get('Running') else None
        except ValueError:
            age = None
        logs = [container_log(line) for line in run(['docker', 'logs', '--tail', '12', '--timestamps', name], limit=18000).splitlines() if line.strip()]
        result.append({'id': name, 'name': label, 'kind': 'container', 'state': 'active' if state.get('Running') else state.get('Status', 'unknown'), 'detail': state.get('Health', {}).get('Status', state.get('Status', '')), 'memoryBytes': byte_size(stat.get('MemUsage', '').split('/')[0]), 'cpuPercent': float(stat.get('CPUPerc', '0%').rstrip('%') or 0), 'uptime': age, 'restarts': None, 'logs': logs})
    return result


def container_log(line):
    stamp, _, message = line.partition(' ')
    try:
        at = datetime.fromisoformat(stamp.replace('Z', '+00:00')).isoformat()
    except ValueError:
        at, message = '', line
    return {'at': at, 'level': 6, 'message': clean(message)}


def releases(state):
    slots = state.get('slots', {})
    history = []
    files = sorted((ROOT / 'releases').glob('*/release.json'), key=lambda p: p.stat().st_mtime, reverse=True)[:16]
    for file in files:
        row = read_json(file, {})
        sha = row.get('sha', '')
        if not SHA.fullmatch(sha):
            continue
        slot = next((key for key, value in slots.items() if value.get('sha') == sha), None)
        history.append({'sha': sha, 'createdAt': row.get('createdAt'), 'slot': slot, 'state': 'active' if slot == state.get('activeSlot') else 'rollback' if slot else 'retained'})
    mirror = str(ROOT / 'repository.git')
    refs = run(['git', '--git-dir=' + mirror, 'for-each-ref', '--format=%(refname:short)%09%(objectname)%09%(committerdate:iso-strict)%09%(subject)', 'refs/heads', 'refs/remotes'], limit=30000)
    branches = []
    for line in refs.splitlines()[:30]:
        fields = line.split('\t', 3)
        if len(fields) == 4 and SHA.fullmatch(fields[1]):
            branches.append({'name': clean(fields[0], 100), 'sha': fields[1], 'at': fields[2], 'subject': clean(fields[3], 160)})
    commits = []
    for line in run(['git', '--git-dir=' + mirror, 'log', '--all', '-30', '--format=%H%x09%P%x09%cI%x09%s'], limit=30000).splitlines():
        fields = line.split('\t', 3)
        if len(fields) == 4 and SHA.fullmatch(fields[0]):
            commits.append({'sha': fields[0], 'parents': fields[1].split(), 'at': fields[2], 'subject': clean(fields[3], 160)})
    config = read_json(Path('/etc/infirals/deploy.json'), {})
    return {'activeSlot': state.get('activeSlot'), 'sha': slots.get(state.get('activeSlot'), {}).get('sha'), 'branch': config.get('branch'), 'changedAt': state.get('changedAt'), 'lastResult': state.get('lastResult'), 'failedSha': state.get('failedSha'), 'releases': history, 'branches': branches, 'commits': commits}


def traffic(now):
    pattern = re.compile(r'^(\S+) .*?\[([^\]]+)\] "([A-Z]+) ([^ ]+) [^"]+" (\d{3}) (\d+|-) "([^\"]*)" "([^\"]*)"')
    today = ((now + 19800) // 86400) * 86400 - 19800
    cutoffs = {'day': now - 86400, 'hour': now - 3600, 'today': today, 'week': now - 7 * 86400}
    groups = {key: {'paths': Counter(), 'serverErrors': Counter(), 'statuses': Counter(), 'devices': Counter(), 'referrers': Counter(), 'buckets': defaultdict(int), 'clients': set(), 'requests': 0, 'bytesSent': 0} for key in cutoffs}
    oldest = now
    limited = False
    files = ['/var/log/nginx/access.log', '/var/log/nginx/access.log.1'] + ['/var/log/nginx/access.log.' + str(index) + '.gz' for index in range(2, 8)]
    for filename in files:
        try:
            opener = gzip.open if filename.endswith('.gz') else open
            with opener(filename, 'rb') as handle:
                if not filename.endswith('.gz'):
                    handle.seek(0, 2)
                    size = handle.tell()
                    handle.seek(max(0, size - 5 * 1024 * 1024))
                    if size > 5 * 1024 * 1024:
                        handle.readline()
                        limited = True
                data = handle.read(5 * 1024 * 1024 + 1)
                if len(data) > 5 * 1024 * 1024:
                    limited = True
                lines = data[:5 * 1024 * 1024].decode('utf8', errors='replace').splitlines()
        except (OSError, EOFError):
            continue
        for line in lines:
            row = pattern.match(line)
            if not row:
                continue
            ip, stamp, method, uri, status, length, referer, agent = row.groups()
            try:
                at = datetime.strptime(stamp, '%d/%b/%Y:%H:%M:%S %z').timestamp()
                path = urlsplit(uri).path[:180]
                host = urlsplit(referer).hostname
            except ValueError:
                continue
            if at < cutoffs['week'] or at > now:
                continue
            oldest = min(oldest, at)
            if path.startswith('/u/'):
                path = '/u/[member]'
            elif path.startswith('/api/'):
                path = '/api/' + path.split('/')[2]
            elif path.startswith('/_next/'):
                path = '/_next/*'
            elif path.startswith('/supabase/'):
                path = '/supabase/*'
            path = clean(path)
            top = path.split('/')[1]
            if top == 'api':
                section = path.split('/')[2] if path.count('/') > 1 else ''
                error_path = ('/api/' + section if section in {
                    'account', 'accounts', 'admin', 'content', 'content-feedback', 'creators',
                    'dev', 'esports', 'mcp', 'member-profile', 'notifications', 'profile-media',
                    'profile-music', 'profile-poster',
                } else '/api/*')
            elif top in {'_next', 'about', 'account', 'admin', 'auth', 'blog', 'creators',
                          'esports', 'guides', 'news', 'realms', 'store', 'supabase', 'u', 'xskills', 'xstudios'}:
                error_path = '/' + top
            else:
                error_path = '/' if path == '/' else '/*'
            device = 'Bot' if re.search('bot|crawler|spider|curl|wget', agent, re.I) else 'Mobile' if re.search('mobile|android|iphone', agent, re.I) else 'Desktop / other'
            for key, cutoff in cutoffs.items():
                if at < cutoff:
                    continue
                group = groups[key]
                group['requests'] += 1
                group['bytesSent'] += int(length) if length.isdigit() else 0
                group['statuses'][status[0] + 'xx'] += 1
                group['clients'].add(ip)
                group['paths'][path] += 1
                if status.startswith('5'):
                    group['serverErrors'][error_path] += 1
                group['devices'][device] += 1
                if host:
                    group['referrers'][clean(host, 90)] += 1
                step = 300 if key == 'hour' else 86400 if key == 'week' else 3600
                bucket = ((at + 19800) // step) * step - 19800
                group['buckets'][iso(bucket)] += 1
    def project(key):
        group = groups[key]
        start = max(cutoffs[key], oldest)
        return {'from': iso(start), 'to': iso(now), 'partial': limited or oldest > cutoffs[key] + 60, 'requests': group['requests'], 'uniqueClients': len(group['clients']), 'bytesSent': group['bytesSent'], 'statuses': dict(group['statuses']), 'paths': [{'path': k, 'requests': v} for k, v in group['paths'].most_common(12)], 'serverErrorPaths': [{'path': k, 'errors': v} for k, v in group['serverErrors'].most_common(12)], 'hourly': [{'at': k, 'requests': v} for k, v in sorted(group['buckets'].items())], 'devices': dict(group['devices']), 'referrers': [{'host': k, 'requests': v} for k, v in group['referrers'].most_common(6)], 'source': 'Nginx access logs', 'windowHours': round((now-cutoffs[key])/3600, 2)}
    result = project('day')
    result['windows'] = {key: project(key) for key in ['hour', 'today', 'week']}
    return result


def collect(previous=None):
    now = time.time()
    previous = previous or {}
    state = read_json(ROOT / 'deploy-state.json', {})
    slot = state.get('activeSlot', 'green')
    if slot not in ('blue', 'green'):
        slot = 'green'
    memory = {line.split(':')[0]: int(line.split()[1]) * 1024 for line in Path('/proc/meminfo').read_text().splitlines() if line.startswith(('MemTotal:', 'MemAvailable:', 'SwapTotal:', 'SwapFree:'))}
    disk = shutil.disk_usage('/')
    cpu = [int(v) for v in Path('/proc/stat').read_text().splitlines()[0].split()[1:9]]
    total, idle = sum(cpu), cpu[3] + cpu[4]
    old = previous.get('_cpu', {})
    delta = total - old.get('total', total)
    if delta <= 0:
        time.sleep(.15)
        second = [int(v) for v in Path('/proc/stat').read_text().splitlines()[0].split()[1:9]]
        old = {'total': total, 'idle': idle}
        total, idle = sum(second), second[3] + second[4]
        delta = total - old['total']
    cpu_percent = max(0, min(100, (1 - (idle - old.get('idle', idle)) / delta) * 100)) if delta > 0 else None
    host = {'memoryTotal': memory['MemTotal'], 'memoryUsed': memory['MemTotal'] - memory['MemAvailable'], 'diskTotal': disk.total, 'diskFree': disk.free, 'uptime': float(Path('/proc/uptime').read_text().split()[0]), 'load': os.getloadavg()[0], 'cores': os.cpu_count(), 'cpuPercent': cpu_percent, 'swapUsed': memory.get('SwapTotal', 0) - memory.get('SwapFree', 0)}
    units = [('infirals-slot@' + slot, 'Website'), ('nginx', 'Web proxy'), ('infirals-minecraft', 'Minecraft'), ('infirals-esports-media', 'Esports media'), ('oracle-csp-reports', 'Security reports')]
    services = [service(name, label) for name, label in units] + containers()
    application_probes(services, slot)
    try:
        elapsed = now - datetime.fromisoformat(previous.get('checkedAt', '')).timestamp()
    except ValueError:
        elapsed = 0
    old_services = {row['id']: row for row in previous.get('services', [])}
    for row in services:
        old_cpu = old_services.get(row['id'], {}).get('cpuTotalNs')
        if row['kind'] == 'service' and elapsed > 0 and old_cpu is not None and row['cpuTotalNs'] is not None:
            delta_cpu = row['cpuTotalNs'] - old_cpu
            if delta_cpu >= 0:
                row['cpuPercent'] = round(delta_cpu / 1e9 / elapsed * 100, 2)
    history = previous.get('history', [])[-89:] + [{'at': iso(now), 'cpu': cpu_percent, 'memory': round(host['memoryUsed'] / host['memoryTotal'] * 100, 1), 'load': host['load'], 'services': [{'id': row['id'], 'memoryBytes': row['memoryBytes'], 'cpuPercent': row.get('cpuPercent')} for row in services]}]
    backup = read_json(Path('/var/lib/infirals-ops-monitor/last-check.json'), {})
    alerts = [{'code': s['id'], 'message': s['name'] + ' is ' + ('unhealthy' if s['detail'] == 'unhealthy' else s['state']), 'critical': True} for s in services if s['state'] != 'active' or s['detail'] == 'unhealthy']
    if host['diskFree'] / host['diskTotal'] < .15:
        alerts.append({'code': 'disk', 'message': 'Root disk has less than 15% free space.', 'critical': True})
    if host['memoryUsed'] / host['memoryTotal'] > .9:
        alerts.append({'code': 'memory', 'message': 'Host memory usage is above 90%.', 'critical': False})
    media = {'files': 0, 'bytes': 0}
    root = ROOT / 'shared/profile-media'
    if root.exists():
        for file in root.glob('*/*.webp'):
            if media['files'] >= 10000:
                break
            if file.is_file() and not file.is_symlink():
                media['files'] += 1
                media['bytes'] += file.stat().st_size
    backup_issues = [{'code': clean(item.get('code', '')), 'message': clean(item.get('message', ''))} for item in backup.get('issues', []) if isinstance(item, dict)][:30]
    return {'version': 1, 'checkedAt': iso(now), 'host': host, 'services': services, 'history': history, 'deployment': releases(state), 'traffic': previous['traffic'] if previous.get('traffic') and now - datetime.fromisoformat(previous['traffic']['to']).timestamp() < 60 and 'windows' in previous['traffic'] else traffic(now), 'alerts': alerts, 'backupCheck': {'checkedAt': backup.get('checkedAt'), 'status': 'warning' if backup_issues else 'ok' if backup.get('checkedAt') else None, 'issues': backup_issues}, 'media': media, '_cpu': {'total': total, 'idle': idle}}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--stdout', action='store_true')
    args = parser.parse_args()
    value = collect(read_json(OUTPUT, {}))
    if args.stdout:
        print(json.dumps(value))
    else:
        OUTPUT.parent.mkdir(mode=0o750, parents=True, exist_ok=True)
        temporary = OUTPUT.with_suffix('.pending')
        temporary.write_text(json.dumps(value))
        os.chmod(temporary, 0o640)
        os.replace(temporary, OUTPUT)


if __name__ == '__main__':
    main()
