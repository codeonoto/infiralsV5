import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
// Explicit one-time, read-only observation; installs nothing on the host.
const ssh=path.join(process.env.WINDIR,'System32/OpenSSH/ssh.exe');
const result=spawnSync(ssh,['-i',path.join(process.env.USERPROFILE,'.ssh/infirals-oracle-20261025-secure'),'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=15','ubuntu@92.4.89.121','sudo -n python3 - --stdout'],{input:readFileSync('scripts/hosting/oracle-admin-observer.py','utf8'),encoding:'utf8',windowsHide:true,timeout:45000,maxBuffer:3*1024*1024});
if(result.status!==0){console.error('Observation failed; no production changes were made.');process.exit(1);}
const value=JSON.parse(result.stdout);
const directory='output/qa/admin-observer';mkdirSync(directory,{recursive:true});
const file=path.join(directory,'latest.json');
if(existsSync(file)){try{const old=JSON.parse(readFileSync(file,'utf8'));value.history=[...(old.history??[]).slice(-89),...value.history.slice(-1)];}catch{}}
writeFileSync(file+'.pending',JSON.stringify(value),{mode:0o600});renameSync(file+'.pending',file);
console.log(JSON.stringify({checkedAt:value.checkedAt,services:value.services.length,releases:value.deployment.releases.length,branches:value.deployment.branches.length,requests:value.traffic.requests,alerts:value.alerts.length}));
