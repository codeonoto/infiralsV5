import {readFileSync,writeFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {createClient} from '@supabase/supabase-js';
import path from 'node:path';
const env=parseEnv(readFileSync('.env.local','utf8'));
const inventory=JSON.parse(readFileSync('output/oracle-migration-20261026/media-inventory.json','utf8'));
const bucket=createClient(env.NEXT_PUBLIC_SUPABASE_URL,env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}}).storage.from('profile-media');
const ssh=['-i',path.join(process.env.USERPROFILE,'.ssh/infirals-oracle-20261025-secure'),'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','ubuntu@92.4.89.121'];
const report=[];
for(const object of inventory.objects) {
 const key=object.name;
 if(!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/.test(key))throw Error('Invalid object key');
 const result=await bucket.download(key);
 if(result.error)throw Error('Source media download failed');
 const bytes=Buffer.from(await result.data.arrayBuffer());
 if(bytes.length!==Number(object.bytes))throw Error('Source size mismatch');
 const hash=createHash('sha256').update(bytes).digest('hex');
 const owner=key.split('/')[0],base='/srv/infirals/shared/profile-media';
 const command=`sudo -u infirals sh -c 'umask 077; mkdir -p ${base}/${owner}; if test -e ${base}/${key}; then cat >/dev/null; else cat > ${base}/${key}; fi; sha256sum ${base}/${key}'`;
 const copied=spawnSync('ssh',[...ssh,command],{input:bytes,maxBuffer:1024*1024,windowsHide:true});
 if(copied.status!==0||copied.stdout.toString().split(/\s/)[0]!==hash)throw Error('Destination media verification failed');
 report.push({key,bytes:bytes.length,sha256:hash});
 bytes.fill(0);
}
writeFileSync('output/oracle-migration-20261026/media-copy.json',JSON.stringify({copiedAt:new Date().toISOString(),sourceDeleted:false,files:report},null,2));
console.log(JSON.stringify({copied:report.length,bytes:report.reduce((sum,file)=>sum+file.bytes,0),sha256Matches:true,sourceDeleted:false}));
