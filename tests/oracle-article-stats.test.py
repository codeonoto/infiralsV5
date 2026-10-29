import importlib.util
import json
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('stats', Path(__file__).parents[1] / 'scripts/hosting/oracle-article-stats.py')
stats = importlib.util.module_from_spec(spec)
spec.loader.exec_module(stats)


class StatsTests(unittest.TestCase):
    def test_document_views_exclude_bots_prefetch_errors_and_indexes(self):
        now = datetime(2026, 10, 29, tzinfo=timezone.utc).timestamp()
        def line(path, method='GET', status='200', agent='Mozilla/5.0'):
            return f'192.0.2.1 - - [28/Oct/2026:20:00:00 +0000] "{method} {path} HTTP/2.0" {status} 123 "-" "{agent}"\n'
        with tempfile.TemporaryDirectory(dir=Path(__file__).parents[1] / 'output' / 'qa') as directory:
            file = Path(directory) / 'access.log'
            file.write_text(''.join([line('/guides/minecraft/server'), line('/guides/minecraft/server'), line('/news/valorant/update'), line('/news/valorant/update?_rsc=1'), line('/news/valorant/update', agent='Googlebot'), line('/news/valorant/update', status='404'), line('/news/valorant/update', method='HEAD'), line('/news/valorant'), line('/api/content-feedback/id')]))
            result = stats.article_views([file], now)
        self.assertEqual(result['paths'], {'/guides/minecraft/server': 2, '/news/valorant/update': 1})
        self.assertTrue(result['available'])
        self.assertTrue(result['partial'])
        self.assertNotIn('192.0.2.1', json.dumps(result))

    def test_missing_logs_are_unavailable_and_feedback_sql_is_read_only(self):
        self.assertFalse(stats.article_views(['/nonexistent/access.log'], 1000000)['available'])
        with patch.object(stats.subprocess, 'run') as run:
            run.return_value.stdout = '[{"article_id":"G-MC-01","yes":2,"no":1}]'
            self.assertEqual(stats.feedback_counts(), {'G-MC-01': {'yes': 2, 'no': 1}})
            sql = run.call_args.args[0][-1]
            self.assertTrue(sql.startswith('begin read only;'))
            self.assertNotIn('voter_hash', sql)


if __name__ == '__main__':
    unittest.main()
