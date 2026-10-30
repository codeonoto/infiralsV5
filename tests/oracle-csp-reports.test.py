import http.client
import importlib.util
import json
from pathlib import Path
import threading
import unittest

spec = importlib.util.spec_from_file_location('csp', Path(__file__).resolve().parents[1] / 'scripts/hosting/oracle-csp-reports.py')
csp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(csp)


class CspReceiverTests(unittest.TestCase):
    def test_reports_never_retain_tokens_private_paths_or_script_samples(self):
        payload = {'csp-report': {'document-uri': 'https://infirals.in/auth/callback?code=PRIVATE',
            'blocked-uri': 'https://user:PRIVATE@cdn.example/image/private?token=PRIVATE',
            'source-file': 'https://infirals.in/u/private-id?secret=PRIVATE',
            'effective-directive': 'script-src-elem', 'script-sample': 'PRIVATE',
            'original-policy': 'PRIVATE', 'referrer': 'PRIVATE', 'line-number': 7, 'disposition': 'report'}}
        records = csp.sanitized_reports(payload)
        self.assertNotIn('PRIVATE', json.dumps(records))
        self.assertNotIn('private-id', json.dumps(records))
        self.assertEqual(records[0]['blockedOrigin'], 'https://cdn.example')
        self.assertEqual(records[0]['documentRoute'], '/auth/*')
        self.assertEqual(records[0]['line'], 7)

    def test_reporting_api_and_legacy_are_supported(self):
        record = csp.sanitized_reports([{'type': 'csp-violation', 'body': {
            'effectiveDirective': 'worker-src', 'blockedURL': 'blob:https://infirals.in/private',
            'documentURL': 'https://infirals.in/', 'disposition': 'report'}}])[0]
        self.assertEqual(record['blockedOrigin'], 'blob:')
        self.assertEqual(record['documentRoute'], '/')
        for bad in [{}, [], [{'type': 'unrelated', 'body': {}}], {'csp-report': {'effective-directive': 'bad\nvalue'}},
                    [{'type': 'csp-violation', 'body': {}}] * 21]:
            with self.assertRaises(ValueError):
                csp.sanitized_reports(bad)

    def test_actual_http_rejects_bad_input_and_records_only_sanitized_fields(self):
        server = csp.HTTPServer(('127.0.0.1', 0), csp.Receiver)
        records = []
        server.record = records.append
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        def request(body, content_type='application/csp-report'):
            connection = http.client.HTTPConnection(*server.server_address, timeout=3)
            try:
                connection.request('POST', '/__security/csp-report', body, {'Content-Type': content_type})
                response = connection.getresponse()
                response.read()
                return response.status
            finally:
                connection.close()
        try:
            self.assertEqual(request(json.dumps({'csp-report': {'effective-directive': 'script-src',
                'document-uri': 'https://infirals.in/account/private?code=PRIVATE', 'blocked-uri': 'eval'}})), 204)
            self.assertEqual(len(records), 1)
            self.assertNotIn('PRIVATE', json.dumps(records))
            self.assertEqual(request('invalid'), 400)
            self.assertEqual(request('x' * 16385), 413)
            self.assertEqual(request('{}', 'text/plain'), 415)
            self.assertEqual(len(records), 1)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=3)


if __name__ == '__main__':
    unittest.main()
