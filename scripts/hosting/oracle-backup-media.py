"""Create an encrypted off-VM media backup and verify every restored file in memory."""
import hashlib
import io
import json
from pathlib import Path
import subprocess
import tarfile
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import os
import importlib.util

root = Path('output/oracle-migration-20261026')
destination = root / 'profile-media-backup.enc'
if destination.exists():
    raise RuntimeError('Backup already exists; refusing overwrite')
ssh = ['ssh', '-i', str(Path.home()/'.ssh/infirals-oracle-20261025-secure'), '-o', 'IdentitiesOnly=yes', '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes', 'ubuntu@92.4.89.121']
archive = subprocess.run(ssh+['sudo -u infirals tar -C /srv/infirals/shared/profile-media -czf - .'], check=True, capture_output=True).stdout
key, nonce = AESGCM.generate_key(bit_length=256), os.urandom(12)
public = serialization.load_ssh_public_key((Path.home()/'.ssh/infirals-oracle-migration-20261026.pub').read_bytes())
oaep = padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None)
wrapped = public.encrypt(key, oaep)
header = b'INFIRALS-MEDIA-1\n'+len(wrapped).to_bytes(2, 'big')+wrapped+nonce
destination.write_bytes(header+AESGCM(key).encrypt(nonce, archive, header))
# Restore from the persisted encrypted bytes, using the separately encrypted key.
spec = importlib.util.spec_from_file_location('recovery', 'scripts/hosting/oracle-secure-key.py')
recovery = importlib.util.module_from_spec(spec)
spec.loader.exec_module(recovery)
private = serialization.load_pem_private_key(recovery.KEY.read_bytes(), password=recovery.dpapi(recovery.PROTECTED.read_bytes(), True))
saved = destination.read_bytes()
offset = len(b'INFIRALS-MEDIA-1\n')
length = int.from_bytes(saved[offset:offset+2], 'big')
start = offset+2
restored_key = private.decrypt(saved[start:start+length], oaep)
end = start+length+12
restored = AESGCM(restored_key).decrypt(saved[end-12:end], saved[end:], saved[:end])
expected = {row['key']:row['sha256'] for row in json.loads((root/'media-copy.json').read_text())['files']}
actual = {}
with tarfile.open(fileobj=io.BytesIO(restored), mode='r:gz') as tar:
    for member in tar:
        if member.isdir():
            continue
        if not member.isfile():
            raise RuntimeError('Unexpected backup entry')
        actual[member.name.removeprefix('./')] = hashlib.sha256(tar.extractfile(member).read()).hexdigest()
if actual != expected:
    raise RuntimeError('Backup restore manifest mismatch')
report = {'encrypted':True, 'offVm':True, 'restoredFiles':len(actual), 'allHashesMatch':True, 'portableRecoveryRequires':'encrypted recovery private key and its unlock material; current unlock is Windows-user DPAPI'}
(root/'media-backup-verification.json').write_text(json.dumps(report, indent=2))
print(json.dumps(report))
