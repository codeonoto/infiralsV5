import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {homedir} from 'node:os';
import path from 'node:path';

// Explicit production installation. Run only after the owner approves the timer.
if(!process.argv.includes('--install'))throw Error('Explicit --install and owner approval required.');
const files=Object.fromEntries(['oracle-admin-observer.py','infirals-admin-observer.service','infirals-admin-observer.timer'].map(name=>[name,readFileSync(new URL(name,import.meta.url)).toString('base64')]));
const script=`import base64,grp,json,os,subprocess
from pathlib import Path
files=json.loads(${JSON.stringify(JSON.stringify(files))})
updating=${process.argv.includes('--update')?'True':'False'}
directory=Path('/usr/local/lib/infirals')
snapshot=Path('/var/lib/infirals-admin-observer')
for item in [directory,snapshot]:
    if item.is_symlink(): raise SystemExit('Unexpected symlink')
    item.mkdir(parents=True,exist_ok=True)
group=grp.getgrnam('infirals').gr_gid
os.chown(snapshot,0,group);os.chmod(snapshot,0o750)
for name,data in files.items():
    target=directory/name if name.endswith('.py') else Path('/etc/systemd/system')/name
    if target.is_symlink(): raise SystemExit('Unexpected symlink')
    if target.exists() and not updating: raise SystemExit('Observer already exists; review before updating')
    if target.exists() and target.stat().st_uid != 0: raise SystemExit('Unexpected file owner')
for name,data in files.items():
    target=directory/name if name.endswith('.py') else Path('/etc/systemd/system')/name
    if target.exists():
        previous=target.with_suffix(target.suffix+'.previous')
        if previous.is_symlink(): raise SystemExit('Unexpected backup symlink')
        previous.write_bytes(target.read_bytes());os.chmod(previous,0o600)
    temporary=target.with_suffix(target.suffix+'.pending')
    if temporary.exists() or temporary.is_symlink(): raise SystemExit('Unexpected pending file')
    temporary.write_bytes(base64.b64decode(data));os.chmod(temporary,0o644);os.replace(temporary,target)
subprocess.run(['systemd-analyze','verify','/etc/systemd/system/infirals-admin-observer.service','/etc/systemd/system/infirals-admin-observer.timer'],check=True)
subprocess.run(['systemctl','daemon-reload'],check=True)
subprocess.run(['systemctl','enable','--now','infirals-admin-observer.timer'],check=True)
subprocess.run(['systemctl','start','infirals-admin-observer.service'],check=True)
print('Observer installed; sanitized snapshot is private to root and infirals.')
`;
const ssh=process.platform==='win32'?path.join(process.env.WINDIR,'System32/OpenSSH/ssh.exe'):'ssh';
const result=spawnSync(ssh,['-i',path.join(homedir(),'.ssh/infirals-oracle-20261025-secure'),'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=15','ubuntu@92.4.89.121','sudo -n python3 -'],{input:script,encoding:'utf8',windowsHide:true,timeout:60000,maxBuffer:10000});
if(result.status!==0){console.error('Observer installation failed. Inspect service state before retrying.');process.exitCode=1;}else console.log(result.stdout.trim());
