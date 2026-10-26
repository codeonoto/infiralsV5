"""Streaming, authenticated Oracle recovery archives. Private plaintext stays in RAM.

Create requires only an RSA public recipient key. Verify/extract require its
passphrase-protected private key; the passphrase is read locally with getpass.
"""
import argparse
import base64
from datetime import datetime, timezone
import getpass
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import re
import stat
import subprocess
import sys
import tarfile

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

MAGIC = b'INFIRALS-RECOVERY-2\n'
LEGACY_MAGIC = b'INFIRALS-MEDIA-1\n'
UUID = r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
MEDIA = re.compile(r'^media/' + UUID + '/' + UUID + r'\.webp$')
OWNER = re.compile('^' + UUID + '$')
IMAGE = re.compile('^' + UUID + r'\.webp$')
EXTRAS = {
    'config/production.json': 1024 * 1024,
    'config/infirals.service': 65536,
    'config/nginx.conf': 1024 * 1024,
    'config/nginx-upstream.conf': 65536,
    'config/infirals-slot@.service': 65536,
    'config/deploy.json': 65536,
    'config/slot-blue.json': 65536,
    'config/slot-green.json': 65536,
    'metadata/deployment.json': 1024 * 1024,
    'metadata/deploy-state.json': 1024 * 1024,
    'database/selected-schemas.dump': 256 * 1024 * 1024,
    'database/recovery-metadata.json': 4 * 1024 * 1024,
}
MAX_TOTAL = 1024 * 1024 * 1024
MAX_MEMBERS = 20000
MAX_MANIFEST = 8 * 1024 * 1024
CHUNK = 65536


def valid_name(name):
    if not isinstance(name, str) or '\\' in name or name != str(PurePosixPath(name)):
        return False
    if name.startswith('/') or any(p in ('', '.', '..') for p in name.split('/')):
        return False
    return bool(MEDIA.fullmatch(name)) or name in EXTRAS


def limit_for(name):
    if MEDIA.fullmatch(name):
        return 15 * 1024 * 1024
    return EXTRAS.get(name, 0)


def load_public(filename):
    data = Path(filename).read_bytes()
    key = serialization.load_ssh_public_key(data) if data.startswith(b'ssh-') else serialization.load_pem_public_key(data)
    if not isinstance(key, rsa.RSAPublicKey) or key.key_size < 3072:
        raise ValueError('RSA_3072_RECIPIENT_REQUIRED')
    return key


def fingerprint(key):
    public = key.public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
    return hashlib.sha256(public).hexdigest()


def load_private(filename, password):
    data = Path(filename).read_bytes()
    key = serialization.load_ssh_private_key(data, password) if data.startswith(b'-----BEGIN OPENSSH PRIVATE KEY') else serialization.load_pem_private_key(data, password)
    if not isinstance(key, rsa.RSAPrivateKey) or key.key_size < 3072:
        raise ValueError('RSA_3072_RECIPIENT_REQUIRED')
    return key


def oaep():
    return padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None)


class EncryptSink:
    def __init__(self, output, encryptor):
        self.output = output
        self.encryptor = encryptor

    def write(self, data):
        self.output.write(self.encryptor.update(data))
        return len(data)

    def flush(self):
        self.output.flush()


class HashReader:
    def __init__(self, source):
        self.source = source
        self.digest = hashlib.sha256()
        self.length = 0

    def read(self, size=-1):
        data = self.source.read(size)
        self.digest.update(data)
        self.length += len(data)
        return data


def checked_open(filename):
    filename = Path(filename)
    before = filename.lstat()
    if not stat.S_ISREG(before.st_mode) or before.st_nlink != 1 or filename.resolve() != filename.absolute():
        raise ValueError('SOURCE_FILE_UNSAFE')
    descriptor = os.open(filename, os.O_RDONLY | getattr(os, 'O_NOFOLLOW', 0))
    source = os.fdopen(descriptor, 'rb')
    opened = os.fstat(source.fileno())
    if not stat.S_ISREG(opened.st_mode) or opened.st_nlink != 1 or (opened.st_dev, opened.st_ino) != (before.st_dev, before.st_ino):
        source.close()
        raise ValueError('SOURCE_CHANGED')
    return source, opened


