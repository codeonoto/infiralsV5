"""Follow one allowlisted journal/container for a bounded private admin stream.

No service controls, filesystem writes, arbitrary commands or public listeners.
Uses the already installed observer's sanitizer before emitting JSON lines.
"""
import argparse
import importlib.util
import json
import os
from pathlib import Path
import selectors
import signal
import subprocess
import sys
import time

UNITS = {'infirals-slot@blue', 'infirals-slot@green', 'nginx', 'infirals-minecraft', 'infirals-esports-media', 'oracle-csp-reports'}
CONTAINERS = {'supabase-db', 'supabase-storage', 'supabase-auth', 'supabase-rest', 'supabase-pooler', 'supabase-envoy', 'realtime-dev.supabase-realtime', 'supabase-imgproxy'}


def command(service):
    if service in UNITS:
        return ['journalctl', '--no-pager', '--follow', '-n', '18', '-o', 'json', '-u', service]
    if service in CONTAINERS:
        return ['docker', 'logs', '--follow', '--tail', '18', '--timestamps', service]
    raise ValueError('Service is not allowlisted')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('service', choices=sorted(UNITS | CONTAINERS))
    parser.add_argument('--seconds', type=int, default=55)
    args = parser.parse_args()
    source = Path('/usr/local/lib/infirals/oracle-admin-observer.py')
    if not source.is_file():
        source = Path(__file__).with_name('oracle-admin-observer.py')
    spec = importlib.util.spec_from_file_location('admin_observer', source)
    observer = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(observer)

    def emit(value):
        print(json.dumps(value), flush=True)

    child = None

    def stop(*_):
        if child is not None and child.poll() is None:
            child.terminate()
        raise SystemExit(0)

    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGHUP, stop)
    child = subprocess.Popen(command(args.service), stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    selector = selectors.DefaultSelector()
    selector.register(child.stdout, selectors.EVENT_READ)
    deadline = time.monotonic() + min(55, max(1, args.seconds))
    heartbeat = time.monotonic()
    buffer = b''
    discarding = False
    try:
        emit({'type': 'ready'})
        while time.monotonic() < deadline:
            for key, _ in selector.select(timeout=.5):
                data = os.read(key.fileobj.fileno(), 8192)
                if not data:
                    return
                buffer += data
                while b'\n' in buffer:
                    line, buffer = buffer.split(b'\n', 1)
                    if discarding:
                        discarding = False
                        continue
                    text = line.decode('utf8', errors='replace')
                    if args.service in UNITS:
                        try:
                            raw = json.loads(text)
                            row = {'at': observer.iso(int(raw.get('__REALTIME_TIMESTAMP', 0)) / 1e6), 'level': int(raw.get('PRIORITY', 6)), 'message': observer.clean(raw.get('MESSAGE', ''))}
                        except (ValueError, TypeError):
                            continue
                    else:
                        row = observer.container_log(text)
                    if row['message']:
                        emit({'type': 'line', 'line': row})
                if len(buffer) > 65536:
                    buffer = b''
                    discarding = True
            if child.poll() is not None:
                return
            if time.monotonic() - heartbeat >= 8:
                heartbeat = time.monotonic()
                emit({'type': 'heartbeat'})
    except (BrokenPipeError, ConnectionError):
        pass
    finally:
        selector.close()
        child.terminate()
        try:
            child.wait(timeout=3)
        except subprocess.TimeoutExpired:
            child.kill()
            child.wait(timeout=2)


if __name__ == '__main__':
    main()
