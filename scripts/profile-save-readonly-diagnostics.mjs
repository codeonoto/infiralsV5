// Read-only diagnosis for the named profile. Never saves profiles or changes database objects.
import fs from 'node:fs/promises';
import pg from 'pg';
import { profile } from '../src/lib/member-profile/validation.mjs';

const username=process.argv[2];
if(!/^[a-z0-9][a-z0-9_]{2,23}$/.test(username||''))throw Error('USERNAME_REQUIRED');
const source=await fs.readFile('.env.local','utf8');
const env=Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([,key,value])=>[key,value.trim().replace(/^(['"])(.*)\1$/,'$2')]));
const target='uvyolagblkpfmagfxskg',url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if(env.NEXT_PUBLIC_SUPABASE_URL!==`https://${target}.supabase.co`||!((url.hostname.endsWith('.pooler.supabase.com')&&url.username===`postgres.${target}`)||url.hostname===`db.${target}.supabase.co`))throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const ca=await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8');
const db=new pg.Client({connectionString:url.toString(),ssl:{ca,rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:10000});
try{
  await db.connect();await db.query('begin read only');
  if(process.argv.includes('--uploads')) {
    const member=(await db.query('select user_id from public.account_profiles where username=$1',[username])).rows[0];
    if(!member)throw Error('PROFILE_NOT_FOUND');
    const budgets=(await db.query('select * from member_profile.budgets where singleton')).rows[0];
    const counters=(await db.query(`select case when scope=$1 then 'member-hour' when scope=$2 then 'upload-day' else scope end as scope,used from member_profile.request_counters where (scope in ('global',$1) and window_start=date_trunc('hour',now())) or (scope=$2 and window_start=date_trunc('day',now()))`,[member.user_id,'upload:'+member.user_id])).rows;
    const assets=(await db.query(`select kind,status,count(*)::int as count,sum(reserved_bytes)::text as reserved_bytes,count(*) filter(where attached_at is null)::int as unattached,count(*) filter(where expires_at<now())::int as expired from member_profile.assets where owner_id=$1 group by kind,status`,[member.user_id])).rows;
    const globalBytes=(await db.query("select coalesce(sum(reserved_bytes),0)::text as reserved_bytes from member_profile.assets where status<>'deleted'")).rows[0];
    const release=(await db.query("select enabled,processing_global_hour,private_data_bytes,receipt_bytes from member_profile.release_settings where singleton")).rows[0];
    const releaseCounters=(await db.query("select kind,used from member_profile.release_counters where (kind='processing' and window_start=date_trunc('hour',now())) or kind in ('private-bytes','receipt-bytes')")).rows;
    const attempts=(await db.query(`select operation,count(*)::int as count from member_profile.operations where owner_id=$1 and created_at>=date_trunc('day',now()) and (operation='asset' or (operation='admission' and input_hash=sha256(convert_to(jsonb_build_object('category','upload_processing')::text,'UTF8')))) group by operation`,[member.user_id])).rows;
    await db.query('rollback');console.log(JSON.stringify({readOnly:true,budgets,counters,assets,globalBytes,release,releaseCounters,attempts,profileValuesDisclosed:false}));
    await db.end();process.exit(0);
  }
  const policy=(await db.query(`select strpos(pg_get_functiondef('member_profile.save_profile(jsonb,bigint,uuid)'::regprocedure),'DOB_IMMUTABLE')>0 as saved_dob_immutable,
    exists(select 1 from pg_attribute where attrelid='member_profile.content'::regclass and attname='dob_changes' and not attisdropped) as corrections_installed`)).rows[0];
  const saved=(await db.query('select c.data from member_profile.content c join public.account_profiles a on a.user_id=c.owner_id where a.username=$1',[username])).rows[0];
  let savedProfileValidation='NO_SAVED_PROFILE';
  if(saved){try{profile(saved.data);savedProfileValidation='PASS';}catch(error){savedProfileValidation=error.code||'VALIDATION_FAILED';}}
  await db.query('rollback');
  console.log(JSON.stringify({readOnly:true,policy,savedProfileValidation,profileValuesDisclosed:false}));
}catch(error){await db.query('rollback').catch(()=>{});console.error(JSON.stringify({status:'FAIL',code:error.code||'FAILED',message:/^[A-Z_]+$/.test(error.message)?error.message:'Diagnostic withheld'}));process.exitCode=1;}
finally{await db.end().catch(()=>{});}