def media_sources(root):
    root = Path(root).absolute()
    if not root.is_dir() or root.resolve() != root:
        raise ValueError('MEDIA_ROOT_UNSAFE')
    found = []
    for owner in sorted(root.iterdir()):
        if owner.is_symlink() or not owner.is_dir() or not OWNER.fullmatch(owner.name):
            raise ValueError('MEDIA_DIRECTORY_UNSAFE')
        for image in sorted(owner.iterdir()):
            if not IMAGE.fullmatch(image.name):
                raise ValueError('MEDIA_FILE_UNEXPECTED')
            found.append(('media/' + owner.name + '/' + image.name, image))
    return found


def create_archive(media_root, recipient, output, extras=None, payloads=None):
    """Atomic ciphertext only; refuse overwrite and remove only our partial on failure."""
    output = Path(output)
    if output.exists() or output.is_symlink():
        raise ValueError('BACKUP_EXISTS')
    output.parent.mkdir(parents=True, exist_ok=True)
    sources = (media_sources(media_root) if media_root is not None else []) + list((extras or {}).items())
    memory_sources = dict(payloads or {})
    names = [name for name, _ in sources] + list(memory_sources)
    if not names or len(names) != len(set(names)) or len(names) > MAX_MEMBERS or any(not valid_name(name) for name in names):
        raise ValueError('BACKUP_NAMES_INVALID')
    key = os.urandom(32)
    nonce = os.urandom(12)
    header = json.dumps({'version': 2, 'createdAt': datetime.now(timezone.utc).isoformat(),
                         'recipientSha256': fingerprint(recipient),
                         'wrappedKey': base64.b64encode(recipient.encrypt(key, oaep())).decode('ascii'),
                         'nonce': base64.b64encode(nonce).decode('ascii')}, separators=(',', ':')).encode()
    prefix = MAGIC + len(header).to_bytes(4, 'big') + header
    encryptor = Cipher(algorithms.AES(key), modes.GCM(nonce)).encryptor()
    encryptor.authenticate_additional_data(prefix)
    partial = output.with_name(output.name + '.partial')
    manifest = {'version': 2, 'files': []}
    total = 0
    opened_partial = False
    try:
        descriptor = os.open(partial, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        opened_partial = True
        with os.fdopen(descriptor, 'wb') as destination:
            destination.write(prefix)
            with tarfile.open(fileobj=EncryptSink(destination, encryptor), mode='w|gz') as archive:
                for name, filename in sources:
                    with_source, original = checked_open(filename)
                    with with_source as source:
                        size = original.st_size
                        total += size
                        if size < 1 or size > limit_for(name) or total > MAX_TOTAL:
                            raise ValueError('SOURCE_LIMIT_EXCEEDED')
                        reader = HashReader(source)
                        member = tarfile.TarInfo(name)
                        member.size = size
                        member.mode = 0o600
                        archive.addfile(member, reader)
                        after = os.fstat(source.fileno())
                        if reader.length != size or (after.st_size, after.st_mtime_ns) != (original.st_size, original.st_mtime_ns):
                            raise ValueError('SOURCE_CHANGED')
                        manifest['files'].append({'name': name, 'bytes': size, 'sha256': reader.digest.hexdigest()})
                for name, data in memory_sources.items():
                    total += len(data)
                    if not data or len(data) > limit_for(name) or total > MAX_TOTAL:
                        raise ValueError('SOURCE_LIMIT_EXCEEDED')
                    member = tarfile.TarInfo(name)
                    member.size = len(data)
                    member.mode = 0o600
                    archive.addfile(member, io.BytesIO(data))
                    manifest['files'].append({'name': name, 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()})
                manifest_bytes = json.dumps(manifest, separators=(',', ':')).encode()
                if len(manifest_bytes) > MAX_MANIFEST:
                    raise ValueError('MANIFEST_LIMIT_EXCEEDED')
                member = tarfile.TarInfo('manifest.json')
                member.size = len(manifest_bytes)
                member.mode = 0o600
                archive.addfile(member, io.BytesIO(manifest_bytes))
            destination.write(encryptor.finalize())
            destination.write(encryptor.tag)
            destination.flush()
            os.fsync(destination.fileno())
        # Link provides a no-overwrite publish on POSIX and Windows local disks.
        os.link(partial, output)
        partial.unlink()
    except BaseException:
        if opened_partial:
            partial.unlink(missing_ok=True)
        raise
    return {'version': 2, 'files': len(manifest['files']), 'plaintextBytes': total,
            'encryptedBytes': output.stat().st_size, 'recipientSha256': fingerprint(recipient),
            'sha256': file_hash(output)}


def file_hash(filename):
    digest = hashlib.sha256()
    with open(filename, 'rb') as source:
        while chunk := source.read(CHUNK):
            digest.update(chunk)
    return digest.hexdigest()


class DecryptReader(io.RawIOBase):
    def __init__(self, filename, private):
        self.source = open(filename, 'rb')
        size = os.fstat(self.source.fileno()).st_size
        if size > MAX_TOTAL + 32 * 1024 * 1024 or self.source.read(len(MAGIC)) != MAGIC:
            self.source.close()
            raise ValueError('BACKUP_FORMAT_INVALID')
        length_bytes = self.source.read(4)
        length = int.from_bytes(length_bytes, 'big')
        if len(length_bytes) != 4 or not 1 <= length <= 16384:
            self.source.close()
            raise ValueError('BACKUP_HEADER_INVALID')
        raw = self.source.read(length)
        header = json.loads(raw)
        nonce = base64.b64decode(header['nonce'], validate=True)
        if header.get('version') != 2 or header.get('recipientSha256') != fingerprint(private.public_key()) or len(nonce) != 12:
            self.source.close()
            raise ValueError('BACKUP_RECIPIENT_INVALID')
        key = private.decrypt(base64.b64decode(header['wrappedKey'], validate=True), oaep())
        if len(key) != 32:
            raise ValueError('BACKUP_KEY_INVALID')
        self.remaining = size - len(MAGIC) - 4 - length - 16
        if self.remaining < 1:
            raise ValueError('BACKUP_TRUNCATED')
        position = self.source.tell()
        self.source.seek(-16, os.SEEK_END)
        tag = self.source.read(16)
        self.source.seek(position)
        self.decryptor = Cipher(algorithms.AES(key), modes.GCM(nonce, tag)).decryptor()
        self.decryptor.authenticate_additional_data(MAGIC + length_bytes + raw)
        self.buffer = bytearray()
        self.finished = False

    def readable(self):
        return True

    def readinto(self, target):
        while not self.buffer and not self.finished:
            if self.remaining:
                chunk = self.source.read(min(CHUNK, self.remaining))
                if not chunk:
                    raise ValueError('BACKUP_TRUNCATED')
                self.remaining -= len(chunk)
                self.buffer.extend(self.decryptor.update(chunk))
            else:
                self.buffer.extend(self.decryptor.finalize())
                self.finished = True
        count = min(len(target), len(self.buffer))
        target[:count] = self.buffer[:count]
        del self.buffer[:count]
        return count

    def finish(self):
        scratch = bytearray(CHUNK)
        while self.readinto(scratch):
            pass

    def close(self):
        self.source.close()
        super().close()


def scan_archive(filename, private, destination=None):
    """Never call with destination until a complete verification pass succeeds."""
    files = []
    seen = set()
    manifest = None
    total = 0
    with DecryptReader(filename, private) as decrypted:
        with tarfile.open(fileobj=io.BufferedReader(decrypted), mode='r|gz') as archive:
            for member in archive:
                name = member.name
                if not member.isfile() or name in seen or len(seen) >= MAX_MEMBERS + 1:
                    raise ValueError('ARCHIVE_ENTRY_UNSAFE')
                seen.add(name)
                if name == 'manifest.json':
                    if not 1 <= member.size <= MAX_MANIFEST or manifest is not None:
                        raise ValueError('ARCHIVE_MANIFEST_INVALID')
                    manifest = json.load(archive.extractfile(member))
                    continue
                if manifest is not None or not valid_name(name) or not 1 <= member.size <= limit_for(name):
                    raise ValueError('ARCHIVE_PATH_OR_SIZE_INVALID')
                total += member.size
                if total > MAX_TOTAL:
                    raise ValueError('ARCHIVE_TOTAL_LIMIT_EXCEEDED')
                digest = hashlib.sha256()
                length = 0
                sink = None
                try:
                    if destination is not None:
                        target = Path(destination).joinpath(*name.split('/'))
                        target.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
                        descriptor = os.open(target, os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, 'O_NOFOLLOW', 0), 0o600)
                        sink = os.fdopen(descriptor, 'wb')
                    with archive.extractfile(member) as source:
                        while chunk := source.read(CHUNK):
                            length += len(chunk)
                            digest.update(chunk)
                            if sink is not None:
                                sink.write(chunk)
                finally:
                    if sink is not None:
                        sink.close()
                if length != member.size:
                    raise ValueError('ARCHIVE_ENTRY_TRUNCATED')
                files.append({'name': name, 'bytes': length, 'sha256': digest.hexdigest()})
        # tarfile can stop before consuming padding/trailing encrypted bytes. Always
        # drain and authenticate GCM before reporting a valid archive.
        decrypted.finish()
    if not isinstance(manifest, dict) or manifest.get('version') != 2 or manifest.get('files') != files:
        raise ValueError('ARCHIVE_MANIFEST_MISMATCH')
    return {'verified': True, 'files': len(files), 'plaintextBytes': total,
            'mediaFiles': sum(bool(MEDIA.fullmatch(item['name'])) for item in files),
            'includesConfig': any(item['name'] == 'config/production.json' for item in files),
            'includesDatabase': any(item['name'] == 'database/selected-schemas.dump' for item in files)}


