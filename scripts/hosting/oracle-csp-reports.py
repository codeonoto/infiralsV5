"""Bounded, loopback-only CSP receiver; never retain raw browser reports."""
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import logging
from logging.handlers import RotatingFileHandler
import os
from pathlib import Path
import re
from urllib.parse import urlsplit

MAX_BODY = 16384
ROUTES = {'auth', 'account', 'u', 'news', 'guides', 'realms', 'creators',
          'esports', 'about', 'privacy', 'terms', 'admin', 'dev'}


def origin(value):
    if not isinstance(value, str) or len(value) > 4096:
        return 'unknown'
    if value in {'inline', 'eval', 'wasm-eval', 'self', 'none'}:
        return value
    try:
        url = urlsplit(value)
        if url.scheme in {'data', 'blob'}:
            return url.scheme + ':'
        if url.scheme not in {'http', 'https', 'ws', 'wss'} or not url.hostname:
            return 'other'
        host = url.hostname.lower()
        if not re.fullmatch(r'[a-z0-9.-]{1,253}', host):
            return 'other'
        return url.scheme + '://' + host + (':' + str(url.port) if url.port else '')
    except ValueError:
        return 'unknown'


def route(value):
    if not isinstance(value, str) or len(value) > 4096:
        return 'unknown'
    try:
        path = urlsplit(value).path
        if path == '/':
            return '/'
        first = path.strip('/').split('/')[0]
        return '/' + first + '/*' if first in ROUTES else 'other'
    except ValueError:
        return 'unknown'


def sanitized_reports(payload):
    if isinstance(payload, dict) and isinstance(payload.get('csp-report'), dict):
        reports = [payload['csp-report']]
    elif isinstance(payload, list) and len(payload) <= 20:
        reports = [item['body'] for item in payload if isinstance(item, dict)
                   and item.get('type') == 'csp-violation' and isinstance(item.get('body'), dict)]
    else:
        raise ValueError('CSP_REPORT_FORMAT_INVALID')
    result = []
    for body in reports:
        directive = body.get('effective-directive', body.get('effectiveDirective', ''))
        if not isinstance(directive, str) or not re.fullmatch(r'[a-z][a-z0-9-]{0,63}', directive):
            raise ValueError('CSP_DIRECTIVE_INVALID')
        record = {'at': datetime.now(timezone.utc).isoformat(), 'directive': directive,
                  'blockedOrigin': origin(body.get('blocked-uri', body.get('blockedURL'))),
                  'documentOrigin': origin(body.get('document-uri', body.get('documentURL'))),
                  'documentRoute': route(body.get('document-uri', body.get('documentURL'))),
                  'sourceOrigin': origin(body.get('source-file', body.get('sourceFile'))),
                  'disposition': 'report' if body.get('disposition') == 'report' else 'unknown'}
        for old, new, key in [('line-number', 'lineNumber', 'line'), ('column-number', 'columnNumber', 'column')]:
            value = body.get(old, body.get(new))
            if isinstance(value, int) and not isinstance(value, bool) and 0 <= value <= 10000000:
                record[key] = value
        result.append(record)
    if not result:
        raise ValueError('CSP_REPORT_EMPTY')
    return result


class Receiver(BaseHTTPRequestHandler):
    server_version, sys_version = 'INFIRALS', ''

    def setup(self):
        super().setup()
        self.connection.settimeout(3)

    def log_message(self, *_):
        pass  # No request paths, IPs, headers or raw browser bodies in access logs.

    def respond(self, status):
        self.close_connection = True
        self.send_response(status)
        self.send_header('Content-Length', '0')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()

    def do_GET(self):
        self.respond(200 if self.path == '/health' else 404)

    def do_POST(self):
        if self.path != '/__security/csp-report':
            self.respond(404)
            return
        lengths = self.headers.get_all('Content-Length', [])
        if len(lengths) != 1 or not re.fullmatch(r'[0-9]{1,6}', lengths[0]):
            self.respond(411)
            return
        size = int(lengths[0])
        if not 0 < size <= MAX_BODY or self.headers.get('Transfer-Encoding'):
            self.respond(413)
            return
        content_type = self.headers.get('Content-Type', '').split(';')[0].strip().lower()
        if content_type not in {'application/csp-report', 'application/reports+json', 'application/json'}:
            self.respond(415)
            return
        try:
            raw = self.rfile.read(size)
            if len(raw) != size:
                raise ValueError('TRUNCATED')
            records = sanitized_reports(json.loads(raw))
        except (ValueError, UnicodeError, RecursionError, OSError):
            self.respond(400)
            return
        for record in records:
            self.server.record(record)
        self.respond(204)


def main():
    state = Path(os.environ['STATE_DIRECTORY'])
    logger = logging.getLogger('infirals-csp')
    logger.setLevel(logging.INFO)
    handler = RotatingFileHandler(state / 'reports.jsonl', maxBytes=1024 * 1024,
                                  backupCount=3, encoding='utf8')
    handler.setFormatter(logging.Formatter('%(message)s'))
    logger.addHandler(handler)
    server = HTTPServer(('127.0.0.1', 19410), Receiver)
    server.record = lambda value: logger.info(json.dumps(value, ensure_ascii=True))
    server.serve_forever(poll_interval=0.5)


if __name__ == '__main__':
    main()
