"""Backup safety tests: fake Drive and synthetic recovery data, no live secrets."""
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import sys
import tarfile
import tempfile
import types
import unittest
from unittest.mock import patch
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives import serialization

if sys.platform == 'win32':
    sys.modules.setdefault('fcntl', types.SimpleNamespace())
ROOT = Path(__file__).resolve().parents[1]


def load(name, filename):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts/hosting' / filename)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


drive = load('drive_backup', 'oracle-drive-backup.py')
world = load('world_recovery', 'oracle-minecraft-recovery.py')
website = load('website_recovery', 'oracle-website-recovery.py')


class FakeDrive:
    def __init__(self):
        self.files, self.deleted, self.downloads = {}, [], 0
        self.fail_upload, self.corrupt_download = False, False

    def listing(self, category):
        rows = [{'Name': name, 'Path': name, 'ID': 'id-' + name, 'Size': len(data),
                 'Hashes': {'MD5': hashlib.md5(data).hexdigest()}, 'IsDir': False}
                for name, data in self.files.items()]
        return drive.remote_inventory(category, rows)

    def run(self, command, *args, **kwargs):
        if command == 'copyto':
            if self.fail_upload:
                raise ValueError('SYNTHETIC_UPLOAD_FAILED')
            self.files[args[1].split('/')[-1]] = Path(args[0]).read_bytes()
        elif command == 'deletefile':
            assert '--drive-use-trash=true' in args
            name = args[0].split('/')[-1]
            self.deleted.append(name)
            del self.files[name]
        else:
            raise AssertionError(command)

    def downloaded_hash(self, path, size):
        self.downloads += 1
        return 'bad' if self.corrupt_download else hashlib.sha256(self.files[path.split('/')[-1]]).hexdigest()


