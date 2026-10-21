// Explicitly authorized, single-migration apply. Never prints connection secrets.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import pg from 'pg';
import {defaultPosterLayout,parsePosterLayout} from '../src/lib/member-profile/poster-layout.mjs';

const mode=process.argv[2];
if(!['--inspect','--check','--apply'].includes(mode))throw Error('MODE_REQUIRED');
const target='uvyolagblkpfmagfxskg';
const source=await fs.readFile('.env.local','utf8');
function setting(key) {
  const matches=[...source.matchAll(new RegExp('^\\s*'+key+'\\s*=\\s*(.*)$','gm'))];
  if(matches.length!==1)throw Error('CONFIGURATION_NOT_UNIQUE');
  return matches[0][1].trim().replace(/^(['"])(.*)\1$/,'$2');
}
if(setting('NEXT_PUBLIC_SUPABASE_URL')!==`https://${target}.supabase.co`||setting('MEMBER_PROFILE_AUTH_URL')!==`https://${target}.supabase.co`)throw Error('TARGET_MISMATCH');
for(const [key,role] of [['MEMBER_PROFILE_DATABASE_URL','member_profile_adapter'],['PROFILE_RELEASE_DATABASE_URL','postgres']]) {
  const checked=new URL(setting(key));
  if(!((checked.hostname.endsWith('.pooler.supabase.com')&&checked.username===`${role}.${target}`)||(checked.hostname===`db.${target}.supabase.co`&&checked.username===role))||!['','/postgres'].includes(checked.pathname))throw Error('TARGET_MISMATCH');
}
const url=new URL(setting('PROFILE_RELEASE_DATABASE_URL'));
for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
const caValue=source.match(/^\s*MEMBER_PROFILE_DATABASE_CA_PEM\s*=\s*(.*)$/m)?.[1]?.trim().replace(/^(['"])(.*)\1$/,'$2').replaceAll('\\n','\n');
const ca=caValue||await fs.readFile(setting('MEMBER_PROFILE_DATABASE_CA_FILE'),'utf8');
const db=new pg.Client({connectionString:url.toString(),ssl:{ca,rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:20000});
const migration='supabase/migrations/20261021140004_member_profile_poster_scale.sql';
const sql=await fs.readFile(migration,'utf8');
const expected=Object.fromEntries([...sql.matchAll(/create (?:or replace )?function member_profile\.([a-z_]+)\([\s\S]*?as \$\$([\s\S]*?)\$\$;/g)].map(([,name,body])=>[name,body.replaceAll('\r\n','\n').trim()]));
if(Object.keys(expected).length!==1)throw Error('MIGRATION_PARSE_FAILED');
const signatures=['normalize_profile(jsonb,uuid,boolean)','project_profile(uuid,jsonb)','normalize_poster_layout(jsonb)','normalize_profile_before_poster_layout(jsonb,uuid,boolean)','project_profile_before_poster_layout(uuid,jsonb)'];
const definitions=async()=>(await db.query(`select p.proname name,pg_get_functiondef(p.oid) definition,p.prosrc body,p.proacl::text acl,pg_get_userbyid(p.proowner) owner,p.prosecdef security_definer
 from pg_proc p where p.oid=any(array(select to_regprocedure('member_profile.'||s) from unnest($1::text[]) s)) order by p.proname`,[signatures])).rows;
const fingerprint=async()=>{
  const tables=['public.account_profiles','member_profile.content','member_profile.state','member_profile.overviews','member_profile.library','member_profile.assets','member_profile.preferences','member_profile.release_settings'];
  const values={};
  for(const table of tables)values[table]=(await db.query(`select count(*)::int count,md5(coalesce(string_agg(value,'' order by value),'')) hash from (select to_jsonb(t)::text value from ${table} t) rows`)).rows[0];
  return values;
};
const bodiesMatch=rows=>Object.entries(expected).every(([name,body])=>rows.find(r=>r.name===name)?.body.replaceAll('\r\n','\n').trim()===body);
let committed=false;
try {
  await db.connect();
  await db.query(mode==='--inspect'?'begin read only':'begin isolation level repeatable read');
  await db.query("set local lock_timeout='5s'");
  const identity=(await db.query('select current_user role,current_database() database')).rows[0];
  if(identity.role!=='postgres'||identity.database!=='postgres')throw Error('DATABASE_IDENTITY_MISMATCH');
  const original=await definitions();
  const applied=bodiesMatch(original);
  if(original.length!==5)throw Error('UNEXPECTED_FUNCTION_STATE');
  const priorSQL=await fs.readFile('supabase/migrations/20261021140003_member_profile_poster_connections.sql','utf8');
  const priorBody=/create (?:or replace )?function member_profile\.normalize_poster_layout\([\s\S]*?as \$\$([\s\S]*?)\$\$;/.exec(priorSQL)?.[1].replaceAll('\r\n','\n').trim();
  if(!applied&&original.find(row=>row.name==='normalize_poster_layout')?.body.replaceAll('\r\n','\n').trim()!==priorBody)throw Error('UNEXPECTED_FUNCTION_STATE');
  const before=await fingerprint();
  const historyPresent=(await db.query("select to_regclass('supabase_migrations.schema_migrations') is not null value")).rows[0].value;
  const history=historyPresent?(await db.query("select version,name,statements from supabase_migrations.schema_migrations where version='20261021140004'")).rows[0]:null;
  if(history&&(history.name!=='member_profile_poster_scale'||history.statements&&history.statements.join('\n')!==sql))throw Error('MIGRATION_HISTORY_MISMATCH');
  if(mode==='--inspect') {
    await db.query('rollback');
    console.log(JSON.stringify({target,status:applied?'ALREADY_APPLIED':'PENDING',configuredRuntimeMatches:true,role:identity.role,profiles:before['member_profile.content'].count,functionNames:original.map(row=>row.name),functionsOwnedByPostgres:original.every(row=>row.owner==='postgres'),migrationHistoryAvailable:historyPresent,migrationHistoryRecorded:Boolean(history)}));
  } else {
    await db.query("select pg_advisory_xact_lock(hashtext('infirals:poster-layout:20261021140004'))");
    const beforeFunctionsSha256=createHash('sha256').update(JSON.stringify(original)).digest('hex');
    if(mode==='--apply'&&!applied) {
      const reviewed=JSON.parse(await fs.readFile('docs/accounts/profile/evidence/poster-scale-db-check-20261021.json','utf8'));
      if(reviewed.status!=='DRY_RUN_PASS'||reviewed.target!==target||reviewed.sha256!==createHash('sha256').update(sql).digest('hex')||reviewed.beforeFunctionsSha256!==beforeFunctionsSha256)throw Error('DRY_RUN_OR_FUNCTION_REVIEW_REQUIRED');
    }
    if(!applied) {
      // Contains function definitions/ACLs only, never member rows or secrets.
      await fs.writeFile('docs/accounts/profile/evidence/poster-scale-functions-before-20261021.json',JSON.stringify({at:new Date().toISOString(),target,functions:original},null,2)+'\n');
      await db.query(sql.replace(/\bbegin;\s*/,'').replace(/commit;\s*$/,''));
    }
    const current=await definitions();
    const layout=defaultPosterLayout();layout.layers[0].scale=1.25;layout.layers[1].scale=.6;layout.layers.reverse();layout.layers[0].rotation=-12;layout.layers[0].hidden=true;layout.gradient={start:"#aabbcc",end:"#ddeeff"};
    const normalized=(await db.query('select member_profile.normalize_poster_layout($1) value',[JSON.stringify(layout)])).rows[0].value;
    const sameLayout=isDeepStrictEqual(normalized,parsePosterLayout(layout));
    await db.query('savepoint invalid_layout');
    let invalidRejected=false;
    try { await db.query('select member_profile.normalize_poster_layout($1)',[JSON.stringify({...layout,privateData:'CANARY'})]); }
    catch(error) { invalidRejected=['22023','P0001'].includes(error.code); }
    await db.query('rollback to savepoint invalid_layout');
    const helpersPrivate=(await db.query(`select bool_and(not has_function_privilege(r,to_regprocedure('member_profile.'||s),'execute')) value
      from unnest(array['anon','authenticated','service_role']) r cross join unnest($1::text[]) s`,[signatures])).rows[0].value;
    // Projection calls stay read-only: compare every current saved profile's
    // existing public fields with the previous projector, without rebuilding rows.
    const projections=(await db.query(`select count(*)::int count,bool_and(
      member_profile.project_profile(c.owner_id,c.data)-'posterLayout'=member_profile.project_profile_before_poster_layout(c.owner_id,c.data-'posterLayout')
      and member_profile.project_profile(c.owner_id,c.data)->'posterLayout'=member_profile.normalize_poster_layout(c.data->'posterLayout')) preserved
      from member_profile.content c`)).rows[0];
    const checks={functionBodiesMatch:bodiesMatch(current),otherFunctionsUnchanged:isDeepStrictEqual(current.filter(r=>r.name!=="normalize_poster_layout"),original.filter(r=>r.name!=="normalize_poster_layout")),functionsOwnedByPostgres:current.every(row=>row.owner==='postgres'),helperPermissionsPrivate:helpersPrivate,layoutRoundTrip:sameLayout,invalidLayoutRejected:invalidRejected,publicFieldsPreserved:projections.count===0||projections.preserved,savedRowsAndReleaseSettingsUnchanged:JSON.stringify(before)===JSON.stringify(await fingerprint())};
    if(!Object.values(checks).every(Boolean))throw Error('VERIFICATION_FAILED');
    if(!historyPresent)throw Error('MIGRATION_HISTORY_UNAVAILABLE');
    if(!history)await db.query('insert into supabase_migrations.schema_migrations(version,name,statements) values($1,$2,$3)',['20261021140004','member_profile_poster_scale',[sql]]);
    await db.query(mode==='--apply'?'commit':'rollback');
    committed=mode==='--apply';
    if(committed&&!bodiesMatch(await definitions()))throw Error('POST_COMMIT_VERIFICATION_FAILED');
    const result={at:new Date().toISOString(),target,status:committed?applied?'ALREADY_APPLIED':'APPLIED':'DRY_RUN_PASS',migration,sha256:createHash('sha256').update(sql).digest('hex'),beforeFunctionsSha256,checks,profilesChecked:projections.count,verifiedAfterCommit:committed,migrationHistoryRecorded:committed,migrationHistoryAdded:committed&&!history,memberRowsModified:false,publicRowsRebuilt:false,websiteDeployment:false,githubPush:false};
    await fs.writeFile(`docs/accounts/profile/evidence/poster-scale-db-${committed&&applied?'history':mode.slice(2)}-20261021.json`,JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify(result));
  }
} catch(error) {
  await db.query('rollback').catch(()=>{});
  console.error(JSON.stringify({status:'FAIL',committed,code:error.code??'FAILED',message:/^[A-Z_]+$/.test(error.message)?error.message:'Diagnostic withheld'}));process.exitCode=1;
} finally {await db.end().catch(()=>{});}
