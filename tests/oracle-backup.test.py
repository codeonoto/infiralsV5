"""Synthetic-only recovery-format tests. No env files, actual keys, DB or network."""
import base64
from datetime import datetime, timezone
import importlib.util
import io
import json
import os
from pathlib import Path
import tempfile
import tarfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ROOT = Path(__file__).resolve().parents[1]


def module(name, filename):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts/hosting' / filename)
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


backup = module('oracle_backup', 'oracle-backup.py')
pull = module('oracle_backup_pull', 'oracle-backup-pull.py')
OWNER = '00000000-0000-4000-8000-000000000001'
IMAGE = '00000000-0000-4000-8000-000000000002.webp'
CONTENT = b'RIFF0000WEBPSYNTHETIC-PRIVATE-CONTENT'


class RecoveryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.private = rsa.generate_private_key(public_exponent=65537, key_size=3072)
        cls.public = cls.private.public_key()

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.media = self.root / 'media'
        self.owner = self.media / OWNER
        self.owner.mkdir(parents=True)
        self.image = self.owner / IMAGE
        self.image.write_bytes(CONTENT)
        self.archive = self.root / 'backup.infbackup'

    def tearDown(self):
        self.temp.cleanup()

    def create(self):
        config = self.root / 'production.json'
        config.write_text('{"SYNTHETIC_SECRET":"private-test-configuration"}')
        return backup.create_archive(self.media, self.public, self.archive,
                                     {'config/production.json': config},
                                     {'metadata/deployment.json': b'{"release":"synthetic"}'})

    def test_streaming_roundtrip_includes_media_config_and_metadata(self):
        created = self.create()
        self.assertEqual(created['files'], 3)
        ciphertext = self.archive.read_bytes()
        self.assertNotIn(CONTENT, ciphertext)
        self.assertNotIn(b'private-test-configuration', ciphertext)
        verified = backup.verify_archive(self.archive, self.private)
        self.assertTrue(verified['verified'])
        self.assertEqual(verified['mediaFiles'], 1)
        self.assertTrue(verified['includesConfig'])
        self.assertFalse(verified['includesDatabase'])
        destination = self.root / 'new-restore'
        backup.extract_archive(self.archive, self.private, destination)
        self.assertEqual((destination / 'media' / OWNER / IMAGE).read_bytes(), CONTENT)
        self.assertIn('private-test-configuration', (destination / 'config/production.json').read_text())

    def test_corruption_and_wrong_recipient_fail_before_extract_creates_directory(self):
        self.create()
        original = self.archive.read_bytes()
        for position in [len(backup.MAGIC) + 5, len(original) // 2, len(original) - 1]:
            damaged = bytearray(original)
            damaged[position] ^= 1
            self.archive.write_bytes(damaged)
            destination = self.root / ('blocked-' + str(position))
            with self.assertRaises(Exception):
                backup.extract_archive(self.archive, self.private, destination)
            self.assertFalse(destination.exists())
        self.archive.write_bytes(original)
        wrong = rsa.generate_private_key(public_exponent=65537, key_size=3072)
        with self.assertRaises(ValueError):
            backup.verify_archive(self.archive, wrong)

    def test_refuses_overwrite_existing_restore_and_unexpected_source(self):
        self.create()
        original = self.archive.read_bytes()
        with self.assertRaisesRegex(ValueError, 'BACKUP_EXISTS'):
            self.create()
        self.assertEqual(original, self.archive.read_bytes())
        with self.assertRaisesRegex(ValueError, 'RESTORE_REQUIRES_NEW_DIRECTORY'):
            backup.extract_archive(self.archive, self.private, self.root)
        self.archive.unlink()
        (self.owner / 'unexpected.txt').write_text('synthetic')
        with self.assertRaisesRegex(ValueError, 'MEDIA_FILE_UNEXPECTED'):
            backup.create_archive(self.media, self.public, self.archive)
        self.assertFalse(self.archive.exists())

    def test_rejects_hardlink_source_and_does_not_leave_partial(self):
        other = self.root / 'outside.webp'
        self.image.replace(other)
        os.link(other, self.image)
        with self.assertRaisesRegex(ValueError, 'SOURCE_FILE_UNSAFE'):
            backup.create_archive(self.media, self.public, self.archive)
        self.assertFalse(self.archive.exists())
        self.assertFalse(self.archive.with_name(self.archive.name + '.partial').exists())

    def malicious_archive(self, member_name):
        key, nonce = os.urandom(32), os.urandom(12)
        header = json.dumps({'version': 2, 'recipientSha256': backup.fingerprint(self.public),
                             'wrappedKey': base64.b64encode(self.public.encrypt(key, backup.oaep())).decode(),
                             'nonce': base64.b64encode(nonce).decode()}).encode()
        prefix = backup.MAGIC + len(header).to_bytes(4, 'big') + header
        encryptor = Cipher(algorithms.AES(key), modes.GCM(nonce)).encryptor()
        encryptor.authenticate_additional_data(prefix)
        with open(self.archive, 'wb') as destination:
            destination.write(prefix)
            with tarfile.open(fileobj=backup.EncryptSink(destination, encryptor), mode='w|gz') as archive:
                entry = tarfile.TarInfo(member_name)
                entry.size = len(CONTENT)
                archive.addfile(entry, io.BytesIO(CONTENT))
            destination.write(encryptor.finalize())
            destination.write(encryptor.tag)

    def test_authenticated_malicious_archive_paths_are_rejected(self):
        for name in ['../escape.webp', '/escape.webp', 'media/' + OWNER + '/../escape.webp',
                     'config/unapproved-secret.json', 'media\\' + OWNER + '\\' + IMAGE]:
            self.malicious_archive(name)
            with self.assertRaises(ValueError):
                backup.verify_archive(self.archive, self.private)
            self.assertFalse((self.root / 'escape.webp').exists())

    def test_names_are_canonical_and_allowlisted(self):
        self.assertTrue(backup.valid_name('media/' + OWNER + '/' + IMAGE))
        for name in ['media//' + OWNER + '/' + IMAGE, './metadata/deployment.json',
                     'config/../production.json', 'metadata/deployment.json/', 'C:/secret', '']:
            self.assertFalse(backup.valid_name(name))

    def test_large_archive_crosses_crypto_and_tar_stream_boundaries(self):
        data = os.urandom(2 * 1024 * 1024)
        self.image.write_bytes(data)
        created = backup.create_archive(self.media, self.public, self.archive)
        self.assertGreater(created['encryptedBytes'], 1024 * 1024)
        self.assertTrue(backup.verify_archive(self.archive, self.private)['verified'])
        destination = self.root / 'large-restore'
        backup.extract_archive(self.archive, self.private, destination)
        self.assertEqual((destination / 'media' / OWNER / IMAGE).read_bytes(), data)

    def test_database_payload_can_be_covered_by_same_portable_recipient(self):
        report = backup.create_archive(self.media, self.public, self.archive,
                                       payloads={'database/selected-schemas.dump': b'PGDMPsynthetic-custom-dump',
                                                 'database/recovery-metadata.json': b'{"schemas":["public"]}'})
        self.assertEqual(report['files'], 3)
        self.assertTrue(backup.verify_archive(self.archive, self.private)['includesDatabase'])

    def test_migration_era_archive_verifies_and_extracts_with_same_portable_key(self):
        data = io.BytesIO()
        with tarfile.open(fileobj=data, mode='w:gz') as archive:
            entry = tarfile.TarInfo('./' + OWNER + '/' + IMAGE)
            entry.size = len(CONTENT)
            archive.addfile(entry, io.BytesIO(CONTENT))
        key, nonce = os.urandom(32), os.urandom(12)
        wrapped = self.public.encrypt(key, backup.oaep())
        header = backup.LEGACY_MAGIC + len(wrapped).to_bytes(2, 'big') + wrapped + nonce
        self.archive.write_bytes(header + AESGCM(key).encrypt(nonce, data.getvalue(), header))
        report = backup.verify_archive(self.archive, self.private)
        self.assertEqual(report['version'], 1)
        self.assertEqual(report['mediaFiles'], 1)
        destination = self.root / 'legacy-restore'
        backup.extract_archive(self.archive, self.private, destination)
        self.assertEqual((destination / 'media' / OWNER / IMAGE).read_bytes(), CONTENT)
        corrupted = bytearray(self.archive.read_bytes())
        corrupted[-1] ^= 1
        self.archive.write_bytes(corrupted)
        with self.assertRaises(Exception):
            backup.verify_archive(self.archive, self.private)

    def test_pull_retention_and_ciphertext_hashes(self):
        self.create()
        blob = self.archive.read_bytes()
        name = 'backup-2026-10-26T020000Z.infbackup'
        manifest = {'files': [{'name': name, 'bytes': len(blob), 'sha256': backup.file_hash(self.archive)}]}
        folder = self.root / 'off-vm'
        args = SimpleNamespace(folder=str(folder), keep=14, host='ubuntu@192.0.2.1', identity='synthetic-test-key')
        process = SimpleNamespace(stdout=io.BytesIO(blob), wait=lambda timeout: 0, poll=lambda: 0, kill=lambda: None)
        with patch.object(pull, 'require_recent'), patch.object(pull.subprocess, 'run', return_value=SimpleNamespace(returncode=0, stdout=json.dumps(manifest).encode())), patch.object(pull.subprocess, 'Popen', return_value=process):
            result = pull.pull(args)
        self.assertEqual(result['copied'], 1)
        self.assertEqual((folder / name).read_bytes(), blob)
        self.assertNotIn(CONTENT, (folder / name).read_bytes())
        for day in range(1, 6):
            (folder / f'backup-2026-10-{day:02d}T020000Z.infbackup').write_bytes(blob)
        ignored = folder / 'unrelated.txt'
        ignored.write_text('preserve me')
        result = pull.prune(folder, 2)
        self.assertEqual(result['removed'], 4)
        self.assertTrue(ignored.exists())
        self.assertEqual(len(pull.list_local(folder)), 2)

    def test_stale_or_future_remote_snapshot_is_not_reported_current(self):
        entries = [{'name': 'backup-2026-10-26T020000Z.infbackup'}]
        pull.require_recent(entries, datetime(2026, 10, 26, 3, tzinfo=timezone.utc))
        for now in [datetime(2026, 10, 28, tzinfo=timezone.utc), datetime(2026, 10, 25, tzinfo=timezone.utc)]:
            with self.assertRaisesRegex(ValueError, 'REMOTE_BACKUP_STALE_OR_FUTURE'):
                pull.require_recent(entries, now)

    def test_retention_refuses_hardlinked_archive(self):
        folder = self.root / 'retained'
        folder.mkdir()
        original = folder / 'backup-2026-10-26T020000Z.infbackup'
        original.write_bytes(b'encrypted synthetic bytes')
        os.link(original, self.root / 'hardlink')
        with self.assertRaisesRegex(ValueError, 'BACKUP_FILE_UNSAFE'):
            pull.prune(folder, 2)
        self.assertTrue(original.exists())

    def test_portable_key_export_verifies_archive_with_reloaded_key_before_publish(self):
        self.create()
        output = self.root / 'synthetic-portable.pem'
        password = 'synthetic-only-passphrase-123'
        with patch.object(backup.sys, 'stdin', SimpleNamespace(isatty=lambda: True)), patch.object(backup.getpass, 'getpass', side_effect=[password, password]), patch.object(backup, 'dpapi_private', return_value=self.private):
            result = backup.portable_key('synthetic-source', 'synthetic-dpapi', output, self.archive)
        self.assertTrue(result['portableKeyCreated'])
        self.assertTrue(result['archiveVerifiedBeforeExport'])
        self.assertTrue(result['archiveVerification']['verified'])
        self.assertEqual(result['archiveVerification']['mediaFiles'], 1)
        self.assertIn(b'BEGIN ENCRYPTED PRIVATE KEY', output.read_bytes())
        reloaded = backup.load_private(output, password.encode())
        self.assertEqual(backup.fingerprint(reloaded.public_key()), backup.fingerprint(self.public))
        self.assertTrue(backup.verify_archive(self.archive, reloaded)['verified'])

    def test_bad_archive_leaves_no_portable_key_export(self):
        self.create()
        broken = bytearray(self.archive.read_bytes())
        broken[-1] ^= 1
        self.archive.write_bytes(broken)
        output = self.root / 'blocked-portable.pem'
        password = 'synthetic-only-passphrase-123'
        with patch.object(backup.sys, 'stdin', SimpleNamespace(isatty=lambda: True)), patch.object(backup.getpass, 'getpass', side_effect=[password, password]), patch.object(backup, 'dpapi_private', return_value=self.private):
            with self.assertRaises(Exception):
                backup.portable_key('synthetic-source', 'synthetic-dpapi', output, self.archive)
        self.assertFalse(output.exists())


if __name__ == '__main__':
    unittest.main()
