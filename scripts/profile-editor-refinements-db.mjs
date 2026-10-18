// Narrow, owner-authorized database update for the local editor. Never deploys the site.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import pg from 'pg';

const mode=process.argv[2];
if (!['--check','--apply'].includes(mode)) throw Error('MODE_REQUIRED');
const target='uvyolagblkpfmagfxskg';
const source=await fs.readFile('.env.local','utf8');
const env=Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([,key,value])=>[key,value.trim().replace(/^(['"])(.*)\1$/,'$2')]));
const url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if (env.NEXT_PUBLIC_SUPABASE_URL!==`https://${target}.supabase.co` || !((url.hostname.endsWith('.pooler.supabase.com')&&url.username===`postgres.${target}`)||url.hostname===`db.${target}.supabase.co`)) throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const ca=await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8');
const file='supabase/migrations/20261015060000_member_profile_notifications_gallery.sql';
const sql=await fs.readFile(file,'utf8');
const db=new pg.Client({connectionString:url.toString(),ssl:{ca,rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
let committed=false;
try {
 await db.connect();await db.query('begin');await db.query("set local lock_timeout='5s'");
 const fingerprint=async()=> (await db.query(`select (select md5(coalesce(string_agg(to_jsonb(c)::text,'' order by owner_id),'')) from member_profile.content c) content,
 (select md5(coalesce(string_agg(to_jsonb(l)::text,'' order by owner_id,id),'')) from member_profile.library l) library,
 (select md5(coalesce(string_agg(to_jsonb(s)::text,'' order by owner_id),'')) from member_profile.state s) state,
 (select to_jsonb(r) from member_profile.release_settings r where singleton) release`)).rows[0];
 const before=await fingerprint();
 await db.query(sql.replace(/^begin;\s*/,'').replace(/commit;\s*$/,''));
 const after=await fingerprint();if(JSON.stringify(before)!==JSON.stringify(after))throw Error('UNRELATED_DATA_CHANGED');
 const gallery=(await db.query("select id,asset_path from member_profile.gallery where id in ('killjoy','jett') order by id")).rows;
 if(gallery.length!==2)throw Error('GALLERY_MISSING');
 const privateOnly=(await db.query("select has_function_privilege('anon','member_profile.save_preferences(boolean,bigint,uuid,jsonb)','execute') anon,has_function_privilege('authenticated','member_profile.save_preferences(boolean,bigint,uuid,jsonb)','execute') member")).rows[0];
 if(privateOnly.anon||!privateOnly.member)throw Error('PERMISSION_MISMATCH');
 await db.query(mode==='--apply'?'commit':'rollback');committed=mode==='--apply';
 const evidence={date:new Date().toISOString(),status:committed?'APPLIED':'DRY_RUN_PASS',target,migration:file,sha256:createHash('sha256').update(sql).digest('hex'),gallery,permissions:privateOnly,existingContentLibraryStateAndReleasePreserved:true,websiteDeployment:false,githubPush:false};
 await fs.mkdir('docs/accounts/profile/evidence',{recursive:true});
 await fs.writeFile(`docs/accounts/profile/evidence/editor-refinements-db-${committed?'apply':'check'}-20261015.json`,JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify(evidence));
} catch(error) {
 await db.query('rollback').catch(()=>{});
 console.error(JSON.stringify({status:'FAIL',committed,code:error.code??'FAILED',message:/^[A-Z_]+$/.test(error.message)?error.message:'Diagnostic withheld'}));process.exitCode=1;
} finally {await db.end().catch(()=>{});}
