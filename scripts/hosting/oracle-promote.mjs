import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
const ssh=['-i',path.join(process.env.USERPROFILE,'.ssh/infirals-oracle-20261025-secure'),'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','ubuntu@92.4.89.121'];
function run(command,input) {
 const result=spawnSync('ssh',[...ssh,command],{input,encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});
 if(result.status!==0)throw Error('Promotion failed: '+result.stderr.slice(0,1000));
 return result.stdout;
}
for(const [source,target] of [['oracle-run.mjs','/srv/infirals/oracle-run.mjs'],['oracle-production.service','/etc/systemd/system/infirals.service'],['oracle-nginx.conf','/etc/nginx/sites-available/infirals']]) {
 run(`sudo tee ${target} >/dev/null`,readFileSync('scripts/hosting/'+source));
}
run('sudo python3 -',`import json,os,grp\nwith open('/etc/infirals/staging.json') as f: config=json.load(f)\nassert config['MEMBER_PROFILE_ORIGIN']=='https://infirals.in'\nassert config['MEMBER_PROFILE_STORAGE_BACKEND']=='disk'\nconfig['ACCOUNT_EMAIL_OUTBOX_ENABLED']='true'\nconfig['ACCOUNT_DELETION_WORKER_ENABLED']='false'\np='/etc/infirals/production.json'\nos.umask(0o077)\nwith open(p,'w') as f: json.dump(config,f)\nos.chown(p,0,grp.getgrnam('infirals').gr_gid)\nos.chmod(p,0o640)\n`);
console.log(run('set -eu; sudo nginx -t; sudo systemctl daemon-reload; sudo systemctl stop infirals-staging; if sudo systemctl start infirals; then sudo systemctl enable infirals; sudo systemctl disable infirals-staging; else sudo systemctl start infirals-staging; exit 1; fi; sudo systemctl reload nginx; systemctl is-active infirals nginx'));
