import fs from 'node:fs/promises';
import pg from 'pg';
const source=await fs.readFile('.env.local','utf8');
const env=Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([,key,value])=>[key,value.trim().replace(/^(['"])(.*)\1$/,'$2')]));
const target='uvyolagblkpfmagfxskg',url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if(env.NEXT_PUBLIC_SUPABASE_URL!==`https://${target}.supabase.co`||!((url.hostname.endsWith('.pooler.supabase.com')&&url.username===`postgres.${target}`)||url.hostname===`db.${target}.supabase.co`))throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const db=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
try{
 await db.connect();await db.query('begin');await db.query("set local lock_timeout='5s'");
 const check=(await db.query("select pg_get_constraintdef(oid) definition from pg_constraint where conrelid='member_profile.connection_flows'::regclass and conname='connection_flows_provider_check'")).rows[0]?.definition;
 if(!check?.includes('youtube'))throw Error('UNEXPECTED_CONSTRAINT');
 if(!check.includes('instagram'))await db.query((await fs.readFile('supabase/migrations/20261015154000_member_profile_instagram_connections.sql','utf8')).replace(/^begin;\s*/,'').replace(/commit;\s*$/,''));
 const result=(await db.query("select pg_get_constraintdef(oid) definition from pg_constraint where conrelid='member_profile.connection_flows'::regclass and conname='connection_flows_provider_check'")).rows[0];
 if(!result.definition.includes('instagram'))throw Error('VERIFY_FAILED');
 await db.query('commit');console.log(JSON.stringify({status:'APPLIED',target,instagramAllowed:true}));
}catch(error){await db.query('rollback').catch(()=>{});console.error(JSON.stringify({status:'FAIL',code:error.code??'FAILED'}));process.exitCode=1;}finally{await db.end().catch(()=>{});}
