// Narrow mobile-rank schema/catalog update. Never changes player progress or release settings.
import fs from 'node:fs/promises';
import pg from 'pg';
import {gameRankSystem} from '../src/lib/member-profile/game-rank-system.mjs';
import {syncCatalogRanks} from '../src/lib/member-profile/catalog-ranks.mjs';
const source=await fs.readFile('.env.local','utf8');
const env=Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([,key,value])=>[key,value.trim().replace(/^(['"])(.*)\1$/,'$2')]));
const target=new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname.split('.')[0],url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if(!((url.hostname.endsWith('.pooler.supabase.com')&&url.username==='postgres.'+target)||url.hostname==='db.'+target+'.supabase.co'))throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const db=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
const migration='20261016110000_member_profile_mobile_peak_ranks.sql';
let committed=false;
try{
 await db.connect();await db.query('begin');
 const rows=(await db.query('select game_id,title,category,metadata from member_profile.catalog')).rows;
 const ids=rows.filter(row=>['pubg-mobile','cod-mobile','free-fire'].includes(gameRankSystem({...row.metadata,id:row.game_id,name:row.title}))).map(row=>row.game_id);
 console.log(JSON.stringify({scope:'mobile-rank-save-guard-and-catalog',catalogEntries:ids.length,apply:process.argv.includes('--apply')}));
 const fingerprint=async()=> (await db.query("select md5(coalesce(string_agg(to_jsonb(l)::text,'' order by id),'')) digest from member_profile.library l")).rows[0].digest;
 const before=await fingerprint();
 const hold=(await db.query('select to_jsonb(s) data from member_profile.release_settings s')).rows;
 const permissions=(await db.query("select proacl::text acl,prosecdef security from pg_proc where oid='member_profile.save_library(jsonb,bigint,uuid)'::regprocedure")).rows;
 const sql=await fs.readFile('supabase/migrations/'+migration,'utf8');
 await db.query(sql);await syncCatalogRanks(db,ids);
 if(await fingerprint()!==before)throw Error('PLAYER_PROGRESS_CHANGED');
 if(JSON.stringify((await db.query('select to_jsonb(s) data from member_profile.release_settings s')).rows)!==JSON.stringify(hold))throw Error('RELEASE_SETTINGS_CHANGED');
 if(JSON.stringify((await db.query("select proacl::text acl,prosecdef security from pg_proc where oid='member_profile.save_library(jsonb,bigint,uuid)'::regprocedure")).rows)!==JSON.stringify(permissions))throw Error('PERMISSIONS_CHANGED');
 if(process.argv.includes('--apply')){
 await db.query("insert into supabase_migrations.schema_migrations(version,name,statements) values('20261016110000','member_profile_mobile_peak_ranks',$1) on conflict(version) do nothing",[[sql]]);
 await db.query('commit');committed=true;
 }else await db.query('rollback');
 console.log(JSON.stringify({status:committed?'APPLIED':'CHECKED_ROLLED_BACK',playerProgressUnchanged:true,releaseSettingsUnchanged:true,permissionsUnchanged:true}));
}catch(error){if(!committed)await db.query('rollback').catch(()=>{});console.error(JSON.stringify({status:'FAILED',code:/^[A-Z_0-9]+$/.test(error.code??'')?error.code:'DATABASE_CHECK_FAILED'}));process.exitCode=1;}
finally{await db.end();}
