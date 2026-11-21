import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch
from datetime import datetime, timezone
from io import BytesIO
import json

spec = importlib.util.spec_from_file_location('observer', Path(__file__).resolve().parents[1] / 'scripts/hosting/oracle-admin-observer.py')
observer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(observer)


class ObserverTests(unittest.TestCase):
    def test_sensitive_log_lines_and_identifiers_are_removed(self):
        for text in ['Authorization: Bearer abc', 'password=hunter2', 'refresh_token=abc', 'postgresql://user:pass@host/db']:
            self.assertEqual(observer.clean(text), '[Sensitive log fields omitted]')
        text = observer.clean('GET /u/alice?next=private from 10.2.3.4 alice@example.org')
        self.assertNotIn('alice', text)
        self.assertNotIn('10.2.3.4', text)
        self.assertNotIn('private', text)
        self.assertLessEqual(len(observer.clean('x' * 1000)), 280)

    def test_container_stderr_logs_are_retained_but_failed_commands_are_not(self):
        class Result:
            returncode = 0
            stdout = 'out\n'
            stderr = 'log\n'
        with patch.object(observer.subprocess, 'run', return_value=Result()):
            self.assertEqual(observer.run(['docker', 'logs', 'db']), 'out\nlog\n')
            self.assertEqual(observer.run(['git', 'log']), 'out\n')

    def test_traffic_aggregates_requests_not_people_and_removes_identifying_paths(self):
        lines = ('10.0.0.1 - - [28/Oct/2026:06:00:00 +0000] "GET /u/alice?token=secret HTTP/2.0" 200 120 "https://google.com/" "Mozilla Android"\n'
                 '10.0.0.1 - - [28/Oct/2026:06:01:00 +0000] "GET /api/admin/user123 HTTP/2.0" 500 80 "-" "Googlebot"\n')
        with patch('builtins.open', side_effect=lambda *args, **kwargs: BytesIO(lines.encode())):
            result = observer.traffic(datetime(2026, 10, 28, 7, tzinfo=timezone.utc).timestamp())
        self.assertEqual(result['requests'], 4)  # Both bounded log files read.
        self.assertEqual(result['uniqueClients'], 1)
        self.assertEqual(result['bytesSent'], 400)
        self.assertEqual(result['devices']['Bot'], 2)
        self.assertEqual(result['windows']['today']['serverErrorPaths'], [{'path': '/api/admin', 'errors': 2}])
        encoded = json.dumps(result)
        for private in ['10.0.0.1', 'alice', 'user123', 'token=']:
            self.assertNotIn(private, encoded)

    def test_unit_conversion_keeps_real_memory_units(self):
        self.assertEqual(observer.byte_size('128MiB'), 128 * 1024**2)
        self.assertEqual(observer.byte_size('1.25GiB'), round(1.25 * 1024**3))
        self.assertIsNone(observer.byte_size('unavailable'))

    def test_container_timestamps_are_kept_separate_from_sanitized_messages(self):
        row = observer.container_log('2026-10-28T06:30:00.123456789Z INFO request from 10.0.0.1')
        self.assertTrue(row['at'].startswith('2026-10-28T06:30:00.123456'))
        self.assertEqual(row['message'], 'INFO request from [address]')
        self.assertEqual(observer.container_log('No timestamp')['at'], '')

    def test_periods_use_ist_midnight_and_retained_rotated_history(self):
        now = datetime(2026, 10, 28, 7, tzinfo=timezone.utc).timestamp()
        recent = b'10.0.0.1 - - [28/Oct/2026:06:30:00 +0000] "GET / HTTP/2.0" 200 100 "-" "Browser"\n'
        older = b'10.0.0.2 - - [24/Oct/2026:06:00:00 +0000] "GET /news HTTP/2.0" 200 80 "-" "Browser"\n'
        def current(file, *args, **kwargs):
            if file.endswith('/access.log'):
                return BytesIO(recent)
            raise FileNotFoundError()
        def rotated(file, *args, **kwargs):
            if file.endswith('.2.gz'):
                return BytesIO(older)
            raise FileNotFoundError()
        with patch('builtins.open', side_effect=current), patch.object(observer.gzip, 'open', side_effect=rotated):
            result = observer.traffic(now)
        self.assertEqual(result['windows']['hour']['requests'], 1)
        self.assertEqual(result['windows']['today']['requests'], 1)
        self.assertEqual(result['windows']['week']['requests'], 2)
        self.assertTrue(result['windows']['week']['partial'])
        self.assertEqual(result['windows']['today']['hourly'][0]['at'], '2026-10-28T06:30:00+00:00')
        self.assertNotIn('10.0.0.', json.dumps(result))

    def test_running_process_with_failed_http_probe_is_not_labeled_healthy(self):
        services = [{'name': 'Website', 'state': 'active', 'detail': 'running'}, {'name': 'Minecraft', 'state': 'inactive', 'detail': 'dead'}]
        with patch.object(observer, 'urlopen', side_effect=OSError('connection refused')):
            observer.application_probes(services, 'green')
        self.assertEqual(services[0]['detail'], 'unhealthy')
        self.assertEqual(services[1]['detail'], 'dead')


if __name__ == '__main__':
    unittest.main()
