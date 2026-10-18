// Targeted encrypted recovery bundle. No live restore, migration or deletion.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {randomBytes,createCipheriv,createDecipheriv,createHash,randomUUID} from 'node:crypto';
import pg from 'pg';
import EmbeddedPostgres from 'embedded-postgres';

const root=path.resolve(import.meta.dirname,'..');
const folder=path.join(root,'output','qa','p7-release');
const modes=process.argv.slice(2);
if(modes.length!==1||!['--backup','--verify','--backup-fresh','--verify-fresh','--backup-capacity','--verify-capacity','--backup-dob-policy','--verify-dob-policy','--backup-monitor','--verify-monitor','--backup-cleanup','--verify-cleanup','--backup-account-email','--verify-account-email','--self-test'].includes(modes[0]))throw new Error('Use reviewed backup/verification modes or --self-test. Hosted restore is intentionally unavailable.');
const fresh=modes[0].endsWith('-fresh');
const dobPolicy=modes[0].endsWith('-dob-policy');
const monitor=modes[0].endsWith('-monitor');
const cleanup=modes[0].endsWith('-cleanup');
const accountEmail=modes[0].endsWith('-account-email');
const capacity=accountEmail||cleanup||monitor||dobPolicy||modes[0].endsWith('-capacity');
const bundlePath=path.join(folder,accountEmail?'pre-profile-backup-before-account-email-20261017.p7bak':cleanup?'pre-profile-backup-before-cleanup-20261014.p7bak':monitor?'pre-profile-backup-before-monitor-20261014.p7bak':dobPolicy?'pre-profile-backup-before-dob-policy-20261014.p7bak':capacity?'pre-profile-backup-before-capacity-20261014.p7bak':fresh?'pre-profile-backup-before-apply-20261014.p7bak':'pre-profile-backup.p7bak');
async function processBytes(exe,args,env,input=null,max=128*1024*1024) {
  return new Promise((resolve,reject)=>{
    const child=spawn(exe,args,{cwd:root,env,windowsHide:true,stdio:['pipe','pipe','pipe']});
    const chunks=[];let bytes=0,stderr=false,diagnostic='';
    child.stdout.on('data',chunk=>{bytes+=chunk.length;if(bytes>max){child.kill();reject(new Error('OUTPUT_LIMIT'));}else chunks.push(chunk);});
    // Raw provider/driver errors may contain credentials or member values. Never print them.
    child.stderr.on('data',chunk=>{stderr=true;if(diagnostic.length<16384)diagnostic+=chunk.toString();});child.on('error',()=>reject(new Error('PROCESS_START_FAILED')));
    child.on('exit',code=>{
      if(code===0)return resolve({bytes:Buffer.concat(chunks),stderr});
      const error=new Error('PROCESS_FAILED_'+code);
      // Print only a recognized schema-object error, never COPY rows or SQL bodies.
      error.safeDiagnostic=diagnostic.match(/ERROR:\s*(?:schema|role|type|relation) "[a-zA-Z0-9_.]+" (?:already exists|does not exist)/)?.[0]??'Unclassified process error; raw output withheld';
      reject(error);
    });
    child.stdin.on('error',()=>{});child.stdin.end(input);
  });
}
const baseEnv=Object.fromEntries(Object.entries(process.env).filter(([k])=>['PATH','SYSTEMROOT','SYSTEMDRIVE','WINDIR','COMSPEC','TEMP','TMP','USERPROFILE','LOCALAPPDATA','APPDATA','PROGRAMDATA'].includes(k.toUpperCase())));
async function keyProtection(input,mode) {
  const result=await processBytes('powershell.exe',['-NoProfile','-Command',`Add-Type -AssemblyName System.Security; $p7Bytes=[Convert]::FromBase64String([Console]::In.ReadToEnd()); $p7Result=[System.Security.Cryptography.ProtectedData]::${mode}($p7Bytes,$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser); [Console]::Out.Write([Convert]::ToBase64String($p7Result)); [Array]::Clear($p7Bytes,0,$p7Bytes.Length); [Array]::Clear($p7Result,0,$p7Result.Length)`],baseEnv,input.toString('base64'));
  return Buffer.from(result.bytes.toString(),'base64');
}
async function fingerprints(db) {
  // Timestamp JSON must use the same zone on hosted and local Postgres.
  await db.query("set timezone='UTC'");
  const result={};
  for(const table of ['public.account_profiles','auth.users','auth.identities','storage.buckets','storage.objects']) {
    result[table]=(await db.query(`select count(*)::int rows,md5(coalesce(string_agg(md5(row_to_json(t)::text),'' order by md5(row_to_json(t)::text)),'')) fingerprint from ${table} t`)).rows[0];
  }
  if(capacity) {
    const tables=(await db.query("select tablename from pg_tables where schemaname='member_profile' order by tablename")).rows;
    for(const {tablename} of tables) {
      const identifier='member_profile.'+pg.escapeIdentifier(tablename);
      result['member_profile.'+tablename]=(await db.query(`select count(*)::int rows,md5(coalesce(string_agg(md5(row_to_json(t)::text),'' order by md5(row_to_json(t)::text)),'')) fingerprint from ${identifier} t`)).rows[0];
    }
  }
  return result;
}
async function loadConnection() {
  const text=await fs.readFile(path.join(root,'.env.local'),'utf8');
  const values=[...text.matchAll(/^\s*PROFILE_RELEASE_DATABASE_URL\s*=\s*(.*)$/gm)];if(values.length!==1)throw new Error('CONNECTION_NOT_UNIQUE');
  let value=values[0][1].trim();if((value[0]==='"'&&value.at(-1)==='"')||(value[0]==="'"&&value.at(-1)==="'"))value=value.slice(1,-1);
  const url=new URL(value);if(!((url.hostname.endsWith('.pooler.supabase.com')&&url.username.endsWith('.uvyolagblkpfmagfxskg'))||url.hostname==='db.uvyolagblkpfmagfxskg.supabase.co'))throw new Error('UNEXPECTED_TARGET');
  for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
  return {url,certificate:await fs.readFile(path.join(folder,'supabase-root-ca.crt'),'utf8')};
}
let db,runtime,started=false,failed=false;
try {
  await fs.mkdir(folder,{recursive:true});
  if(modes[0]==='--self-test') {
    const key=randomBytes(32),iv=randomBytes(12),plain=Buffer.from('SYNTHETIC RECOVERY SELF TEST'),cipher=createCipheriv('aes-256-gcm',key,iv);
    const encrypted=Buffer.concat([cipher.update(plain),cipher.final()]),tag=cipher.getAuthTag(),wrapped=await keyProtection(key,'Protect');key.fill(0);
    const recoveredKey=await keyProtection(wrapped,'Unprotect');const decipher=createDecipheriv('aes-256-gcm',recoveredKey,iv);decipher.setAuthTag(tag);
    if(!Buffer.concat([decipher.update(encrypted),decipher.final()]).equals(plain))throw new Error('SELF_TEST_MISMATCH');
    const altered=Buffer.from(encrypted);altered[0]^=1;let denied=false;try{const d=createDecipheriv('aes-256-gcm',recoveredKey,iv);d.setAuthTag(tag);d.update(altered);d.final();}catch{denied=true;}recoveredKey.fill(0);
    if(!denied)throw new Error('TAMPER_NOT_DENIED');console.log(JSON.stringify({status:'PASS',scope:'Synthetic bytes only; no env file or hosted data read',dpapiRoundtrip:true,aesRoundtrip:true,tamperDenied:true}));
  } else if(modes[0].startsWith('--backup')) {
    // Refuse to overwrite a prior recovery bundle.
    try{await fs.access(bundlePath);throw new Error('BACKUP_ALREADY_EXISTS');}catch(e){if(e.code!=='ENOENT')throw e;}
    const {url,certificate}=await loadConnection();db=new pg.Client({connectionString:url.toString(),ssl:{ca:certificate,rejectUnauthorized:true},connectionTimeoutMillis:10000,statement_timeout:30000});await db.connect();
    await db.query('begin isolation level repeatable read read only');
    const snapshot=(await db.query('select pg_export_snapshot() snapshot')).rows[0].snapshot;
    const schemas=(await db.query("select nspname from pg_namespace where nspname in ('public','auth','storage','member_profile') order by nspname")).rows.map(r=>r.nspname);
    const roles=(await db.query("select rolname from pg_roles where rolname not like 'pg_%' and rolname<>'postgres' order by rolname")).rows.map(r=>r.rolname);
    const extensions=(await db.query("select e.extname,n.nspname from pg_extension e join pg_namespace n on n.oid=e.extnamespace where e.extname in ('pgcrypto','uuid-ossp','citext')")).rows;
    const checks=await fingerprints(db);
    const environment={...baseEnv,PGHOST:url.hostname,PGPORT:url.port||'5432',PGUSER:decodeURIComponent(url.username),PGPASSWORD:decodeURIComponent(url.password),PGDATABASE:url.pathname.slice(1),PGSSLMODE:'verify-full',PGSSLROOTCERT:path.join(folder,'supabase-root-ca.crt'),PGCONNECT_TIMEOUT:'10'};
    const dump=await processBytes(path.join(folder,'tools','bin','pg_dump.exe'),['--format=custom','--no-owner','--snapshot='+snapshot,...schemas.map(s=>'--schema='+s)],environment);
    await db.query('rollback');
    const key=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv),ciphertext=Buffer.concat([cipher.update(dump.bytes),cipher.final()]);
    const wrapped=await keyProtection(key,'Protect');key.fill(0);
    const bundle={version:1,date:new Date().toISOString(),target:'uvyolagblkpfmagfxskg',scope:'Selected public/auth/storage/member_profile schemas, data, schema ACLs and role names. Not a complete managed-platform backup; provider config, role passwords, outside-schema objects and physical Storage files are excluded.',roles,extensions,checks,archiveSha256:createHash('sha256').update(dump.bytes).digest('hex'),archiveBytes:dump.bytes.length,encryption:'AES-256-GCM; random key protected with Windows CurrentUser DPAPI',wrappedKey:wrapped.toString('base64'),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),ciphertext:ciphertext.toString('base64')};
    dump.bytes.fill(0);await fs.writeFile(bundlePath,JSON.stringify(bundle),{flag:'wx'});
    console.log(JSON.stringify({status:'PASS',action:'read-only encrypted targeted backup',schemas,archiveBytes:bundle.archiveBytes,checks,rawSecretsPrinted:false,platformWideBackup:false}));
  } else {
    const bundle=JSON.parse(await fs.readFile(bundlePath,'utf8'));
    const key=await keyProtection(Buffer.from(bundle.wrappedKey,'base64'),'Unprotect');
    const decipher=createDecipheriv('aes-256-gcm',key,Buffer.from(bundle.iv,'base64'));decipher.setAuthTag(Buffer.from(bundle.tag,'base64'));
    const archive=Buffer.concat([decipher.update(Buffer.from(bundle.ciphertext,'base64')),decipher.final()]);key.fill(0);
    if(createHash('sha256').update(archive).digest('hex')!==bundle.archiveSha256)throw new Error('BACKUP_HASH_MISMATCH');
    const runtimeDir=await fs.mkdtemp(path.join(os.tmpdir(),'infirals-p7-recovery-'));const password=randomUUID();
    runtime=new EmbeddedPostgres({databaseDir:path.join(runtimeDir,'database'),user:'postgres',password,port:55446,persistent:true,initdbFlags:['--encoding=UTF8'],postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}});
    await runtime.initialise();await runtime.start();started=true;db=new pg.Client({host:'127.0.0.1',port:55446,user:'postgres',password,database:'postgres'});await db.connect();
    // Only a NEW loopback database is eligible for restore.
    for(const role of bundle.roles)await db.query('create role '+pg.escapeIdentifier(role)+' nologin');
    for(const extension of bundle.extensions){await db.query('create schema if not exists '+pg.escapeIdentifier(extension.nspname));await db.query('create extension if not exists '+pg.escapeIdentifier(extension.extname)+' with schema '+pg.escapeIdentifier(extension.nspname));}
    const restoreEnv={...baseEnv,PGHOST:'127.0.0.1',PGPORT:'55446',PGUSER:'postgres',PGPASSWORD:password,PGDATABASE:'postgres',PGCONNECT_TIMEOUT:'10'};
    const list=await processBytes(path.join(folder,'tools','bin','pg_restore.exe'),['--list'],restoreEnv,archive);
    // initdb already owns an empty public schema. Omit only its CREATE entry,
    // preserving every table, routine, policy, ACL and data entry in the archive.
    const toc=list.bytes.toString().split('\n').filter(line=>!/^\d+;.* SCHEMA - public /.test(line)).join('\n');
    const tocPath=path.join(runtimeDir,'restore-toc.list');await fs.writeFile(tocPath,toc);
    const restored=await processBytes(path.join(folder,'tools','bin','pg_restore.exe'),['--no-owner','--exit-on-error','--single-transaction','--use-list='+tocPath,'--dbname=postgres'],restoreEnv,archive);archive.fill(0);
    const checks=await fingerprints(db);if(JSON.stringify(checks)!==JSON.stringify(bundle.checks)){
      const error=new Error('RESTORE_DATA_MISMATCH');error.safeDiagnostic=JSON.stringify(Object.keys(checks).map(table=>({table,countMatch:checks[table].rows===bundle.checks[table].rows,fingerprintMatch:checks[table].fingerprint===bundle.checks[table].fingerprint})));throw error;
    }
    const evidence={date:accountEmail?'2026-10-17':'2026-10-14',status:'PASS',target:'infirals-v5 snapshot restored ONLY to fresh loopback PostgreSQL',runtimeDirectory:runtimeDir,port:55446,encryptedBundle:'ignored output/qa/p7-release/'+path.basename(bundlePath),archiveSha256:bundle.archiveSha256,checks,restoreWarningPresent:restored.stderr,platformWideBackup:false,limitations:bundle.scope,hostedRestorePerformed:false,hostedDataMutated:false};
    await fs.writeFile(path.join(root,'docs','accounts','profile','evidence',accountEmail?'account-email-preapply-backup-recovery-20261017.json':cleanup?'p7-cleanup-preapply-backup-recovery-20261014.json':monitor?'p7-monitor-preapply-backup-recovery-20261014.json':dobPolicy?'p7-dob-policy-preapply-backup-recovery-20261014.json':capacity?'p7-capacity-preapply-backup-recovery-20261014.json':fresh?'p7-preapply-backup-recovery-20261014.json':'p7-backup-recovery-20261014.json'),JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence));
  }
}catch(error){failed=true;console.error(JSON.stringify({status:'FAIL',code:/^[A-Z0-9_]+$/.test(error.message)?error.message:'BACKUP_OR_RECOVERY_FAILED',safeDiagnostic:error.safeDiagnostic??null,rawDiagnosticSuppressed:true,hostedRestorePerformed:false}));}
finally {if(db)await db.end().catch(()=>{});if(started)await runtime.stop();}
process.exit(failed?1:0);
