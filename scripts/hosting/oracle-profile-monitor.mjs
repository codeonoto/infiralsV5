// Installed root-owned on Oracle. Returns operational aggregates, never accounts.
import {spawnSync} from 'node:child_process';
const sql=`BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL timezone='UTC';
SELECT jsonb_build_object(
 'hold',(select row_to_json(x) from (select enabled,maintenance_enabled from member_profile.release_settings where singleton) x),
 'job',(select row_to_json(x) from (select jobid,jobname,schedule,command,active,username from cron.job where jobname='infirals-profile-p7-usage-monitor') x),
 'runs',(select coalesce(jsonb_agg(x),'[]'::jsonb) from (select status,start_time,end_time from cron.job_run_details where jobid=(select jobid from cron.job where jobname='infirals-profile-p7-usage-monitor') order by runid desc limit 24) x),
 'snapshot',(select row_to_json(x) from (select observed_at,report from member_profile.operations_monitor where singleton) x),
 'inventory',jsonb_build_object('database_bytes',pg_database_size(current_database()),'storage_objects',(select count(*) from storage.objects),'profile_assets',(select count(*) from member_profile.assets),'own_cron_history_rows',(select count(*) from cron.job_run_details where jobid=(select jobid from cron.job where jobname='infirals-profile-p7-usage-monitor')))
);
ROLLBACK;`;
const result=spawnSync('docker',['exec','-i','supabase-db','psql','-U','supabase_admin','-d','postgres','-XqAt','-v','ON_ERROR_STOP=1'],{input:sql,encoding:'utf8',timeout:20000,maxBuffer:512*1024});
if(result.status!==0){console.error('Oracle operations query failed; raw details withheld.');process.exitCode=1;}
else{
 const data=JSON.parse(result.stdout);
 if(!data.hold||data.hold.maintenance_enabled||!data.job||data.job.command!=='SELECT member_profile.record_operations_monitor();')throw Error('ORACLE_MONITOR_CONFIGURATION_DRIFT');
 console.log(JSON.stringify(data));
}
