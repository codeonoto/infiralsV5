import importlib.util
import json
from pathlib import Path
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('ops', Path(__file__).resolve().parents[1] / 'scripts/hosting/oracle-ops-monitor.py')
ops = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ops)


class MonitorTests(unittest.TestCase):
    def report(self, issue=None):
        return {'issues': [issue] if issue else []}

    def test_two_samples_deduplicate_and_two_healthy_samples_recover(self):
        issue = {'code': 'service/test', 'message': 'Test service stopped.', 'critical': False}
        state = ops.advance({}, self.report(issue), 1000)
        self.assertIsNone(ops.prepare_notification(state, 1000))
        state = ops.advance(state, self.report(issue), 1300)
        pending = ops.prepare_notification(state, 1300)
        self.assertEqual(pending['codes'], ['service/test'])
        ops.complete_notification(state, pending, 1300, 'message')
        state = ops.advance(state, self.report(issue), 1600)
        self.assertIsNone(ops.prepare_notification(state, 1600))
        state = ops.advance(state, self.report(), 1900)
        self.assertIsNone(ops.prepare_notification(state, 1900))
        state = ops.advance(state, self.report(), 2200)
        recovery = ops.prepare_notification(state, 2200)
        self.assertEqual(recovery['title'], 'VPS checks recovered')
        ops.complete_notification(state, recovery, 2200, 'recovery')
        self.assertIsNone(ops.prepare_notification(state, 2500))

    def test_critical_immediate_long_gap_resets_unconfirmed_failure(self):
        issue = {'code': 'resource/disk', 'message': 'Disk nearly full.', 'critical': True}
        state = ops.advance({}, self.report(issue), 1000)
        self.assertIsNotNone(ops.prepare_notification(state, 1000))
        issue['critical'] = False
        state = ops.advance({}, self.report(issue), 1000)
        state = ops.advance(state, self.report(issue), 3000)
        self.assertIsNone(ops.prepare_notification(state, 3000))

    def test_failed_send_reuses_pending_id_and_daily_budget(self):
        state = {'incidents': {}}
        pending = ops.prepare_notification(state, 1000, test=True)
        self.assertEqual(ops.prepare_notification(state, 2000)['id'], pending['id'])
        ops.complete_notification(state, pending, 2000, 'test')
        state.update(mailDay=0, mailCount=12)
        self.assertIsNone(ops.prepare_notification(state, 3000, test=True))
        self.assertIsNotNone(ops.prepare_notification(state, 86400, test=True))

    def test_email_escapes_summary_and_uses_idempotency_header(self):
        captured = {}
        class Response:
            def __enter__(self): return self
            def __exit__(self, *_): pass
            def read(self, _): return b'{"id":"safe-message-id"}'
        def send(request, timeout):
            captured['body'] = json.loads(request.data)
            captured['headers'] = dict(request.header_items())
            return Response()
        template = '__INFIRALS_OPS_TITLE__ __INFIRALS_OPS_TIME__ __INFIRALS_OPS_CONTENT__'
        pending = {'title': '<alert>', 'at': 'time', 'lines': ['<script>bad</script>'], 'id': 'stable-id'}
        with patch.object(ops.urllib.request, 'urlopen', send):
            result = ops.deliver({'sender': 'sender@example.com', 'recipient': 'owner@example.com'}, pending, 'private-key', template)
        self.assertEqual(result, 'safe-message-id')
        self.assertNotIn('<script>', captured['body']['html'])
        self.assertIn('&lt;script&gt;', captured['body']['html'])
        self.assertEqual(captured['headers']['Idempotency-key'], 'infirals-ops/stable-id')
        self.assertNotIn('private-key', json.dumps(captured['body']))


if __name__ == '__main__': unittest.main()
