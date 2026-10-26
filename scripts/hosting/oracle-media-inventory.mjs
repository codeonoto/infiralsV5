import {readFileSync,writeFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
import pg from 'pg';
const env=parseEnv(readFileSync('.env.local','utf8'));
const ca=env.MEMBER_PROFILE_DATABASE_CA_PEM?.replaceAll('\\n','\n')||readFileSync(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8');
const url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if(!url.hostname.endsWith('.pooler.supabase.com'))throw Error('Unexpected database host');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const db=new pg.Client({connectionString:url.toString(),ssl:{ca,rejectUnauthorized:true},connectionTimeoutMillis:15000});
try {
 await db.connect();
 await db.query('begin read only');
 const buckets=(await db.query('select id,public from storage.buckets order by id')).rows;
 const objects=(await db.query("select name,metadata->>'size' as bytes from storage.objects where bucket_id='profile-media' order by name")).rows;
 const assets=(await db.query('select storage_key,status from member_profile.assets order by storage_key')).rows;
 await db.query('rollback');
 const valid=key=>/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/.test(key);
 if(objects.some(row=>!valid(row.name))||assets.some(row=>!valid(row.storage_key)))throw Error('Unexpected object key');
 const report={checkedAt:new Date().toISOString(),buckets,objects,assets};
 writeFileSync('output/oracle-migration-20261026/media-inventory.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({buckets,objects:objects.length,bytes:objects.reduce((sum,row)=>sum+Number(row.bytes||0),0),assets:assets.length,statuses:assets.reduce((result,row)=>(result[row.status]=(result[row.status]||0)+1,result),{})}));
} finally {await db.end();}