def is_legacy(filename):
    with open(filename, 'rb') as source:
        return source.read(len(LEGACY_MAGIC)) == LEGACY_MAGIC


def legacy_scan(filename, private, destination=None):
    """Read the small migration-era snapshot with a portable RSA private key."""
    if Path(filename).stat().st_size > 256 * 1024 * 1024:
        raise ValueError('LEGACY_BACKUP_TOO_LARGE')
    saved = Path(filename).read_bytes()
    offset = len(LEGACY_MAGIC)
    if not saved.startswith(LEGACY_MAGIC) or len(saved) < offset + 2:
        raise ValueError('LEGACY_BACKUP_INVALID')
    length = int.from_bytes(saved[offset:offset + 2], 'big')
    start = offset + 2
    end = start + length + 12
    if not 256 <= length <= 1024 or len(saved) <= end + 16:
        raise ValueError('LEGACY_BACKUP_INVALID')
    key = private.decrypt(saved[start:start + length], oaep())
    data = AESGCM(key).decrypt(saved[end - 12:end], saved[end:], saved[:end])
    count = 0
    total = 0
    names = set()
    with tarfile.open(fileobj=io.BytesIO(data), mode='r|gz') as archive:
        for member in archive:
            name = member.name.removeprefix('./')
            if member.isdir() and (name in ('', '.') or OWNER.fullmatch(name)):
                continue
            canonical = 'media/' + name
            if not member.isfile() or not MEDIA.fullmatch(canonical) or canonical in names or count >= MAX_MEMBERS or not 1 <= member.size <= limit_for(canonical):
                raise ValueError('LEGACY_ARCHIVE_ENTRY_UNSAFE')
            total += member.size
            if total > MAX_TOTAL:
                raise ValueError('ARCHIVE_TOTAL_LIMIT_EXCEEDED')
            names.add(canonical)
            count += 1
            sink = None
            try:
                if destination is not None:
                    target = Path(destination).joinpath(*canonical.split('/'))
                    target.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
                    descriptor = os.open(target, os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, 'O_NOFOLLOW', 0), 0o600)
                    sink = os.fdopen(descriptor, 'wb')
                size = 0
                with archive.extractfile(member) as source:
                    while chunk := source.read(CHUNK):
                        size += len(chunk)
                        if sink is not None:
                            sink.write(chunk)
                if size != member.size:
                    raise ValueError('ARCHIVE_ENTRY_TRUNCATED')
            finally:
                if sink is not None:
                    sink.close()
    return {'verified': True, 'version': 1, 'files': count, 'mediaFiles': count,
            'plaintextBytes': total, 'includesConfig': False, 'includesDatabase': False,
            'legacyPerFileManifestPresent': False}


