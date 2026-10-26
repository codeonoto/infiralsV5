"""Approved temporary OCI serial connection using an encrypted local RSA key."""
import base64
import hashlib
import importlib.util
from pathlib import Path
import select
import socket
import sys

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'output/oracle-migration-20261026/python-packages'))
import paramiko

spec=importlib.util.spec_from_file_location('oracle_key',Path(__file__).with_name('oracle-secure-key.py'))
key_module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(key_module)
key=key_module.load_key()
gateway='instance-console.ap-mumbai-1.oci.oraclecloud.com'
connection='ocid1.instanceconsoleconnection.oc1.ap-mumbai-1.anrg6ljrkp64csacrxvxqmlexlee3okmugkjow6yneyiylmhwti5ccztauga'
instance='ocid1.instance.oc1.ap-mumbai-1.anrg6ljrkp64csacyqthl6mqvtwzuqi3r332tqahmqwad3nsqs5476yezota'
expected='SHA256:q5lMqXlZt5sGURe6Z5OuNqbfR3asksulWv3t4GokMy0'
# First observed through the fingerprint-verified, instance-scoped OCI gateway.
# This inner console service has its own key, distinct from the outer gateway.
expected_inner='SHA256:5Ow8WgIyZqB+2Cfvp+aNzFmMCHU3yRLiKkuvnkvL40E'

def fingerprint(key):
    return 'SHA256:'+base64.b64encode(hashlib.sha256(key.asbytes()).digest()).decode('ascii').rstrip('=')

outer=paramiko.Transport(socket.create_connection((gateway,443),timeout=20))
outer.start_client(timeout=20)
if fingerprint(outer.get_remote_server_key())!=expected:
    raise RuntimeError('OCI_CONSOLE_HOST_KEY_MISMATCH')
outer.auth_publickey(connection,key)
channel=outer.open_channel('direct-tcpip',(instance,22),('127.0.0.1',0),timeout=20)
inner=paramiko.Transport(channel)
inner.start_client(timeout=20)
if fingerprint(inner.get_remote_server_key())!=expected_inner:
    raise RuntimeError('OCI_INNER_CONSOLE_HOST_KEY_MISMATCH: '+fingerprint(inner.get_remote_server_key()))
print('Console SSH service:',inner.remote_version,'extensions:',inner.server_extensions,flush=True)
inner.auth_publickey('onoto',key)
session=inner.open_session(timeout=20)
session.get_pty(term='vt100',width=140,height=45)
session.invoke_shell()
print('OCI serial console connected; gateway host keys verified',flush=True)
# Console input is base64 per line so Escape, Ctrl-X and other boot keys survive
# Windows pipes without line-editor interpretation. Decoded bytes go only to OCI.
import threading
def input_loop():
    for line in sys.stdin:
        if line.strip():session.send(base64.b64decode(line.strip()))
threading.Thread(target=input_loop,daemon=True).start()
try:
    while True:
        data=session.recv(32768)
        if not data:break
        sys.stdout.write(data.decode('utf8',errors='replace'))
        sys.stdout.flush()
finally:
    session.close();inner.close();outer.close()
