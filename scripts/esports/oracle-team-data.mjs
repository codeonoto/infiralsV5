import {spawnSync} from 'node:child_process';
import {homedir} from 'node:os';
import path from 'node:path';
import pg from 'pg';

export async function oracleTeamDatabase(){
 const ssh=process.platform==='win32'?path.join(process.env.WINDIR,'System32/OpenSSH/ssh.exe'):'ssh';
 const remote=spawnSync(ssh,['-i',process.env.INFIRALS_ORACLE_SSH_KEY||path.join(homedir(),'.ssh/infirals-oracle-20261025-secure'),'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=15',process.env.INFIRALS_ORACLE_SSH_HOST||'ubuntu@92.4.89.121','sudo -n python3 -'],{input:"import json\nd=json.load(open('/etc/infirals/production.json'))\nprint(json.dumps({'url':d['ESPORTS_STUDIO_DATABASE_URL']}))\n",encoding:'utf8',windowsHide:true,timeout:20000});
 if(remote.status!==0)throw Error('Oracle configuration unavailable.');
 const url=new URL(JSON.parse(remote.stdout).url);url.hostname='127.0.0.1';url.port='55435';
 for(const key of [...url.searchParams.keys()])if(key.toLowerCase().startsWith('ssl')||key==='options')url.searchParams.delete(key);
 const client=new pg.Client({connectionString:url.href,connectionTimeoutMillis:8000});await client.connect();return client;
}

export function oracleOperatorSql(sql){
 const ssh=process.platform==='win32'?path.join(process.env.WINDIR,'System32/OpenSSH/ssh.exe'):'ssh';
 const result=spawnSync(ssh,['-i',process.env.INFIRALS_ORACLE_SSH_KEY||path.join(homedir(),'.ssh/infirals-oracle-20261025-secure'),'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=15',process.env.INFIRALS_ORACLE_SSH_HOST||'ubuntu@92.4.89.121','sudo -n docker exec -i supabase-db psql -U supabase_admin -d postgres -XqAt -v ON_ERROR_STOP=1'],{input:sql,encoding:'utf8',windowsHide:true,timeout:60000,maxBuffer:1024*1024});
 if(result.status!==0)throw Error('Operator transaction failed: '+result.stderr.slice(0,1200));
 return result.stdout.trim();
}