def verify_archive(filename, private):
    return legacy_scan(filename, private) if is_legacy(filename) else scan_archive(filename, private)


def extract_archive(filename, private, destination):
    verified = verify_archive(filename, private)
    destination = Path(destination).absolute()
    if destination.exists() or destination.is_symlink() or destination.parent.resolve() != destination.parent:
        raise ValueError('RESTORE_REQUIRES_NEW_DIRECTORY')
    destination.mkdir(mode=0o700)
    if os.name == 'nt':
        permissions = subprocess.run(['icacls', str(destination), '/inheritance:r', '/grant:r',
                                      getpass.getuser() + ':(OI)(CI)(F)'], capture_output=True, check=False)
        if permissions.returncode:
            destination.rmdir()  # Empty directory only; plaintext has not been written.
            raise ValueError('RESTORE_DIRECTORY_ACL_FAILED')
    if is_legacy(filename):
        legacy_scan(filename, private, destination)
    else:
        scan_archive(filename, private, destination)
    return {**verified, 'restored': True}


def dpapi_private(source, protected):
    import importlib.util
    spec = importlib.util.spec_from_file_location('oracle_recovery', Path(__file__).with_name('oracle-secure-key.py'))
    recovery = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(recovery)
    return load_private(source, recovery.dpapi(Path(protected).read_bytes(), True))