class DriveSafetyTests(unittest.TestCase):
    def test_installed_rclone_lowercase_md5_inventory_is_normalized(self):
        row = {'Name': 'backup-2026-10-27T104209Z.infbackup',
               'Path': 'backup-2026-10-27T104209Z.infbackup', 'Size': 5778611,
               'IsDir': False, 'Hashes': {'md5': 'ef1e96e4eaaedbbd253d02f91a332b7f'}, 'ID': 'synthetic-id'}
        self.assertEqual(drive.remote_inventory('supabase', [row])[row['Name']]['Hashes']['MD5'], row['Hashes']['md5'])
        with self.assertRaisesRegex(ValueError, 'LAYOUT_UNEXPECTED'):
            drive.remote_inventory('supabase', [{**row, 'Hashes': {**row['Hashes'], 'MD5': '0' * 32}}])

    def test_marker_read_is_bounded_without_incompatible_file_filter(self):
        remote = drive.Rclone()
        with patch.object(remote, 'run', return_value=b'{"installationId":"synthetic"}') as run:
            self.assertEqual(drive.read_marker(remote), {'installationId': 'synthetic'})
            run.assert_called_once_with('cat', drive.REMOTE + drive.MARKER, '--head', '16385')
        with patch.object(remote, 'run', return_value=b' ' * 16385):
            with self.assertRaisesRegex(ValueError, 'MARKER_OVERSIZE'):
                drive.read_marker(remote)

    def test_retains_five_only_after_new_verified_upload_and_download(self):
        remote, state, saves = FakeDrive(), {}, []
        with tempfile.TemporaryDirectory() as temporary:
            folder = Path(temporary)
            with patch.dict(drive.CATEGORIES, {'website': (folder, drive.APP_NAME)}):
                for day in range(1, 8):
                    path = folder / f'backup-2026-10-{day:02}T120000Z.infbackup'
                    path.write_bytes(f'synthetic-{day}'.encode())
                    drive.upload_category('website', [path], remote, state, lambda: saves.append(1))
                self.assertEqual(len(remote.files), 5)
                self.assertEqual(len(remote.deleted), 2)
                self.assertEqual(remote.downloads, 7)
                drive.upload_category('website', [path], remote, state, lambda: None)
                self.assertEqual(remote.downloads, 7)

    def test_failed_upload_or_corrupt_download_never_prunes(self):
        for mode in ['fail_upload', 'corrupt_download']:
            with self.subTest(mode=mode), tempfile.TemporaryDirectory() as temporary:
                folder = Path(temporary)
                remote = FakeDrive()
                state = {}
                with patch.dict(drive.CATEGORIES, {'website': (folder, drive.APP_NAME)}):
                    for day in range(1, 6):
                        path = folder / f'backup-2026-10-{day:02}T120000Z.infbackup'
                        path.write_bytes(f'existing-{day}'.encode())
                        drive.upload_category('website', [path], remote, state, lambda: None)
                    previous = set(remote.files)
                    path = folder / 'backup-2026-10-27T120000Z.infbackup'
                    path.write_bytes(b'synthetic-new-backup')
                    setattr(remote, mode, True)
                    with self.assertRaises(ValueError):
                        drive.upload_category('website', [path], remote, state, lambda: None)
                    self.assertTrue(previous.issubset(remote.files))
                self.assertEqual(remote.deleted, [])

    def test_local_world_retention_keeps_one_encrypted_copy_and_is_idempotent(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            raw, cache = root / 'raw', root / 'cache'
            raw.mkdir(); cache.mkdir()
            newest = cache / 'world-20261102T203000Z.infbackup'
            newest.write_bytes(b'verified-encrypted')
            old = cache / 'world-20261101T203000Z.infbackup'
            old.write_bytes(b'old-encrypted')
            for day in [1, 2]:
                (raw / f'world-2026110{day}T203000Z.tar.gz').write_bytes(b'raw-world')
            unknown = raw / 'operator-note.txt'
            unknown.write_text('keep')
            remote, state = FakeDrive(), {}
            with patch.dict(drive.CATEGORIES, {'minecraft': (cache, drive.WORLD_NAME)}), patch.object(drive, 'WORLD_SOURCE', raw), patch.object(drive, 'check_private'):
                drive.upload_category('minecraft', [newest], remote, state, lambda: None)
                result = drive.prune_minecraft_local(newest, remote, state)
                self.assertEqual(result['removed'], 3)
                self.assertEqual(list(cache.iterdir()), [newest])
                self.assertEqual(list(raw.iterdir()), [unknown])
                self.assertEqual(drive.prune_minecraft_local(newest, remote, state)['removed'], 0)

    def test_local_world_retention_refuses_failed_or_unverified_drive_and_newer_source(self):
        for mode in ['fail_upload', 'corrupt_download', 'missing_receipt', 'changed_remote', 'newer_source']:
            with self.subTest(mode=mode), tempfile.TemporaryDirectory() as temporary:
                root = Path(temporary)
                raw, cache = root / 'raw', root / 'cache'
                raw.mkdir(); cache.mkdir()
                newest = cache / 'world-20261102T203000Z.infbackup'
                newest.write_bytes(b'encrypted')
                old = raw / 'world-20261101T203000Z.tar.gz'
                old.write_bytes(b'old')
                remote, state = FakeDrive(), {}
                with patch.dict(drive.CATEGORIES, {'minecraft': (cache, drive.WORLD_NAME)}), patch.object(drive, 'WORLD_SOURCE', raw), patch.object(drive, 'check_private'):
                    if mode in ['fail_upload', 'corrupt_download']:
                        setattr(remote, mode, True)
                        with self.assertRaises(ValueError):
                            drive.upload_category('minecraft', [newest], remote, state, lambda: None)
                            drive.prune_minecraft_local(newest, remote, state)
                    else:
                        drive.upload_category('minecraft', [newest], remote, state, lambda: None)
                        if mode == 'missing_receipt':
                            state.clear()
                        elif mode == 'changed_remote':
                            remote.files[newest.name] = b'changed'
                        else:
                            (raw / 'world-20261103T203000Z.tar.gz').write_bytes(b'newer')
                        with self.assertRaises(ValueError):
                            drive.prune_minecraft_local(newest, remote, state)
                    self.assertTrue(old.exists())
                    self.assertTrue(newest.exists())

    def test_unknown_duplicate_or_traversal_remote_entries_are_refused(self):
        row = {'Name': 'backup-2026-10-27T120000Z.infbackup', 'Path': 'backup-2026-10-27T120000Z.infbackup',
               'ID': 'known-id', 'Size': 123, 'Hashes': {'MD5': '0' * 32}, 'IsDir': False}
        for rows in [[row, row], [{**row, 'Name': '../private'}], [{**row, 'IsDir': True}],
                     [{**row, 'Hashes': {}}], [{**row, 'Path': 'nested/' + row['Name']}]]:
            with self.assertRaises(ValueError):
                drive.remote_inventory('website', rows)
        with self.assertRaisesRegex(ValueError, 'UNVERIFIED'):
            drive.retention_candidates('website', {row['Name']: row}, {}, [row['Name']])

    def test_plaintext_wrong_recipient_and_symlink_refused(self):
        with tempfile.TemporaryDirectory() as temporary:
            folder = Path(temporary)
            path = folder / 'test'
            path.write_bytes(b'plaintext-private-world')
            with self.assertRaisesRegex(ValueError, 'PLAINTEXT'):
                drive.validate_encrypted(path, 'expected')
            path.write_bytes(b'INFIRALS-RECOVERY-2\n' + (51).to_bytes(4, 'big') + json.dumps({'version': 2, 'recipientSha256': 'wrong'}).encode())
            with self.assertRaisesRegex(ValueError, 'KEY_MISMATCH'):
                drive.validate_encrypted(path, 'expected')
            if sys.platform != 'win32':
                alias = folder / 'alias'
                alias.symlink_to(path)
                with self.assertRaisesRegex(ValueError, 'UNSAFE'):
                    drive.safe_file(alias, folder, 1000)

    def test_category_and_timestamp_scope(self):
        self.assertFalse(drive.valid_name('website', 'backup-2026-99-27T120000Z.infbackup'))
        self.assertFalse(drive.valid_name('minecraft', 'backup-2026-10-27T120000Z.infbackup'))
        self.assertTrue(drive.valid_name('minecraft', 'world-20261027T120000Z.infbackup'))


class WebsiteRecoveryTests(unittest.TestCase):
    def test_deployed_esports_archive_recovers_with_narrow_allowlist(self):
        key = rsa.generate_private_key(public_exponent=65537, key_size=3072)
        with tempfile.TemporaryDirectory() as temporary:
            folder = Path(temporary)
            image = folder / 'image'
            image.write_bytes(b'synthetic-image')
            config = folder / 'config'
            config.write_bytes(b'SYNTHETIC=1')
            target = folder / 'website.infbackup'
            website.recovery.create_archive(None, key.public_key(), target,
                {'esports/' + 'a' * 64 + '.webp': image, 'config/esports-media.env': config})
            self.assertTrue(website.recovery.verify_archive(target, key)['verified'])
        for unsafe in ['esports/../private', 'esports/' + 'a' * 64 + '.html', 'esports/short.webp',
                       'config/unreviewed-secret.env']:
            self.assertFalse(website.recovery.valid_name(unsafe))


class MinecraftRecoveryTests(unittest.TestCase):
    def test_encrypted_roundtrip_and_tamper_detection(self):
        key = rsa.generate_private_key(public_exponent=65537, key_size=3072)
        with tempfile.TemporaryDirectory() as temporary:
            folder = Path(temporary)
            source, target, public = folder / 'world.tar.gz', folder / 'world.infbackup', folder / 'recipient.pub'
            public.write_bytes(key.public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo))
            with tarfile.open(source, 'w:gz') as archive:
                data = b'synthetic-private-world-data'
                member = tarfile.TarInfo('world/level.dat')
                member.size = len(data)
                archive.addfile(member, io.BytesIO(data))
            world.encrypt_world(source, target, public)
            self.assertNotIn(data, target.read_bytes())
            self.assertTrue(world.recovery.verify_archive(target, key)['verified'])
            restore = folder / 'restore'
            world.recovery.extract_archive(target, key, restore)
            self.assertEqual((restore / 'minecraft/world.tar.gz').read_bytes(), source.read_bytes())
            raw = bytearray(target.read_bytes())
            raw[-1] ^= 1
            target.write_bytes(raw)
            with self.assertRaises(Exception):
                world.recovery.verify_archive(target, key)

    def test_archive_escape_and_missing_world_refused(self):
        with tempfile.TemporaryDirectory() as temporary:
            folder = Path(temporary)
            source = folder / 'bad.tar.gz'
            with tarfile.open(source, 'w:gz') as archive:
                entry = tarfile.TarInfo('../outside')
                entry.size = 1
                archive.addfile(entry, io.BytesIO(b'x'))
            with self.assertRaisesRegex(ValueError, 'PATH_UNSAFE'):
                world.encrypt_world(source, folder / 'target', folder / 'missing-pub')


if __name__ == '__main__':
    unittest.main()
