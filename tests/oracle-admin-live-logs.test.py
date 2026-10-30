import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('live', Path(__file__).resolve().parents[1] / 'scripts/hosting/oracle-admin-live-logs.py')
live = importlib.util.module_from_spec(spec)
spec.loader.exec_module(live)


class LiveLogTests(unittest.TestCase):
    def test_only_fixed_service_and_container_commands_can_be_followed(self):
        self.assertEqual(live.command('infirals-minecraft')[-1], 'infirals-minecraft')
        self.assertEqual(live.command('supabase-auth'), ['docker', 'logs', '--follow', '--tail', '18', '--timestamps', 'supabase-auth'])
        for value in ['; reboot', '../../secrets', '--privileged', 'arbitrary-service', 'nginx;cat /etc/infirals/production.json']:
            with self.assertRaises(ValueError):
                live.command(value)


if __name__ == '__main__':
    unittest.main()