def database_payload(filename, private):
    """Internal binary pipe only: fully authenticate, then return bounded DB bytes."""
    report = verify_archive(filename, private)
    if report.get('version') == 1 or not report['includesDatabase']:
        raise ValueError('DATABASE_ARCHIVE_REQUIRED')
    values = {}
    with DecryptReader(filename, private) as decrypted:
        with tarfile.open(fileobj=io.BufferedReader(decrypted), mode='r|gz') as archive:
            for member in archive:
                if member.name in ['database/selected-schemas.dump', 'database/recovery-metadata.json']:
                    if member.name in values or not member.isfile() or member.size > EXTRAS[member.name]:
                        raise ValueError('DATABASE_PAYLOAD_INVALID')
                    values[member.name] = archive.extractfile(member).read()
        decrypted.finish()
    dump = values.get('database/selected-schemas.dump', b'')
    metadata = values.get('database/recovery-metadata.json', b'')
    if not dump.startswith(b'PGDMP') or not metadata:
        raise ValueError('DATABASE_PAYLOAD_INVALID')
    # Parse before passing to the isolated restore process. The JS caller then
    # separately validates expected schemas, roles, table checks and loopback.
    parsed = json.loads(metadata)
    if not isinstance(parsed, dict):
        raise ValueError('DATABASE_PAYLOAD_INVALID')
    return metadata, dump


