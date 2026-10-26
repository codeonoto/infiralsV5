"""Encrypted Oracle SSH recovery key; unlock material stays protected by Windows DPAPI.

No private key or passphrase is printed or placed in the repository. This does
not grant server access: the public key must separately be authorized in OCI.
"""
import base64
import ctypes
from ctypes import wintypes
import getpass
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys

KEY = Path.home() / '.ssh' / 'infirals-oracle-migration-20261026'
PROTECTED = KEY.with_suffix('.dpapi')

class Blob(ctypes.Structure):
    _fields_ = [('length', wintypes.DWORD), ('data', ctypes.POINTER(ctypes.c_ubyte))]

def dpapi(data, decrypt=False):
    buffer = ctypes.create_string_buffer(data)
    source = Blob(len(data), ctypes.cast(buffer, ctypes.POINTER(ctypes.c_ubyte)))
    target = Blob()
    function = ctypes.windll.crypt32.CryptUnprotectData if decrypt else ctypes.windll.crypt32.CryptProtectData
    if not function(ctypes.byref(source), None, None, None, None, 1, ctypes.byref(target)):
        raise ctypes.WinError()
    try:
        return ctypes.string_at(target.data, target.length)
    finally:
        ctypes.windll.kernel32.LocalFree(target.data)

def private_write(filename, data):
    # Apply the current Windows user's ACL before writing any sensitive bytes.
    with open(filename, 'xb'):
        pass
    subprocess.run(['icacls', str(filename), '/inheritance:r', '/grant:r', getpass.getuser()+':(F)'], check=True, capture_output=True)
    filename.write_bytes(data)

def create():
    from cryptography.hazmat.primitives import serialization
    from cryptography.hazmat.primitives.asymmetric import rsa
    if KEY.exists() or PROTECTED.exists() or KEY.with_suffix('.pub').exists():
        raise RuntimeError('Recovery key already exists; refusing overwrite')
    password = secrets.token_urlsafe(48).encode('ascii')
    key = rsa.generate_private_key(public_exponent=65537, key_size=3072)
    encrypted = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.TraditionalOpenSSL, serialization.BestAvailableEncryption(password))
    public = key.public_key().public_bytes(serialization.Encoding.OpenSSH, serialization.PublicFormat.OpenSSH)
    protected = dpapi(password)
    if dpapi(protected, True) != password:
        raise RuntimeError('Windows DPAPI verification failed')
    KEY.parent.mkdir(exist_ok=True)
    private_write(KEY, encrypted)
    private_write(PROTECTED, protected)
    KEY.with_suffix('.pub').write_bytes(public+b' infirals-oracle-migration-20261026\n')
    print(json.dumps({'key':str(KEY),'encrypted':True,'unlock':'Windows DPAPI, current user only','publicKey':public.decode('ascii')}))

def load_key():
    import paramiko
    password = dpapi(PROTECTED.read_bytes(), True).decode('ascii')
    return paramiko.RSAKey.from_private_key_file(str(KEY), password=password)

if __name__ == '__main__':
    if sys.argv[1:] != ['create']:
        raise SystemExit('Usage: oracle-secure-key.py create')
    create()
