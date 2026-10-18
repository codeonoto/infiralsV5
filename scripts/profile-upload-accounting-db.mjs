// Exact-target quota bug repair. --check is read-only; --apply is an atomic,
// receipt-proven accounting correction, never a limit increase or blanket reset.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import pg from 'pg';

const mode=process.argv[2],username=process.argv[3];
if(!['--check','--apply'].includes(mode)||!/^onototest23$/.test(username??''))throw Error('EXACT_MODE_AND_PROFILE_REQUIRED');
const target='uvyolagblkpfmagfxskg';
const source=await fs.readFile('.env.local','utf8');
const env=Object.fromEntries([...source.matchAll(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/gm)].map(([,key,value])=>[key,value.trim().replace(/^(['"])(.*)\1$/,'$2')]));
const url=new URL(env.PROFILE_RELEASE_DATABASE_URL);
if(env.NEXT_PUBLIC_SUPABASE_URL!==`https://${target}.supabase.co`||!((url.hostname.endsWith('.pooler.supabase.com')&&url.username===`postgres.${target}`)||url.hostname===`db.${target}.supabase.co`))throw Error('TARGET_MISMATCH');
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const ca=await fs.readFile(env.MEMBER_PROFILE_DATABASE_CA_FILE,'utf8');
const sql=await fs.readFile('supabase/migrations/20261015085257_member_profile_upload_admission_accounting.sql','utf8');
const db=new pg.Client({connectionString:url.toString(),ssl:{ca,rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:15000});
function operationKey(owner,key,stage){const h=createHash('sha256').update(owner+'\0'+key+'\0'+stage).digest('hex');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20,32)}`;}
try {
  await db.connect();await db.query(mode==='--check'?'begin read only':'begin');
  await db.query("set local lock_timeout='5s'");
  const member=(await db.query('select user_id from public.account_profiles where username=$1'+(mode==='--apply'?' for update':''),[username])).rows[0];
  if(!member)throw Error('PROFILE_NOT_FOUND');
  if(mode==='--apply') {
    // Account first, then budget/release locks, matching upload admission order.
    await db.query('select singleton from member_profile.budgets where singleton for update');
    await db.query('select singleton from member_profile.release_settings where singleton for update');
  }
  const owner=member.user_id,repairKey=operationKey(owner,'20261015','upload-quota-repair');
  const oldRepair=(await db.query("select result from member_profile.operations where owner_id=$1 and request_key=$2 and operation='upload_quota_repair'",[owner,repairKey])).rows[0];
  const counters=(await db.query("select used from member_profile.request_counters where scope=$1 and window_start=date_trunc('day',now())"+(mode==='--apply'?' for update':''),['upload:'+owner])).rows[0];
  const keys=(await db.query("select request_key from member_profile.operations where owner_id=$1 and operation='upload_http' and created_at>=date_trunc('day',now())",[owner])).rows;
  let duplicates=0;
  for(const {request_key:key} of keys) {
    const pair=(await db.query(`select exists(select 1 from member_profile.operations where owner_id=$1 and request_key=$2 and operation='admission' and input_hash=sha256(convert_to(jsonb_build_object('category','upload_processing')::text,'UTF8')) and created_at>=date_trunc('day',now())) and exists(select 1 from member_profile.operations where owner_id=$1 and request_key=$3 and operation='asset' and created_at>=date_trunc('day',now())) as duplicated`,[owner,operationKey(owner,key,'admission:upload_processing'),operationKey(owner,key,'reserve')])).rows[0];
    if(pair.duplicated)duplicates++;
  }
  const before=Number(counters?.used??0),after=oldRepair?before:before-duplicates;
  if(after<0)throw Error('COUNTER_EVIDENCE_MISMATCH');
  const fingerprint=async()=>JSON.stringify((await db.query(`select
    (select md5(coalesce(string_agg(to_jsonb(c)::text,'' order by owner_id),'')) from member_profile.content c) content,
    (select md5(coalesce(string_agg(to_jsonb(s)::text,'' order by owner_id),'')) from member_profile.state s) state,
    (select md5(coalesce(string_agg(to_jsonb(a)::text,'' order by id),'')) from member_profile.assets a) assets,
    (select md5(coalesce(string_agg(to_jsonb(a)::text,'' order by asset_id),'')) from member_profile.attachments a) attachments,
    (select to_jsonb(b) from member_profile.budgets b where singleton) budgets,
    (select to_jsonb(r) from member_profile.release_settings r where singleton) release`)).rows[0]);
  const preserved=await fingerprint();
  if(mode==='--apply') {
    await db.query(sql.replace(/^([\s\S]*?)begin;\s*/,'').replace(/commit;\s*$/,''));
    if(!oldRepair&&duplicates>0) {
      await db.query("update member_profile.request_counters set used=$2 where scope=$1 and window_start=date_trunc('day',now())",['upload:'+owner,after]);
      await db.query("insert into member_profile.operations(owner_id,request_key,operation,input_hash,result) values($1,$2,'upload_quota_repair',sha256(convert_to('receipt-proven-double-count-20261015','UTF8')),$3)",[owner,repairKey,JSON.stringify({before,after,duplicates,day:new Date().toISOString().slice(0,10)})]);
    }
    if(await fingerprint()!==preserved)throw Error('PROFILE_ASSETS_OR_LIMITS_CHANGED');
  }
  const installed=(await db.query("select to_regprocedure('member_profile.reserve_admitted_asset(text,text,bigint,bigint,uuid,uuid)') is not null as ready")).rows[0].ready;
  if(mode==='--apply'&&!installed)throw Error('UPLOAD_FUNCTION_MISSING');
  await db.query(mode==='--apply'?'commit':'rollback');
  console.log(JSON.stringify({target,mode,status:'PASS',uploadFunctionInstalled:installed,dailyCounterBefore:before,dailyCounterAfter:after,provenDuplicateCharges:duplicates,alreadyRepaired:Boolean(oldRepair),migrationSha256:createHash('sha256').update(sql).digest('hex'),profileAndAssetsPreserved:true,limitsUnchanged:true}));
}catch(error){await db.query('rollback').catch(()=>{});console.error(JSON.stringify({status:'FAIL',code:error.code??'FAILED',message:/^[A-Z_]+$/.test(error.message)?error.message:'Diagnostic withheld'}));process.exitCode=1;}
finally{await db.end().catch(()=>{});}
