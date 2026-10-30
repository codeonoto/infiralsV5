"""Synthetic encrypted recovery tests; no server, account or network access."""
import importlib.util
from pathlib import Path
import tempfile
import unittest
from cryptography.hazmat.primitives.asymmetric import rsa

spec = importlib.util.spec_from_file_location('supabase_backup', Path(__file__).resolve().parents[1] / 'scripts/hosting/oracle-supabase-backup.py')
backup = importlib.util.module_from_spec(spec)
spec.loader.exec_module(backup)


class SupabaseRecoveryTests(unittest.TestCase):
    def test_full_database_credentials_and_templates_roundtrip_only_inside_ciphertext(self):
        key = rsa.generate_private_key(public_exponent=65537, key_size=3072)
        payloads = {'database/supabase.dump': b'PGDMPsynthetic', 'database/supabase-roles.sql': b'synthetic-role-secret', 'config/supabase.env': b'SYNTHETIC_SECRET=private', 'config/supabase-templates.json': b'[{"html":"approved template"}]'}
        payloads['supabase-storage/stub/stub/profile-media/00000000-0000-4000-8000-000000000001/00000000-0000-4000-8000-000000000002.webp/00000000-0000-4000-8000-000000000003'] = b'synthetic-private-storage-file'
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            archive = root / 'backup.infbackup'
            result = backup.recovery.create_archive(None, key.public_key(), archive, {}, payloads)
            self.assertEqual(result['files'], 5)
            for content in payloads.values():
                self.assertNotIn(content, archive.read_bytes())
            self.assertTrue(backup.recovery.verify_archive(archive, key)['verified'])
            verified = backup.verify_snapshot(archive, key)
            self.assertTrue(verified['includesConfig'])
            self.assertTrue(verified['fullDatabaseDump'])
            self.assertEqual(verified['storageFiles'], 1)
            target = root / 'restored'
            backup.recovery.extract_archive(archive, key, target)
            for name, content in payloads.items():
                self.assertEqual((target / name).read_bytes(), content)

    def test_scope_does_not_admit_arbitrary_files_or_escape_paths(self):
        for name in ['config/ssh-private-key', '../supabase.env', '/config/supabase.env', 'config/supabase.env/child']:
            self.assertFalse(backup.recovery.valid_name(name))
        self.assertTrue(backup.recovery.valid_name('config/production.json'))
        self.assertEqual(backup.recovery.limit_for('database/supabase.dump'), 256 * 1024 * 1024)
        self.assertFalse(backup.recovery.valid_name('supabase-storage/stub/stub/profile-media/../../private'))

    def test_article_and_existing_application_buckets_are_bounded_and_traversal_safe(self):
        suffix = '/11111111-1111-1111-1111-111111111111'
        for key in ['article-media/' + 'a' * 64 + '.webp', 'subject-logos/admin/logo.webp', 'note-data/document.json']:
            self.assertTrue(backup.recovery.valid_name('supabase-storage/stub/stub/' + key + suffix))
        for key in ['article-media/../secret', 'note-data/..', 'subject-logos/../secret', 'unknown/private']:
            self.assertFalse(backup.recovery.valid_name('supabase-storage/stub/stub/' + key + suffix))

    def test_database_only_archive_cannot_be_reported_as_complete_supabase_recovery(self):
        key = rsa.generate_private_key(public_exponent=65537, key_size=3072)
        with tempfile.TemporaryDirectory() as directory:
            archive = Path(directory) / 'incomplete.infbackup'
            backup.recovery.create_archive(None, key.public_key(), archive, {}, {'database/supabase.dump': b'PGDMPsynthetic'})
            with self.assertRaisesRegex(ValueError, 'SUPABASE_RECOVERY_CONTENT_INCOMPLETE'):
                backup.verify_snapshot(archive, key)


if __name__ == '__main__':
    unittest.main()