def portable_key(source, protected, output, verify_archive_path=None):
    """Owner-interactive rewrap of existing RSA key; never writes a plaintext key."""
    if not sys.stdin.isatty():
        raise ValueError('INTERACTIVE_LOCAL_TERMINAL_REQUIRED')
    output = Path(output)
    if output.exists() or output.is_symlink():
        raise ValueError('PORTABLE_KEY_EXISTS')
    password = getpass.getpass('New portable recovery passphrase (16+ characters): ')
    confirm = getpass.getpass('Repeat portable recovery passphrase: ')
    if password != confirm or len(password) < 16:
        raise ValueError('PASSPHRASE_MISMATCH_OR_TOO_SHORT')
    key = dpapi_private(source, protected)
    encoded = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                serialization.BestAvailableEncryption(password.encode('utf8')))
    restored = serialization.load_pem_private_key(encoded, password.encode('utf8'))
    if fingerprint(restored.public_key()) != fingerprint(key.public_key()):
        raise ValueError('PORTABLE_KEY_ROUNDTRIP_FAILED')
    # Validate the owner's chosen ciphertext using the newly reloaded portable
    # key before publishing that key. No extra password prompt or plaintext
    # extraction is needed, and a bad archive cannot leave a partial export.
    archive_verification = verify_archive(verify_archive_path, restored) if verify_archive_path is not None else None
    output.parent.mkdir(parents=True, exist_ok=True)
    descriptor = os.open(output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    try:
        with os.fdopen(descriptor, 'wb') as destination:
            if os.name == 'nt':
                permissions = subprocess.run(['icacls', str(output), '/inheritance:r', '/grant:r',
                                              getpass.getuser() + ':(F)'], capture_output=True, check=False)
                if permissions.returncode:
                    raise ValueError('PORTABLE_KEY_ACL_FAILED')
            destination.write(encoded)
            destination.flush()
            os.fsync(destination.fileno())
    except BaseException:
        output.unlink(missing_ok=True)
        raise
    result = {'portableKeyCreated': True, 'encrypted': True, 'passphraseVerified': True,
              'recipientSha256': fingerprint(key.public_key()), 'dpapiRequiredForPortableCopy': False,
              'archiveVerifiedBeforeExport': archive_verification is not None}
    if archive_verification is not None:
        result['archiveVerification'] = archive_verification
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='action', required=True)
    create = commands.add_parser('create')
    create.add_argument('--media-root', help='Private upload root; omit for a separate database-only encrypted archive.')
    create.add_argument('--public-key', required=True)
    create.add_argument('--output', required=True)
    create.add_argument('--include', action='append', default=[], metavar='ALLOWLISTED_NAME=FILE')
    create.add_argument('--database-stdin', action='store_true', help='Receive pg_dump custom bytes from stdin, bounded to 256 MiB; never write them in plaintext.')
    create.add_argument('--database-framed-stdin', action='store_true', help='Internal pipe: four-byte metadata length, JSON metadata, then bounded pg_dump custom bytes.')
    for mode in ['verify', 'extract']:
        command = commands.add_parser(mode)
        command.add_argument('--archive', required=True)
        command.add_argument('--private-key', required=True)
        if mode == 'extract':
            command.add_argument('--destination', required=True)
    portable = commands.add_parser('portable-key')
    portable.add_argument('--source', required=True)
    portable.add_argument('--dpapi', required=True)
    portable.add_argument('--output', required=True)
    portable.add_argument('--verify-archive', help='Authenticate this encrypted archive with the new portable key before exporting it; no extraction or additional passphrase prompt.')
    for mode in ['database-payload', 'verify-dpapi']:
        internal = commands.add_parser(mode, help='Internal owner-PC task helper; never run database-payload in a visible terminal.')
        internal.add_argument('--archive', required=True)
        internal.add_argument('--dpapi-source', required=True)
        internal.add_argument('--dpapi', required=True)
    args = parser.parse_args()
    try:
        if args.action == 'create':
            extras = {}
            for entry in args.include:
                name, separator, filename = entry.partition('=')
                if not separator or name not in EXTRAS or name in extras:
                    raise ValueError('INCLUDE_NOT_ALLOWLISTED')
                extras[name] = Path(filename)
            payloads = {}
            if args.database_framed_stdin:
                if args.database_stdin:
                    raise ValueError('DATABASE_INPUT_AMBIGUOUS')
                raw_length = sys.stdin.buffer.read(4)
                metadata_length = int.from_bytes(raw_length, 'big')
                if len(raw_length) != 4 or not 1 <= metadata_length <= EXTRAS['database/recovery-metadata.json']:
                    raise ValueError('DATABASE_METADATA_INVALID')
                metadata = sys.stdin.buffer.read(metadata_length)
                if len(metadata) != metadata_length or not isinstance(json.loads(metadata), dict):
                    raise ValueError('DATABASE_METADATA_INVALID')
                payloads['database/recovery-metadata.json'] = metadata
                args.database_stdin = True
            if args.database_stdin:
                name = 'database/selected-schemas.dump'
                data = sys.stdin.buffer.read(EXTRAS[name] + 1)
                if not data.startswith(b'PGDMP') or len(data) > EXTRAS[name] or name in extras:
                    raise ValueError('DATABASE_DUMP_INVALID_OR_TOO_LARGE')
                payloads[name] = data
            result = create_archive(args.media_root, load_public(args.public_key), args.output, extras, payloads)
        elif args.action in ['database-payload', 'verify-dpapi']:
            key = dpapi_private(args.dpapi_source, args.dpapi)
            if args.action == 'verify-dpapi':
                result = verify_archive(args.archive, key)
            else:
                metadata, dump = database_payload(args.archive, key)
                sys.stdout.buffer.write(len(metadata).to_bytes(4, 'big'))
                sys.stdout.buffer.write(metadata)
                sys.stdout.buffer.write(dump)
                sys.stdout.buffer.flush()
                return 0
        elif args.action == 'portable-key':
            result = portable_key(args.source, args.dpapi, args.output, args.verify_archive)
        else:
            if not sys.stdin.isatty():
                raise ValueError('INTERACTIVE_LOCAL_TERMINAL_REQUIRED')
            password = getpass.getpass('Portable recovery key passphrase: ').encode('utf8')
            key = load_private(args.private_key, password)
            result = verify_archive(args.archive, key) if args.action == 'verify' else extract_archive(args.archive, key, args.destination)
        print(json.dumps(result))
    except Exception as error:
        # Crypto, tar and filesystem diagnostics can include private values/paths.
        code = str(error) if re.fullmatch(r'[A-Z0-9_]+', str(error)) else 'BACKUP_OR_RECOVERY_FAILED'
        print(json.dumps({'ok': False, 'code': code, 'rawDetailsWithheld': True}), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
