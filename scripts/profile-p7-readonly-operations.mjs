// Read-only hosted cadence/storage/recovery configuration review. Never mutation or object export.
import fs from 'node:fs/promises';
import pg from 'pg';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const target = 'uvyolagblkpfmagfxskg';
const scheduled = process.argv[2] === '--scheduled';
if (!(process.argv.length === 2 || process.argv.length === 3 && scheduled)) throw Error('Only optional --scheduled is supported.');
let db;
try {
  let backend=null;
  try {backend=JSON.parse(await fs.readFile('output/qa/p7-release/operations-backend.json','utf8'));}
  catch(error){if(error.code!=='ENOENT')throw error;}
  if(backend){
    if(backend.backend!=='oracle')throw Error('OPERATIONS_BACKEND_INVALID');
    const home=process.env.USERPROFILE||os.homedir();
    const ssh=process.platform==='win32'?path.join(process.env.WINDIR||'C:/Windows','System32/OpenSSH/ssh.exe'):'ssh';
    const response=spawnSync(ssh,['-i',path.join(home,'.ssh/infirals-oracle-20261025-secure'),'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=15','ubuntu@92.4.89.121','sudo -n /usr/local/bin/node /usr/local/lib/infirals/oracle-profile-monitor.mjs'],{encoding:'utf8',windowsHide:true,timeout:45000,maxBuffer:512*1024});
    if(response.status!==0)throw Error('ORACLE_OPERATIONS_UNAVAILABLE');
    const data=JSON.parse(response.stdout);
    const result={date:new Date().toISOString(),status:'PASS_READONLY',scope:'Oracle aggregate operational snapshot; no member records or object bytes',target:'oracle',...data,regularHourlyObserved:data.runs.some(r=>r.status==='succeeded'),providerMeters:'Oracle host metrics are checked separately',physicalMediaRecovery:'Separate encrypted database/Storage and website-media snapshots; restore drill recorded in hosting migration report',changes:false};
    await fs.writeFile(scheduled?'output/qa/p7-release/monitor-latest.json':'output/qa/p7-release/oracle-monitor-manual.json',JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify({status:result.status,target:'oracle',regularHourlyObserved:result.regularHourlyObserved,inventory:result.inventory,hold:result.hold}));
    process.exit(0);
  }
  const source = await fs.readFile('.env.local', 'utf8');
  const matches = [...source.matchAll(/^\s*PROFILE_RELEASE_DATABASE_URL\s*=\s*(.*)$/gm)];
  if (matches.length !== 1) throw Error('CONFIGURATION');
  let value = matches[0][1].trim();
  if (['"', "'"].includes(value[0]) && value.at(-1) === value[0]) value = value.slice(1, -1);
  const url = new URL(value);
  if (!((url.hostname.endsWith('.pooler.supabase.com') && url.username === 'postgres.' + target) || url.hostname === 'db.' + target + '.supabase.co')) throw Error('TARGET');
  for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert']) url.searchParams.delete(key);
  db = new pg.Client({connectionString: url.toString(), ssl: {ca: await fs.readFile('output/qa/p7-release/supabase-root-ca.crt', 'utf8'), rejectUnauthorized: true}, connectionTimeoutMillis: 10000, statement_timeout: 10000});
  await db.connect(); await db.query('begin isolation level repeatable read read only');
  await db.query("set local timezone='UTC'");
  const hold = (await db.query('select enabled,maintenance_enabled from member_profile.release_settings where singleton')).rows[0];
  // The owner can authorize profile traffic while keeping physical cleanup held.
  // Observe the actual release state; never report an approved enable as an outage.
  if (!hold || hold.maintenance_enabled) throw Error('MAINTENANCE_NOT_HELD');
  const job = (await db.query("select jobid,jobname,schedule,command,active,username from cron.job where jobname='infirals-profile-p7-usage-monitor'")).rows;
  if (job.length !== 1 || job[0].command !== 'SELECT member_profile.record_operations_monitor();') throw Error('JOB_DRIFT');
  const runs = (await db.query('select status,start_time,end_time from cron.job_run_details where jobid=$1 order by runid desc limit 24', [job[0].jobid])).rows;
  const snapshot = (await db.query('select observed_at,report from member_profile.operations_monitor where singleton')).rows[0];
  const inventory = (await db.query("select pg_database_size(current_database()) database_bytes,(select count(*)::int from storage.objects) storage_objects,(select count(*)::int from member_profile.assets) profile_assets,(select count(*)::int from cron.job_run_details where jobid=$1) own_cron_history_rows", [job[0].jobid])).rows[0];
  await db.query('rollback');
  const result = {date: new Date().toISOString(), status: 'PASS_READONLY', scope: 'Hosted aggregate snapshot/cadence review; no secret/member rows/object transfer', target, hold, job: job[0], runs, snapshot, inventory,
    regularHourlyObserved: runs.some(r => r.status === 'succeeded'), providerMeters: 'BLOCKED: dashboard usage/plan/CPU not read by SQL', physicalMediaRecovery: inventory.storage_objects === 0 && inventory.profile_assets === 0 ? 'NOT_APPLICABLE_CURRENT_EMPTY_MEDIA; future coherent recovery rehearsal required' : 'BLOCKED: physical files not exported', changes: false};
  await fs.writeFile(scheduled ? 'output/qa/p7-release/monitor-latest.json' : 'docs/accounts/profile/evidence/p7-followup-hosted-readonly-20261014.json', JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({status: result.status, regularHourlyObserved: result.regularHourlyObserved, inventory, hold}));
} catch {console.error('Read-only operations verification failed; raw diagnostics withheld.'); process.exitCode = 1;}
finally {await db?.end().catch(() => {});}
