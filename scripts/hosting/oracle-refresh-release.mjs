import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
const ssh=['-i',path.join(process.env.USERPROFILE,'.ssh/infirals-oracle-20261025-secure'),'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','ubuntu@92.4.89.121'];
function run(command,input) {
  const result=spawnSync('ssh',[...ssh,command],{input,encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});
  if(result.status!==0)throw Error('Remote release refresh failed: '+result.stderr.slice(0,1500));
  return result.stdout;
}
for(const file of ['src/content/legal.ts','src/components/privacy/legal-document.tsx','src/components/site-insights.tsx']) {
  run(`sudo -u infirals tee /srv/infirals/releases/migration-20261026/${file} >/dev/null`,readFileSync('output/oracle-migration-20261026/candidate/'+file));
}
run('sudo python3 -',`import json\np='/etc/infirals/staging.json'\nwith open(p) as f: config=json.load(f)\nassert config['MEMBER_PROFILE_STORAGE_BACKEND']=='disk'\nassert config['MEMBER_PROFILE_ORIGIN']=='https://infirals.in'\nconfig['NEXT_PUBLIC_HOSTING_PLATFORM']='oracle'\nwith open(p,'w') as f: json.dump(config,f)\n`);
console.log('Three reviewed hosting files uploaded; Oracle analytics flag configured.');
