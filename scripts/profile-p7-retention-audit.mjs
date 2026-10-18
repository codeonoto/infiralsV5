// Strictly read-only hosted aggregate audit; no cleanup, role grant or retention activation.
import fs from 'node:fs/promises';
import pg from 'pg';
const target='uvyolagblkpfmagfxskg';
let db;
try {
  const source=await fs.readFile('.env.local','utf8');
  const rows=[...source.matchAll(/^\s*PROFILE_RELEASE_DATABASE_URL\s*=\s*(.*)$/gm)];
  if(rows.length!==1)throw Error('CONFIGURATION');
  let value=rows[0][1].trim();if(['"',"'"].includes(value[0])&&value.at(-1)===value[0])value=value.slice(1,-1);
  const url=new URL(value);
  if(!((url.hostname.endsWith('.pooler.supabase.com')&&url.username==='postgres.'+target)||url.hostname==='db.'+target+'.supabase.co'))throw Error('TARGET');
  for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
  db=new pg.Client({connectionString:url.toString(),ssl:{ca:await fs.readFile('output/qa/p7-release/supabase-root-ca.crt','utf8'),rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:10000});
  await db.connect();await db.query('begin isolation level repeatable read read only');
  const settings=(await db.query('select enabled,maintenance_enabled,cleanup_batch from member_profile.release_settings where singleton')).rows[0];
  if(!settings||settings.enabled||settings.maintenance_enabled)throw Error('NOT_HELD');
  const budgets=(await db.query('select extract(epoch from staging_ttl)::int staging_ttl_seconds,staging_per_member,storage_global_bytes from member_profile.budgets where singleton')).rows[0];
  const inventory=(await db.query("select count(*)::int total,count(*) filter(where status<>'deleted' and coalesce(cleanup_after,expires_at)<=now() and not exists(select 1 from member_profile.attachments t where t.asset_id=a.id))::int due_unattached,count(*) filter(where status<>'deleted' and cleanup_after>now() and not exists(select 1 from member_profile.attachments t where t.asset_id=a.id))::int future_cleanup_markers,(select count(*)::int from member_profile.attachments) attached,(select count(*)::int from storage.objects) physical_storage_objects,(select count(*)::int from member_profile.operations) receipts,(select count(*)::int from member_profile.username_reservations) reservations from member_profile.assets a")).rows[0];
  const permissions=[];
  for(const role of ['anon','authenticated','service_role']) permissions.push({role,...(await db.query("select has_function_privilege($1,'member_profile.operator_cleanup_candidates()','execute') candidates,has_function_privilege($1,'member_profile.operator_claim_cleanup(uuid)','execute') claim,has_function_privilege($1,'member_profile.operator_ack_cleanup(uuid)','execute') ack",[role])).rows[0]});
  const maintenanceRoleInstalled=(await db.query("select exists(select 1 from pg_roles where rolname='member_profile_maintenance') installed")).rows[0].installed;
  const decision=JSON.parse(await fs.readFile('docs/accounts/profile/evidence/p7-owner-decisions-20261014.json','utf8')).cronHistoryRetention;
  if(decision?.days!==30||decision?.status!=='APPROVED_PREPARATION_ONLY')throw Error('RETENTION_DECISION_REQUIRED');
  const jobs=(await db.query("select jobid from cron.job where jobname='infirals-profile-p7-usage-monitor' and command='SELECT member_profile.record_operations_monitor();' and username='postgres'")).rows;
  if(jobs.length!==1)throw Error('OWN_JOB_DRIFT');
  const history=(await db.query("select count(*)::int total,count(*) filter(where status in ('succeeded','failed') and end_time is not null and end_time<now()-$2::int*interval '1 day')::int eligible_old_terminal_rows from cron.job_run_details where jobid=$1",[jobs[0].jobid,decision.days])).rows[0];
  await db.query('rollback');
  const result={date:new Date().toISOString(),status:'PASS_READONLY',target,settings,budgets,inventory,permissions,maintenanceRoleInstalled,
    currentRules:'Staging TTL is stored configuration, not proof of recurring physical cleanup. Attached objects/reservations/receipts preserved.',
    cronHistoryPlan:{status:'APPROVED_PREPARED_NOT_ACTIVATED',days:decision.days,jobid:jobs[0].jobid,jobname:'infirals-profile-p7-usage-monitor',history,scope:'Only exact owned job terminal history; no deletion performed; unrelated/running/unfinished rows excluded'},
    activation:false,realDataDeleted:false,roleGranted:false,retentionDecisions:'BLOCKED: broader receipt/private-data/backup retention and future detached-media policy require actual decisions; owned monitor technical logs approved at 30 days for preparation only'};
  await fs.writeFile('docs/accounts/profile/evidence/p7-retention-hosted-audit-20261014.json',JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({status:result.status,settings,budgets,inventory,maintenanceRoleInstalled}));
}catch{console.error('Read-only retention audit failed; raw diagnostics withheld.');process.exitCode=1;}
finally{await db?.end().catch(()=>{});}
