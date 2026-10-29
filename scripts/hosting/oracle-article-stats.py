"""Read-only article aggregates. Never returns voter hashes, addresses or raw logs."""
import gzip
import argparse
import json
import os
import re
import subprocess
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

PATTERN = re.compile(r'^\S+ .*?\[([^\]]+)\] "([A-Z]+) ([^ ]+) [^"]+" (\d{3}) (?:\d+|-) "[^\"]*" "([^\"]*)"')
BOT = re.compile(r'bot|crawler|spider|curl|wget|headless|preview|monitor', re.I)


def article_views(files, now):
    counts = Counter()
    oldest = now
    available = False
    limited = False
    cutoff = now - 7 * 86400
    for filename in files:
        try:
            opener = gzip.open if str(filename).endswith('.gz') else open
            with opener(filename, 'rb') as handle:
                if not str(filename).endswith('.gz'):
                    handle.seek(0, 2)
                    size = handle.tell()
                    handle.seek(max(0, size - 5 * 1024 * 1024))
                    if size > 5 * 1024 * 1024:
                        handle.readline()
                        limited = True
                data = handle.read(5 * 1024 * 1024 + 1)
                limited |= len(data) > 5 * 1024 * 1024
                available = True
        except (OSError, EOFError):
            continue
        for line in data[:5 * 1024 * 1024].decode('utf8', errors='replace').splitlines():
            match = PATTERN.match(line)
            if not match:
                continue
            stamp, method, uri, status, agent = match.groups()
            try:
                at = datetime.strptime(stamp, '%d/%b/%Y:%H:%M:%S %z').timestamp()
                url = urlsplit(uri)
                path = url.path.rstrip('/')
            except ValueError:
                continue
            if not cutoff <= at <= now:
                continue
            oldest = min(oldest, at)
            if method != 'GET' or status != '200' or url.query or BOT.search(agent) or not agent:
                continue
            if re.fullmatch(r'/(?:news|guides)/[a-z0-9-]+/[a-z0-9-]+', path) or re.fullmatch(r'/blog/[a-z0-9-]+', path):
                counts[path] += 1
    iso = lambda value: datetime.fromtimestamp(value, timezone.utc).isoformat()
    return {'available': available, 'paths': dict(counts), 'from': iso(max(cutoff, oldest)), 'to': iso(now), 'partial': limited or oldest > cutoff + 60}


def feedback_counts():
    # The transaction cannot write or alter schema. Only grouped counts leave PostgreSQL.
    sql = "begin read only; set local statement_timeout='4000ms'; select coalesce(json_agg(t),'[]'::json) from (select article_id, count(*) filter (where answer=1)::int as yes, count(*) filter (where answer=0)::int as no from content_feedback.votes group by article_id) t; rollback;"
    try:
        result = subprocess.run(['docker', 'exec', 'supabase-db', 'psql', '-U', 'supabase_admin', '-d', 'postgres', '-XqAtc', sql], capture_output=True, text=True, timeout=6, check=True)
        rows = json.loads(result.stdout.strip())
        return {row['article_id']: {'yes': row['yes'], 'no': row['no']} for row in rows}
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError):
        return None


def collect():
    files = [Path('/var/log/nginx/access.log'), Path('/var/log/nginx/access.log.1')] + [Path('/var/log/nginx/access.log.' + str(i) + '.gz') for i in range(2, 8)]
    return {'version': 1, 'checkedAt': datetime.now(timezone.utc).isoformat(), 'feedback': feedback_counts(), 'views': article_views(files, time.time())}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    value = json.dumps(collect(), separators=(',', ':'))
    if args.output:
        if args.output.is_symlink() or args.output.parent.is_symlink():
            raise ValueError('Unsafe snapshot path')
        pending = args.output.with_suffix('.pending')
        with pending.open('x') as target:
            target.write(value)
        os.chmod(pending, 0o640)
        os.replace(pending, args.output)
    else:
        print(value)
