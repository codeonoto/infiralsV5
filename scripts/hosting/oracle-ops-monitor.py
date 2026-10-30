"""Bounded, read-only VPS checks with deduplicated operational email alerts.

No user rows, request bodies, raw service logs or credentials enter notifications.
This on-host monitor cannot report while the whole VPS or its network is down.
"""
import argparse
from datetime import datetime, timezone
import html
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import time
import urllib.request
import uuid

BASE = Path('/etc/infirals/ops-monitor')
STATE = Path('/var/lib/infirals-ops-monitor')
BACKUP_LIMITS = {'supabase': 8 * 3600, 'website': 30 * 3600, 'minecraft': 30 * 3600}
BACKUP_NAMES = {
    'supabase': re.compile(r'backup-(\d{4}-\d{2}-\d{2}T\d{6}Z)\.infbackup'),
    'website': re.compile(r'backup-(\d{4}-\d{2}-\d{2}T\d{6}Z)\.infbackup'),
    'minecraft': re.compile(r'world-(\d{8}T\d{6}Z)\.infbackup'),
}


def iso(timestamp):
    return datetime.fromtimestamp(timestamp, timezone.utc).isoformat()


def timestamp(value):
    return datetime.fromisoformat(value.replace('Z', '+00:00')).timestamp()


def atomic_json(path, value):
    temporary = path.with_suffix('.pending')
    with temporary.open('w', encoding='utf8') as output:
        os.chmod(temporary, 0o600)
        json.dump(value, output, indent=2)
        output.flush()
        os.fsync(output.fileno())
    os.replace(temporary, path)


def read_json(path):
    if path.stat().st_size > 1024 * 1024:
        raise ValueError('STATE_TOO_LARGE')
    return json.loads(path.read_text())


def run(args, timeout=12):
    result = subprocess.run(args, capture_output=True, timeout=timeout, text=True)
    if result.returncode or len(result.stdout) > 1024 * 1024:
        raise ValueError('CHECK_COMMAND_FAILED')
    return result.stdout


def unit(name):
    # systemctl show returns state even for inactive oneshot units.
    return dict(line.split('=', 1) for line in run([
        'systemctl', 'show', name, '-p', 'LoadState', '-p', 'ActiveState',
        '-p', 'Result', '-p', 'UnitFileState', '-p', 'ExecMainStatus',
    ]).splitlines() if '=' in line)


