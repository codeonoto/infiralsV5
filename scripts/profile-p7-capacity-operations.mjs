// Reviewed P7 held-off capacity setup and read-only monitoring. No launch/delete.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import pg from 'pg';

const target='uvyolagblkpfmagfxskg';
const artifact='supabase/migrations/20261014145200_member_profile_finalized_media_charge.sql';
const evidence='docs/accounts/profile/evidence/';
const mode=process.argv[2];
if(!['--review','--apply-held','--monitor'].includes(mode))throw new Error('Use --review, --apply-held or --monitor; no launch/delete mode exists.');
let db,committed=false,failed=false,stage='configuration';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
async function connect() {
  const source=await fs.readFile('.env.local','utf8');
  const matches=[...source.matchAll(/^\s*PROFILE_RELEASE_DATABASE_URL\s*=\s*(.*)$/gm)];
  if(matches.length!==1)throw new Error('CONFIGURATION');
  let value=matches[0][1].trim();if(['"',"'"].includes(value[0])&&value.at(-1)===value[0])value=value.slice(1,-1);
  const url=new URL(value);
  if(!((url.hostname.endsWith('.pooler.supabase.com')&&url.username==='postgres.'+target)||url.hostname==='db.'+target+'.supabase.co'))throw new Error('TARGET');
  for(const name of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(name);
  const client=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile('output/qa/p7-release/supabase-root-ca.crt','utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:60000});
  await client.connect();return client;
}
async function fingerprint(table) {
  const parts=table.split('.');if(parts.length!==2||parts.some(x=>!/^\w+$/.test(x)))throw new Error('TABLE');
  return (await db.query(`select count(*)::int rows,md5(coalesce(string_agg(md5(row_to_json(t)::text),'' order by md5(row_to_json(t)::text)),'')) fingerprint from ${parts.map(pg.escapeIdentifier).join('.')} t`)).rows[0];
}
async function inventory() {
  const hold=(await db.query('select enabled,maintenance_enabled from member_profile.release_settings')).rows[0];
  const counts=(await db.query('select (select count(*)::int from auth.users) auth_users,(select count(*)::int from public.account_profiles) onboarding,(select count(*)::int from member_profile.content) profiles,(select count(*)::int from member_profile.assets) assets,(select count(*)::int from storage.objects) objects,(select count(*)::int from member_profile.username_reservations) reservations')).rows[0];
  return {hold,counts};
}
async function restrictedRuntimeProbe() {
  const source=await fs.readFile('.env.local','utf8');
  const rows=[...source.matchAll(/^\s*MEMBER_PROFILE_DATABASE_URL\s*=\s*(.*)$/gm)];if(rows.length!==1)throw new Error('RUNTIME_CONFIG');
  let value=rows[0][1].trim();if(['"',"'"].includes(value[0])&&value.at(-1)===value[0])value=value.slice(1,-1);
  const url=new URL(value);if(!url.hostname.endsWith('.pooler.supabase.com')||url.username!=='member_profile_adapter.'+target)throw new Error('RUNTIME_TARGET');
  for(const name of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(name);
  const client=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile('output/qa/p7-release/supabase-root-ca.crt','utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:10000});
  try {
    await client.connect();await client.query('begin read only');
    const permissions=(await client.query("select rolsuper,rolinherit,rolbypassrls,has_table_privilege(current_user,'public.account_profiles','select') implicit_onboarding_read from pg_roles where rolname=current_user")).rows[0];
    if(permissions.rolsuper||permissions.rolinherit||permissions.rolbypassrls||permissions.implicit_onboarding_read)throw new Error('RUNTIME_PERMISSION');
    await client.query('set local role service_role');
    const serviceProjection=(await client.query("select public.get_member_overview('p7_held_probe') result")).rows[0].result;
    if(serviceProjection!==null)throw new Error('RUNTIME_PUBLIC_OPEN');
    await client.query('savepoint held_finalize');let denied=false;
    try {await client.query("select member_profile.finalize_asset('00000000-0000-4000-8000-000000000001',1,512,512,512,512,1,true,'00000000-0000-4000-8000-000000000002')");}
    catch(error) {if(error.message!=='UNAVAILABLE'||error.code!=='42501')throw error;denied=true;await client.query('rollback to savepoint held_finalize');}
    if(!denied)throw new Error('RUNTIME_FINALIZE_OPEN');
    await client.query('set local role authenticated');
    const memberProjection=(await client.query("select public.get_member_overview('p7_held_probe') result")).rows[0].result;
    if(memberProjection!==null)throw new Error('RUNTIME_MEMBER_PUBLIC_OPEN');
    await client.query('rollback');return {status:'PASS',scope:'Actual restricted CA-TLS login, read-only transaction; SET ROLE probes, held projection null and finalized-media call denied',permissions,serviceProjection,memberProjection,finalizeWhileHeld:'UNAVAILABLE',dataMutated:false};
  } finally {await client.end().catch(()=>{});}
}
try {
  const sql=await fs.readFile(artifact,'utf8');const hash=digest(sql);
  const settings=JSON.parse(await fs.readFile(evidence+'p7-capacity-settings-preparation-20261014.json','utf8'));
  const capacity=JSON.parse(await fs.readFile(evidence+'p7-capacity-20261014.json','utf8'));
  const service=JSON.parse(await fs.readFile(evidence+'p7-capacity-service-environment-20261014.json','utf8'));
  if(settings.additionalMigration.sha256!==hash||capacity.preparedAdditionalMigration.sha256!==hash||capacity.status!=='PASS'||!service.passed||service.additionalMigration.sha256!==hash)throw new Error('ARTIFACT_EVIDENCE_DRIFT');
  db=await connect();stage='preflight';
  await db.query("begin isolation level repeatable read read only;set timezone='UTC'");
  const before=await inventory();
  const ledger=(await db.query("select version from supabase_migrations.schema_migrations order by version")).rows.map(x=>x.version);
  if(mode==='--review') {
    const prepared={date:'2026-10-14',status:'PASS',scope:'Read-only held-off target review; no configuration/migration mutation',target,artifact,sha256:hash,...before,ledger,plannedSettings:settings};
    await fs.writeFile(evidence+'p7-capacity-hosted-review-20261014.json',JSON.stringify(prepared,null,2)+'\n');
    console.log(JSON.stringify({status:'PASS',action:'read-only capacity review',target,sha256:hash,...before,paidChanges:false}));
  } else if(mode==='--monitor') {
    const budgets=(await db.query('select * from member_profile.budgets')).rows[0];
    const release=(await db.query('select * from member_profile.release_settings')).rows[0];
    const used=(await db.query("select coalesce(sum(reserved_bytes) filter(where status<>'deleted'),0)::text media_charged_bytes,count(*) filter(where status<>'deleted' and not exists(select 1 from member_profile.attachments t where t.asset_id=a.id))::int unattached,count(*) filter(where status<>'deleted' and not exists(select 1 from member_profile.attachments t where t.asset_id=a.id) and (expires_at<=now() or cleanup_after is not null))::int cleanup_candidates from member_profile.assets a")).rows[0];
    const counters=(await db.query("select kind,used::text from member_profile.release_counters where kind in ('private-bytes','receipt-bytes') or kind='egress' and window_start=date_trunc('month',now() at time zone 'UTC') at time zone 'UTC' or kind in ('processing','public') and window_start=date_trunc('hour',now())")).rows;
    const get=kind=>Number(counters.find(x=>x.kind===kind)?.used??0);
    const bytes=Number((await db.query('select pg_database_size(current_database()) bytes')).rows[0].bytes);
    const metrics=[['media-charged',Number(used.media_charged_bytes),Number(budgets.storage_global_bytes)],['media-egress-month',get('egress'),Number(release.egress_bytes_month)],['processing-hour',get('processing'),Number(release.processing_global_hour)],['public-hour',get('public'),Number(release.public_requests_hour)],['logical-private',get('private-bytes'),Number(release.private_data_bytes)],['receipt-subset',get('receipt-bytes'),Number(release.receipt_bytes)],['physical-database',bytes,500000000]].map(([name,used,cap])=>({name,used,cap:cap||null,usedPercent:cap?Math.round(10000*used/cap)/100:null,status:!cap?'BLOCKED_UNCONFIGURED':used>=cap?'FAIL_CAP_REACHED':used>=cap*.7?'WARN_OWNER_REVIEW':'PASS'}));
    const runtime=await restrictedRuntimeProbe();
    const report={date:'2026-10-14',status:metrics.every(x=>x.status==='PASS')?'PASS':'OWNER_REVIEW',scope:'Real hosted read-only aggregate report; no cleanup/delete, email, scheduler or feature enable',target,...before,metrics,runtime,unattached:used.unattached,cleanupCandidates:used.cleanup_candidates,maintenance:'OFF until separately approved reliable runner; candidate count does not authorize deletion',providerUsage:'Physical database measured. Provider egress/Storage billing usage, frontend CPU/network and moderation consumption require their own dashboard checks; logical counters are not a complete provider meter.',alerts:'Console/report only; internal contact recorded, no email sent',freeOnly:true};
    await fs.writeFile(evidence+'p7-capacity-hosted-monitor-20261014.json',JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify({status:report.status,action:'read-only monitor',hold:before.hold,counts:before.counts,metrics,cleanupCandidates:used.cleanup_candidates,noDeletion:true}));
  } else {
    await db.query('rollback');
    const recovery=JSON.parse(await fs.readFile(evidence+'p7-capacity-preapply-backup-recovery-20261014.json','utf8'));
    const bundle=JSON.parse(await fs.readFile('output/qa/p7-release/pre-profile-backup-before-capacity-20261014.p7bak','utf8'));
    if(recovery.status!=='PASS'||bundle.archiveSha256!==recovery.archiveSha256||bundle.target!==target||Date.now()-Date.parse(bundle.date)>2*3600000)throw new Error('FRESH_RECOVERY_REQUIRED');
    stage='preservation-guards';await db.query("begin isolation level repeatable read;set timezone='UTC'");
    const baseline=await inventory();if(baseline.hold.enabled||baseline.hold.maintenance_enabled)throw new Error('RELEASE_NOT_HELD');
    for(const version of ['20261014032728','20261014043709','20261014092355','20261014102602'])if(!ledger.includes(version))throw new Error('PREREQUISITE_MISSING');
    if(ledger.includes('20261014145200'))throw new Error('ALREADY_APPLIED');
    const preserved={};
    for(const table of Object.keys(recovery.checks)) {
      preserved[table]=await fingerprint(table);
      if(JSON.stringify(preserved[table])!==JSON.stringify(recovery.checks[table]))throw new Error('BACKUP_STATE_DRIFT');
    }
    stage='reviewed-additive-ddl';
    await db.query(sql.replace(/^(?:\s|--[^\n]*\n)*begin;/i,'').replace(/commit;\s*$/i,''));
    stage='held-configuration';
    await db.query("update member_profile.budgets set storage_global_bytes=$1,storage_per_member_bytes=$2,requests_per_member_hour=$3,requests_global_hour=$4,uploads_per_member_day=$5,staging_per_member=$6,staging_ttl=make_interval(hours=>$7) where singleton",[settings.mediaGlobalBytes,settings.mediaPerMemberBytes,settings.ownerRequestsMemberHour,settings.ownerRequestsGlobalHour,settings.uploadsMemberDay,settings.stagingSlotsMember,settings.stagingTtlHours]);
    await db.query('update member_profile.release_settings set public_requests_hour=$1,egress_bytes_month=$2,processing_global_hour=$3,private_data_bytes=$4,receipt_bytes=$5,cleanup_batch=$6 where singleton',[settings.publicRequestsHour,settings.mediaEgressBytesMonth,settings.processingGlobalHour,settings.privateDataBytes,settings.receiptBytes,settings.cleanupBatch]);
    for(const table of Object.keys(preserved).filter(x=>!['member_profile.budgets','member_profile.release_settings'].includes(x)))if(JSON.stringify(await fingerprint(table))!==JSON.stringify(preserved[table]))throw new Error('PRESERVED_DATA_CHANGED');
    const after=await inventory();if(after.hold.enabled||after.hold.maintenance_enabled)throw new Error('HOLD_CHANGED');
    const permission=(await db.query("select has_function_privilege('anon','member_profile.finalize_asset(uuid,bigint,integer,integer,integer,integer,integer,boolean,uuid)','execute') anon_finalize,has_function_privilege('authenticated','member_profile.finalize_asset(uuid,bigint,integer,integer,integer,integer,integer,boolean,uuid)','execute') member_finalize,has_function_privilege('service_role','member_profile.finalize_asset(uuid,bigint,integer,integer,integer,integer,integer,boolean,uuid)','execute') service_finalize,has_function_privilege('service_role','member_profile.finalize_asset_before_actual_charge(uuid,bigint,integer,integer,integer,integer,integer,boolean,uuid)','execute') old_direct")).rows[0];
    if(permission.anon_finalize||permission.member_finalize||!permission.service_finalize||permission.old_direct)throw new Error('PERMISSION');
    const probe=await db.query("set local role anon;select public.get_member_overview('p7_held_probe') result;reset role");if(probe[1].rows[0].result!==null)throw new Error('PUBLIC_OPEN');
    stage='ledger';await db.query('insert into supabase_migrations.schema_migrations(version,name,statements) values($1,$2,$3)',['20261014145200','member_profile_finalized_media_charge',[sql]]);
    await db.query('commit');committed=true;
    const report={date:'2026-10-14',status:'PASS',scope:'Authorized additional migration and capacity configuration on exact hosted target, one transaction; release/maintenance held OFF',target,artifact,sha256:hash,configuration:settings,...after,permissions:permission,publicWhileHeld:null,preservedDataFingerprints:preserved,backupEvidence:'p7-capacity-preapply-backup-recovery-20261014.json',additionalMigrationHostedApplied:true,configurationStoredNotFeatureActivated:true,noBackfill:true,noRealDataDeleted:true,noPaidChanges:true,noWebsiteDeployment:true};
    await fs.writeFile(evidence+'p7-capacity-hosted-held-apply-20261014.json',JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify({status:'PASS',action:'held-off additional quota migration and capacity settings',target,sha256:hash,...after,noLaunch:true,noDeletion:true,noPaidChanges:true}));
  }
} catch(error) {
  failed=true;if(db&&!committed)await db.query('rollback').catch(()=>{});
  console.error(JSON.stringify({status:'FAIL',stage,committed,code:/^[A-Z0-9_]+$/.test(error.code??error.message)?error.code??error.message:'WITHHELD',rawDiagnosticSuppressed:true}));
} finally {await db?.end().catch(()=>{});}
if(failed)process.exit(1);