def collect(config, now):
    checks = []

    def issue(code, message, critical=False):
        checks.append({'code': code, 'message': message, 'critical': critical})

    deployment = read_json(Path('/srv/infirals/deploy-state.json'))
    slot = deployment.get('activeSlot')
    if slot not in {'blue', 'green'}:
        raise ValueError('DEPLOY_STATE_INVALID')
    services = ['nginx.service', 'docker.service', 'ssh.service',
                'infirals-slot@' + slot + '.service', 'infirals-minecraft.service',
                'infirals-esports-media.service', 'oracle-csp-reports.service']
    for name in services:
        state = unit(name)
        if state.get('LoadState') != 'loaded' or state.get('ActiveState') != 'active':
            issue('service/' + name, name + ' is not active.')
    for name in ['infirals-backup', 'infirals-supabase-backup',
                 'infirals-minecraft-backup', 'oracle-drive-backup']:
        timer = unit(name + '.timer')
        if timer.get('ActiveState') != 'active' or timer.get('UnitFileState') != 'enabled':
            issue('timer/' + name, name + '.timer is not active and enabled.')
        service = unit(name + '.service')
        if service.get('LoadState') != 'loaded':
            issue('backup-service/' + name, name + '.service is missing.')
        elif service.get('ActiveState') not in {'active', 'activating'} and (
                service.get('Result') not in {'success', ''} or service.get('ExecMainStatus') != '0'):
            issue('backup-service/' + name, name + '.service last run failed.')

    try:
        rows = [json.loads(line) for line in run(['docker', 'ps', '-a', '--format', '{{json .}}']).splitlines()]
        containers = {row['Names']: row for row in rows}
        for name in config['containers']:
            row = containers.get(name)
            if not row or row.get('State') != 'running':
                issue('container/' + name, name + ' is not running.')
            elif name not in config.get('healthOptional', []) and '(healthy)' not in row.get('Status', ''):
                issue('container/' + name, name + ' is not healthy.')
    except Exception:
        issue('container/engine-unavailable', 'Docker container health could not be read.')

    for name, path in [('home', '/'), ('auth', '/auth')]:
        try:
            status = run(['curl', '--silent', '--show-error', '--max-time', '12',
                          '--resolve', 'infirals.in:443:127.0.0.1', '--output', '/dev/null',
                          '--write-out', '%{http_code}', 'https://infirals.in' + path])
            if status != '200':
                issue('https/' + name, 'HTTPS ' + name + ' check returned ' + status + '.')
        except Exception:
            issue('https/' + name, 'HTTPS ' + name + ' check could not complete.')

    disk = shutil.disk_usage('/')
    used = 100 * disk.used / disk.total
    if used >= 85 or disk.free < 10 * 1024 ** 3:
        issue('resource/disk', 'Root disk is %.1f%% used; %.1f GiB free.' %
              (used, disk.free / 1024 ** 3), used >= 95 or disk.free < 2 * 1024 ** 3)
    inodes = os.statvfs('/')
    if inodes.f_files and inodes.f_favail / inodes.f_files < 0.1:
        issue('resource/inodes', 'Root filesystem has fewer than 10% free inodes.')
    memory = {}
    for line in Path('/proc/meminfo').read_text().splitlines():
        key, value = line.split(':', 1)
        memory[key] = int(value.strip().split()[0])
    available = memory['MemAvailable'] / memory['MemTotal']
    if available < 0.1:
        issue('resource/memory', 'Available RAM is %.1f%% (%.0f MiB).' %
              (100 * available, memory['MemAvailable'] / 1024), available < 0.05)
    load = os.getloadavg()[2]
    cpus = os.cpu_count() or 1
    if load > 2 * cpus:
        issue('resource/load', '15-minute load is %.2f across %d CPUs.' % (load, cpus))
    certificate = subprocess.run(['openssl', 'x509', '-checkend', str(21 * 86400), '-noout', '-in',
                                  '/etc/letsencrypt/live/infirals.in/cert.pem'], capture_output=True, timeout=10)
    if certificate.returncode not in {0, 1}:
        raise ValueError('CERTIFICATE_CHECK_FAILED')
    if certificate.returncode == 1:
        issue('tls/expiry', 'The HTTPS certificate expires within 21 days.')

    try:
        report = read_json(Path('/var/lib/infirals-drive-backup/last-success.json'))
        completed = timestamp(report['completedAt'])
        if report.get('ok') is not True or not -300 <= now - completed <= 135 * 60:
            issue('drive/uploader-age', 'No recent successful verified Drive run (limit: 135 minutes).')
        for category, limit in BACKUP_LIMITS.items():
            latest = report['categories'][category]['latest']
            match = BACKUP_NAMES[category].fullmatch(latest)
            if not match:
                raise ValueError('BACKUP_NAME_INVALID')
            date_format = '%Y%m%dT%H%M%SZ' if category == 'minecraft' else '%Y-%m-%dT%H%M%SZ'
            created = datetime.strptime(match[1], date_format).replace(tzinfo=timezone.utc).timestamp()
            age = now - created
            if not -300 <= age <= limit:
                issue('drive/snapshot-' + category,
                      'Newest verified %s Drive snapshot is %.1f hours old (limit: %d hours).' %
                      (category, age / 3600, limit // 3600))
    except Exception:
        issue('drive/verification-state', 'Verified Drive snapshot metadata is missing or invalid.')

    return {'checkedAt': iso(now), 'issues': checks,
            'metrics': {'diskUsedPercent': round(used, 1), 'diskFreeGiB': round(disk.free / 1024 ** 3, 1),
                        'availableRamPercent': round(100 * available, 1), 'load15': load,
                        'expectedContainers': len(config['containers']), 'activeSlot': slot}}


def advance(previous, report, now):
    old_incidents = previous.get('incidents', {})
    if now - previous.get('observedAt', now) > 15 * 60:
        old_incidents = {key: {**value, 'bad': 0, 'good': 0} for key, value in old_incidents.items()}
    raw = {item['code']: item for item in report['issues']}
    incidents = {}
    for code in old_incidents.keys() | raw.keys():
        old = old_incidents.get(code, {})
        if code in raw:
            bad = old.get('bad', 0) + 1
            active = old.get('active', False) or raw[code]['critical'] or bad >= 2
            incidents[code] = {**raw[code], 'bad': min(bad, 1000), 'good': 0, 'active': active}
        elif old.get('active') and old.get('good', 0) < 1:
            incidents[code] = {**old, 'bad': 0, 'good': 1}
    return {**previous, 'version': 1, 'observedAt': now, 'incidents': incidents}


def prepare_notification(state, now, test=False):
    if state.get('pending'):
        return state['pending']
    active = sorted(key for key, value in state['incidents'].items() if value['active'])
    notified = state.get('notifiedCodes', [])
    changed = active != notified
    repeat = bool(active) and now - state.get('lastSentAt', 0) >= 6 * 3600
    if not (test or changed or repeat):
        return None
    today = int(now // 86400)
    if state.get('mailDay') == today and state.get('mailCount', 0) >= 12:
        return None
    if test:
        title = 'VPS monitor test'
        lines = ['Alert delivery is configured.', 'Service, resource and verified-backup checks run every five minutes.',
                 'A full VPS or network outage needs a separate external monitor.']
    elif active:
        title = 'VPS alert: %d checks need attention' % len(active)
        lines = [state['incidents'][key]['message'] for key in active]
        if set(notified) - set(active):
            lines.append('Other previously reported checks have recovered.')
    else:
        title = 'VPS checks recovered'
        lines = ['All previously reported checks have recovered for two consecutive samples.']
    pending = {'id': str(uuid.uuid4()), 'title': title, 'lines': lines,
               'at': iso(now), 'codes': active, 'test': test}
    state['pending'] = pending
    return pending


def deliver(config, pending, secret, template):
    # Dynamic text comes only from fixed check descriptions and bounded numbers.
    rows = ''.join('<tr><td style="padding:10px 0;border-bottom:1px solid #ddd9c9;'
                   'font:14px/1.6 Arial,Helvetica,sans-serif;color:#171715">' +
                   html.escape(line[:400]) + '</td></tr>' for line in pending['lines'][:40])
    markup = template.replace('__INFIRALS_OPS_TITLE__', html.escape(pending['title']))
    markup = markup.replace('__INFIRALS_OPS_TIME__', html.escape(pending['at']))
    markup = markup.replace('__INFIRALS_OPS_CONTENT__', rows)
    body = {'from': config['sender'], 'to': [config['recipient']],
            'subject': '[INFIRALS VPS] ' + pending['title'], 'html': markup,
            'text': pending['title'] + '\nChecked: ' + pending['at'] + '\n\n' + '\n'.join(pending['lines'])}
    request = urllib.request.Request('https://api.resend.com/emails', data=json.dumps(body).encode(),
                                     headers={'Authorization': 'Bearer ' + secret, 'Content-Type': 'application/json',
                                              'Idempotency-Key': 'infirals-ops/' + pending['id'],
                                              'User-Agent': 'INFIRALS-VPS-Monitor/1.0'})
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            result = json.loads(response.read(16384))
        if not isinstance(result.get('id'), str):
            raise ValueError('SEND_RESULT_INVALID')
        return result['id']
    except Exception:
        raise ValueError('ALERT_SEND_FAILED') from None


def complete_notification(state, pending, now, message_id):
    day = int(now // 86400)
    state['mailCount'] = (state.get('mailCount', 0) if state.get('mailDay') == day else 0) + 1
    state['mailDay'] = day
    state['lastSentAt'] = now
    state['lastMessageId'] = message_id
    if not pending.get('test'):
        state['notifiedCodes'] = pending['codes']
    state.pop('pending', None)
    state.pop('lastSendFailedAt', None)


def main():
    import fcntl  # Linux-only locking; pure transition tests also run on Windows.
    parser = argparse.ArgumentParser()
    parser.add_argument('--check-only', action='store_true')
    parser.add_argument('--send-test', action='store_true')
    args = parser.parse_args()
    config = read_json(BASE / 'config.json')
    assert re.fullmatch(r'[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+', config['recipient'])
    now = time.time()
    try:
        report = collect(config, now)
    except Exception:
        report = {'checkedAt': iso(now), 'issues': [{'code': 'monitor/collection',
                  'message': 'One or more health checks could not be collected.', 'critical': False}], 'metrics': {}}
    if args.check_only:
        print(json.dumps(report))
        return
    STATE.mkdir(mode=0o700, exist_ok=True)
    with (STATE / 'monitor.lock').open('w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        path = STATE / 'state.json'
        previous = read_json(path) if path.exists() else {}
        state = advance(previous, report, now)
        pending = prepare_notification(state, now, test=args.send_test)
        # Persist an idempotency key before sending, including on ambiguous timeouts.
        atomic_json(path, state)
        if pending and (args.send_test or now - state.get('lastSendFailedAt', 0) >= 10 * 60):
            try:
                credentials = Path(os.environ['CREDENTIALS_DIRECTORY']) / 'resend-api-key'
                message_id = deliver(config, pending, credentials.read_text().strip(),
                                     (BASE / 'alert-template.html').read_text())
                complete_notification(state, pending, now, message_id)
            except Exception:
                state['lastSendFailedAt'] = now
                print('ALERT_SEND_FAILED; pending notification retained for retry.')
            atomic_json(path, state)
        summary = {**report, 'activeIssues': sorted(key for key, value in state['incidents'].items() if value['active']),
                   'notificationPending': bool(state.get('pending')), 'lastSentAt': state.get('lastSentAt')}
        atomic_json(STATE / 'last-check.json', summary)
        print(json.dumps(summary))


if __name__ == '__main__':
    try:
        main()
    except Exception:
        print('MONITOR_EXECUTION_FAILED; details withheld to protect private configuration.')
        raise SystemExit(1)
