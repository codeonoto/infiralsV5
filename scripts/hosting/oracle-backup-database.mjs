// Read-only hosted export; restore is restricted to a NEW loopback test database.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {parseArgs,parseEnv} from 'node:util';
import {spawn} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
let pg,EmbeddedPostgres;

const defaultRoot=fileURLToPath(new URL('../../',import.meta.url));
const project='uvyolagblkpfmagfxskg';
const schemasAllowed=['public','auth','storage','member_profile','esports_studio','content_feedback','article_room','supabase_migrations'];
const maxDump=256*1024*1024;
const maxMetadata=4*1024*1024;
const archiveName=/^backup-\d{4}-\d{2}-\d{2}T\d{6}Z\.infbackup$/;
const backupDayFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});

export function canReuseDailyBackup(checkedAt,now=Date.now()) {
 if(typeof checkedAt!=='string')return false;
 const created=new Date(checkedAt),current=new Date(now);
 const age=current.getTime()-created.getTime();
 return Number.isFinite(age)&&age>=0&&age<23*60*60*1000&&backupDayFormatter.format(created)===backupDayFormatter.format(current);
}

function safeFailureCode(error,fallback) {
 return typeof error?.message==='string'&&/^[A-Z0-9_]+$/.test(error.message)?error.message:fallback;
}

async function loadDependencies(options) {
 const root=path.resolve(options['dependencies-root']??options.root??defaultRoot);
 const require=createRequire(path.join(root,'package.json'));
 pg=require('pg');
 EmbeddedPostgres=(await import(pathToFileURL(require.resolve('embedded-postgres')).href)).default;
}

export function certificatePath(value,dataRoot) {
 return value?path.resolve(dataRoot,value):null;
}

export function assertRestoreLoopback(address) {
 // inet text can include the host mask; only the exact bound IPv4 host is
 // permitted. Broader CIDRs, other 127/8 hosts and names remain rejected.
 if(address!=='127.0.0.1'&&address!=='127.0.0.1/32')throw Error('RESTORE_TARGET_NOT_LOOPBACK');
}

export function validateConnection(value) {
 const url=new URL(value);
 if(!((url.hostname.endsWith('.pooler.supabase.com')&&decodeURIComponent(url.username).endsWith('.'+project))||url.hostname==='db.'+project+'.supabase.co'))throw Error('UNEXPECTED_DATABASE_TARGET');
 if(!['postgres:','postgresql:'].includes(url.protocol)||!url.password)throw Error('DATABASE_CONFIGURATION_INVALID');
 for(const key of ['sslmode','sslcert','sslkey','sslrootcert'])url.searchParams.delete(key);
 return url;
}

export function validateMetadata(metadata) {
 if(metadata?.version!==1||metadata.target!==project||!Array.isArray(metadata.schemas)||!metadata.schemas.length||metadata.schemas.some(name=>!schemasAllowed.includes(name))||new Set(metadata.schemas).size!==metadata.schemas.length)throw Error('RECOVERY_METADATA_INVALID');
 if(!Array.isArray(metadata.roles)||metadata.roles.length>1000||metadata.roles.some(name=>typeof name!=='string'||name==='postgres'||name.startsWith('pg_')||!name.length||name.length>63))throw Error('RECOVERY_ROLES_INVALID');
 if(!Array.isArray(metadata.extensions)||metadata.extensions.length>50||metadata.extensions.some(item=>!['pgcrypto','uuid-ossp','citext'].includes(item.extname)||!['public','extensions'].includes(item.nspname)))throw Error('RECOVERY_EXTENSIONS_INVALID');
 if(!metadata.checks||typeof metadata.checks!=='object'||Array.isArray(metadata.checks)||Object.keys(metadata.checks).length>5000)throw Error('RECOVERY_CHECKS_INVALID');
 for(const [table,check] of Object.entries(metadata.checks)) {
  const parts=table.split('.');
  if(parts.length!==2||!metadata.schemas.includes(parts[0])||!parts.every(part=>/^[a-z_][a-z0-9_]*$/.test(part))||!Number.isSafeInteger(check.rows)||check.rows<0||!/^[0-9a-f]{32}$/.test(check.fingerprint))throw Error('RECOVERY_CHECKS_INVALID');
 }
 if(!/^[0-9a-f]{64}$/.test(metadata.archiveSha256)||!Number.isSafeInteger(metadata.archiveBytes)||metadata.archiveBytes<5||metadata.archiveBytes>maxDump)throw Error('RECOVERY_ARCHIVE_INVALID');
 return metadata;
}

export function unpackPayload(bytes) {
 if(bytes.length<10)throw Error('DATABASE_PIPE_INVALID');
 const size=bytes.readUInt32BE(0);
 if(size<1||size>maxMetadata||4+size>=bytes.length)throw Error('DATABASE_PIPE_INVALID');
 const metadata=validateMetadata(JSON.parse(bytes.subarray(4,4+size).toString('utf8')));
 const dump=bytes.subarray(4+size);
 if(dump.length!==metadata.archiveBytes||dump.subarray(0,5).toString()!=='PGDMP'||createHash('sha256').update(dump).digest('hex')!==metadata.archiveSha256)throw Error('DATABASE_PIPE_HASH_MISMATCH');
 return {metadata,dump};
}

export function framePayload(metadata,dump) {
 const json=Buffer.from(JSON.stringify(metadata));
 if(json.length>maxMetadata||dump.length>maxDump)throw Error('DATABASE_PIPE_TOO_LARGE');
 const size=Buffer.alloc(4);size.writeUInt32BE(json.length);
 return Buffer.concat([size,json,dump]);
}

function processBytes(executable,args,{root,env,input=null,max=maxDump+maxMetadata+4,timeout=15*60*1000}) {
 return new Promise((resolve,reject)=>{
  const child=spawn(executable,args,{cwd:root,env,windowsHide:true,stdio:['pipe','pipe','pipe']});
  const chunks=[];let size=0,failed=false;
  const timer=setTimeout(()=>{failed=true;child.kill();reject(Error('BACKUP_PROCESS_TIMEOUT'));},timeout);
  child.stdout.on('data',chunk=>{size+=chunk.length;if(size>max){failed=true;child.kill();reject(Error('BACKUP_PROCESS_LIMIT'));}else chunks.push(chunk);});
  // Raw tools/driver output can contain private rows or connection details.
  child.stderr.on('data',()=>{});
  child.on('error',()=>{clearTimeout(timer);reject(Error('BACKUP_PROCESS_START_FAILED'));});
  child.on('close',code=>{clearTimeout(timer);if(!failed){if(code===0)resolve(Buffer.concat(chunks));else reject(Error('BACKUP_PROCESS_FAILED_'+code));}});
  child.stdin.on('error',()=>{});child.stdin.end(input);
 });
}

function baseEnvironment() {
 return Object.fromEntries(Object.entries(process.env).filter(([name])=>['PATH','SYSTEMROOT','SYSTEMDRIVE','WINDIR','COMSPEC','TEMP','TMP','USERPROFILE','LOCALAPPDATA','APPDATA','PROGRAMDATA'].includes(name.toUpperCase())));
}

async function checksForTables(db,tables) {
 await db.query("set timezone='UTC'");
 const result={};
 for(const table of tables) {
  const [schema,name]=table.split('.');
  if(!schemasAllowed.includes(schema)||!/^[a-z_][a-z0-9_]*$/.test(name))throw Error('DATABASE_TABLE_INVALID');
  const identifier=pg.escapeIdentifier(schema)+'.'+pg.escapeIdentifier(name);
  result[table]=(await db.query(`select count(*)::int rows,md5(coalesce(string_agg(md5(row_to_json(t)::text),'' order by md5(row_to_json(t)::text)),'')) fingerprint from ${identifier} t`)).rows[0];
 }
 return result;
}

export function pathsFor(options={}) {
 const root=path.resolve(options.root??defaultRoot);
 const dataRoot=path.resolve(options['data-root']??root);
 const backupRoot=path.resolve(options['backup-root']??path.join(dataRoot,'output/oracle-migration-20261026/backups'));
 const folder=path.join(backupRoot,'database');
 const home=process.env.USERPROFILE||os.homedir();
 const privateSource=path.join(home,'.ssh/infirals-oracle-migration-20261026');
 const python=options.python??process.env.INFIRALS_BACKUP_PYTHON??'python';
 const pythonEnv={...baseEnvironment(),PYTHONPATH:options['python-packages']??path.join(dataRoot,'output/oracle-migration-20261026/python-packages')};
 return {root,dataRoot,backupRoot,folder,python,pythonEnv,privateSource,protectedSource:privateSource+'.dpapi',publicSource:privateSource+'.pub',
  script:path.join(root,'scripts/hosting/oracle-backup.py'),
  pgDump:options['pg-dump']??path.join(dataRoot,'output/qa/p7-release/tools/bin/pg_dump.exe'),
  pgRestore:options['pg-restore']??path.join(dataRoot,'output/qa/p7-release/tools/bin/pg_restore.exe')};
}

export async function encryptedArchiveHash(filename) {
 const info=await fs.lstat(filename);
 if(!info.isFile()||info.isSymbolicLink()||info.nlink!==1||await fs.realpath(filename)!==path.resolve(filename))throw Error('DATABASE_BACKUP_FILE_UNSAFE');
 return createHash('sha256').update(await fs.readFile(filename)).digest('hex');
}

export async function successfulRestoreMatches(prior,filename) {
 return prior.archive===filename&&prior.allCountsAndFingerprintsMatch===true&&prior.testDatabaseRemoved===true&&prior.encryptedSha256===await encryptedArchiveHash(filename);
}

async function pruneDatabaseArchives(folder,keep=14) {
 const names=(await fs.readdir(folder)).filter(name=>archiveName.test(name)).sort();
 for(const name of names.slice(0,-keep)) {
  const filename=path.join(folder,name),info=await fs.lstat(filename);
  if(!info.isFile()||info.isSymbolicLink()||info.nlink!==1||await fs.realpath(filename)!==path.resolve(filename))throw Error('DATABASE_BACKUP_PRUNE_UNSAFE');
  await fs.unlink(filename);
 }
}

async function backupDatabase(options) {
 await loadDependencies(options);
 const paths=await pathsFor(options);
 const env=parseEnv(await fs.readFile(path.join(paths.dataRoot,'.env.local'),'utf8'));
 const url=validateConnection(env.PROFILE_RELEASE_DATABASE_URL);
 const certificate=env.MEMBER_PROFILE_DATABASE_CA_PEM?.replaceAll('\\n','\n')||(env.MEMBER_PROFILE_DATABASE_CA_FILE?await fs.readFile(certificatePath(env.MEMBER_PROFILE_DATABASE_CA_FILE,paths.dataRoot),'utf8'):null);
 if(!certificate?.includes('-----BEGIN CERTIFICATE-----'))throw Error('DATABASE_CA_REQUIRED');
 await fs.mkdir(paths.folder,{recursive:true});
 const certificateFile=path.join(paths.folder,'supabase-root-ca.crt');
 await fs.writeFile(certificateFile,certificate); // Public CA, never credentials.
 const stamp=new Date().toISOString().replace(/:/g,'').replace(/\.\d{3}Z$/,'Z');
 const filename=path.join(paths.folder,'backup-'+stamp+'.infbackup');
 let db,dump,framed;
 try {
  db=new pg.Client({connectionString:url.toString(),ssl:{ca:certificate,rejectUnauthorized:true},connectionTimeoutMillis:15000,statement_timeout:60000});
  await db.connect();
  await db.query('begin isolation level repeatable read read only');
  const snapshot=(await db.query('select pg_export_snapshot() snapshot')).rows[0].snapshot;
  const schemas=(await db.query('select nspname from pg_namespace where nspname=any($1::text[]) order by nspname',[schemasAllowed])).rows.map(row=>row.nspname);
  const tables=(await db.query('select schemaname,tablename from pg_tables where schemaname=any($1::text[]) order by schemaname,tablename',[schemas])).rows.map(row=>row.schemaname+'.'+row.tablename);
  const roles=(await db.query("select rolname from pg_roles where rolname not like 'pg_%' and rolname<>'postgres' order by rolname")).rows.map(row=>row.rolname);
  const extensions=(await db.query("select e.extname,n.nspname from pg_extension e join pg_namespace n on n.oid=e.extnamespace where e.extname in ('pgcrypto','uuid-ossp','citext') order by e.extname")).rows;
  const checks=await checksForTables(db,tables);
  const childEnv={...baseEnvironment(),PGHOST:url.hostname,PGPORT:url.port||'5432',PGUSER:decodeURIComponent(url.username),PGPASSWORD:decodeURIComponent(url.password),PGDATABASE:url.pathname.slice(1),PGSSLMODE:'verify-full',PGSSLROOTCERT:certificateFile,PGCONNECT_TIMEOUT:'15',PGOPTIONS:'-c timezone=UTC -c default_transaction_read_only=on'};
  dump=await processBytes(paths.pgDump,['--format=custom','--no-owner','--snapshot='+snapshot,...schemas.map(schema=>'--schema='+schema)],{root:paths.root,env:childEnv,max:maxDump});
  await db.query('rollback');
  if(dump.subarray(0,5).toString()!=='PGDMP')throw Error('DATABASE_DUMP_INVALID');
  const metadata={version:1,createdAt:new Date().toISOString(),target:project,schemas,roles,extensions,checks,archiveBytes:dump.length,archiveSha256:createHash('sha256').update(dump).digest('hex'),scope:'Selected public/auth/storage/member_profile/esports_studio/content_feedback/article_room/supabase_migrations schemas when present, schema ACLs and role names. Not a complete managed-platform backup. Cron jobs, provider configuration, role passwords, external identity settings and physical media are separate.'};
  validateMetadata(metadata);
  framed=framePayload(metadata,dump);
  const result=await processBytes(paths.python,[paths.script,'create','--public-key',paths.publicSource,'--output',filename,'--database-framed-stdin'],{root:paths.root,env:paths.pythonEnv,input:framed,max:32768});
  const sealed=JSON.parse(result.toString());
  if(sealed.version!==2||sealed.files!==2||sealed.encryptedBytes<1)throw Error('DATABASE_SEAL_FAILED');
  await pruneDatabaseArchives(paths.folder);
  const report={action:'database-backup',checkedAt:new Date().toISOString(),archive:filename,encryptedSha256:await encryptedArchiveHash(filename),schemas,tables:Object.keys(checks).length,archiveBytes:dump.length,encrypted:true,portableRecipient:true,consistentReadOnlySnapshot:true,hostedDataMutated:false,platformWideBackup:false};
  await fs.writeFile(path.join(paths.folder,'last-backup.json'),JSON.stringify(report,null,2)+'\n');
  return report;
 } finally {
  dump?.fill(0);framed?.fill(0);
  if(db){await db.query('rollback').catch(()=>{});await db.end().catch(()=>{});}
 }
}

async function freeLoopbackPort() {
 return new Promise((resolve,reject)=>{
  const server=net.createServer();server.on('error',reject);server.listen(0,'127.0.0.1',()=>{const port=server.address().port;server.close(error=>error?reject(error):resolve(port));});
 });
}

async function latestArchive(folder) {
 const names=(await fs.readdir(folder)).filter(name=>archiveName.test(name)).sort();
 if(!names.length)throw Error('NO_DATABASE_BACKUP');
 return path.join(folder,names.at(-1));
}

async function verifyDatabase(options) {
 await loadDependencies(options);
 const paths=await pathsFor(options);
 const filename=options.archive?path.resolve(options.archive):await latestArchive(paths.folder);
 const packed=await processBytes(paths.python,[paths.script,'database-payload','--archive',filename,'--dpapi-source',paths.privateSource,'--dpapi',paths.protectedSource],{root:paths.root,env:paths.pythonEnv});
 const {metadata,dump}=unpackPayload(packed);
 let runtime,db,started=false,runtimeDir,failure,failed=false;
 try {
  runtimeDir=await fs.mkdtemp(path.join(os.tmpdir(),'infirals-oracle-database-restore-'));
  if(process.platform==='win32')await processBytes('icacls',[runtimeDir,'/inheritance:r','/grant:r',(process.env.USERNAME||os.userInfo().username)+':(OI)(CI)(F)'],{root:paths.root,env:baseEnvironment(),max:65536});
  const password=randomUUID(),port=await freeLoopbackPort();
  runtime=new EmbeddedPostgres({databaseDir:path.join(runtimeDir,'database'),user:'postgres',password,port,persistent:true,initdbFlags:['--encoding=UTF8'],postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}});
  await runtime.initialise();await runtime.start();started=true;
  db=new pg.Client({host:'127.0.0.1',port,user:'postgres',password,database:'postgres',connectionTimeoutMillis:10000});await db.connect();
  const address=(await db.query('select host(inet_server_addr()) address')).rows[0].address;
  assertRestoreLoopback(address);
  const present=(await db.query("select count(*)::int count from pg_tables where schemaname=any($1::text[])",[schemasAllowed])).rows[0].count;
  if(present!==0)throw Error('RESTORE_TARGET_NOT_EMPTY');
  for(const role of metadata.roles)await db.query('create role '+pg.escapeIdentifier(role)+' nologin');
  for(const extension of metadata.extensions){await db.query('create schema if not exists '+pg.escapeIdentifier(extension.nspname));await db.query('create extension if not exists '+pg.escapeIdentifier(extension.extname)+' with schema '+pg.escapeIdentifier(extension.nspname));}
  const restoreEnv={...baseEnvironment(),PGHOST:'127.0.0.1',PGPORT:String(port),PGUSER:'postgres',PGPASSWORD:password,PGDATABASE:'postgres',PGCONNECT_TIMEOUT:'10'};
  const list=await processBytes(paths.pgRestore,['--list'],{root:paths.root,env:restoreEnv,input:dump,max:16*1024*1024});
  const toc=list.toString().split('\n').filter(line=>!/^\d+;.* SCHEMA - public /.test(line)).join('\n');
  const tocPath=path.join(runtimeDir,'restore-toc.list');await fs.writeFile(tocPath,toc);
  await processBytes(paths.pgRestore,['--no-owner','--exit-on-error','--single-transaction','--use-list='+tocPath,'--dbname=postgres'],{root:paths.root,env:restoreEnv,input:dump,max:1024*1024});
  const checks=await checksForTables(db,Object.keys(metadata.checks));
  if(JSON.stringify(checks)!==JSON.stringify(metadata.checks))throw Error('RESTORE_DATA_FINGERPRINT_MISMATCH');
  const report={action:'database-restore-verification',checkedAt:new Date().toISOString(),archive:filename,encryptedSha256:await encryptedArchiveHash(filename),restoredToFreshLoopbackOnly:true,tables:Object.keys(checks).length,allCountsAndFingerprintsMatch:true,hostedRestorePerformed:false,plaintextDumpSaved:false,testDatabaseRemoved:false};
  await db.end();db=null;await runtime.stop();started=false;
  const resolved=path.resolve(runtimeDir),tempRoot=path.resolve(os.tmpdir());
  if(path.dirname(resolved)!==tempRoot||!path.basename(resolved).startsWith('infirals-oracle-database-restore-')||await fs.realpath(resolved)!==resolved)throw Error('TEST_DATABASE_CLEANUP_PATH_UNSAFE');
  await fs.rm(resolved,{recursive:true});report.testDatabaseRemoved=true;runtimeDir=null;
  await fs.writeFile(path.join(paths.folder,'last-restore-verification.json'),JSON.stringify(report,null,2)+'\n');
  return report;
 } catch(error) {
  failed=true;
  failure=error;
  throw error;
 } finally {
  packed.fill(0);
  if(db)await db.end().catch(()=>{});
  let processStopped=!started;
  if(started)await runtime.stop().then(()=>{processStopped=true;}).catch(()=>{});
  if(failed&&runtimeDir) {
   const code=safeFailureCode(failure,'DATABASE_RESTORE_FAILED');
   await fs.writeFile(path.join(paths.folder,'last-failed-restore.json'),JSON.stringify({action:'database-restore-verification',ok:false,checkedAt:new Date().toISOString(),archive:filename,code,runtimeDirectory:runtimeDir,processStopped,testDatabaseRemoved:false,hostedRestorePerformed:false,rawDetailsWithheld:true},null,2)+'\n').catch(()=>{});
  }
  // Keep a failed drill directory private for explicit owner cleanup; never issue
  // a broad recursive removal after an unverified or failed path check.
 }
}

export async function runBackupJob({pullMedia,findRecentDatabase,createDatabase,findVerifiedRestore,verifyDatabaseArchive,saveReport}) {
 const safeFailure=error=>({ok:false,code:safeFailureCode(error,'BACKUP_STEP_FAILED'),rawDetailsWithheld:true});
 let media,database,verified,previous,currentArchive;
 try {media=await pullMedia();}
 catch(error){media=safeFailure(error);}
 try {previous=await findRecentDatabase();}catch{previous=null;}
 try {
  database=previous?{skippedFreshBackup:true,archive:previous.archive}:await createDatabase();
  currentArchive=database.archive;
 }catch(error){database=safeFailure(error);}
 if(currentArchive) {
  let verificationFresh=false;
  try {verificationFresh=await findVerifiedRestore(currentArchive);}
  catch{verificationFresh=false;}
  try {verified=verificationFresh?{skippedFreshVerification:true,archive:currentArchive}:await verifyDatabaseArchive(currentArchive);}
  catch(error){verified=safeFailure(error);}
 } else verified={ok:false,code:'NO_CURRENT_DATABASE_BACKUP_TO_VERIFY'};
 const report={action:'daily-backup-job',checkedAt:new Date().toISOString(),ok:![media,database,verified].some(step=>step.ok===false),media,database,restoreVerification:verified};
 await saveReport(report);
 return report;
}

async function daily(options) {
 const paths=await pathsFor(options);
 const pullScript=path.join(paths.root,'scripts/hosting/oracle-backup-pull.py');
 const destination=paths.backupRoot;
 return runBackupJob({
  pullMedia:async()=>JSON.parse((await processBytes(paths.python,[pullScript,'pull','--folder',destination,'--keep','14'],{root:paths.root,env:paths.pythonEnv,max:32768})).toString()),
  findRecentDatabase:async()=>{
   const previous=JSON.parse(await fs.readFile(path.join(paths.folder,'last-backup.json'),'utf8'));
   const info=await fs.lstat(previous.archive);
   const recent=canReuseDailyBackup(previous.checkedAt)&&previous.encrypted===true&&info.isFile()&&!info.isSymbolicLink()&&path.dirname(previous.archive)===paths.folder&&archiveName.test(path.basename(previous.archive))&&previous.encryptedSha256===await encryptedArchiveHash(previous.archive);
   return recent?previous:null;
  },
  createDatabase:()=>backupDatabase(options),
  findVerifiedRestore:async currentArchive=>{
   const prior=JSON.parse(await fs.readFile(path.join(paths.folder,'last-restore-verification.json'),'utf8'));
   return successfulRestoreMatches(prior,currentArchive);
  },
  verifyDatabaseArchive:archive=>verifyDatabase({...options,archive}),
  saveReport:async report=>{await fs.mkdir(destination,{recursive:true});await fs.writeFile(path.join(destination,'last-job.json'),JSON.stringify(report,null,2)+'\n');},
 });
}

export async function main(argv=process.argv.slice(2)) {
 const {values,positionals}=parseArgs({args:argv,allowPositionals:true,options:{root:{type:'string'},'data-root':{type:'string'},'backup-root':{type:'string'},'dependencies-root':{type:'string'},python:{type:'string'},'python-packages':{type:'string'},'pg-dump':{type:'string'},'pg-restore':{type:'string'},archive:{type:'string'}}});
 if(positionals.length!==1||!['backup','verify','daily'].includes(positionals[0]))throw Error('USE_BACKUP_VERIFY_OR_DAILY');
 const mode=positionals[0];
 return mode==='backup'?backupDatabase(values):mode==='verify'?verifyDatabase(values):daily(values);
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 // embedded-postgres registers a beforeExit hook that exits with status zero.
 // All resources are already closed in finally blocks when main settles. Exit
 // explicitly after flushing the one safe report so failed scheduled tasks
 // retain their nonzero status instead of being reported as successful.
 main().then(result=>{process.stdout.write(JSON.stringify(result)+'\n',()=>process.exit(result.ok===false?1:0));}).catch(error=>{
  const code=safeFailureCode(error,'DATABASE_BACKUP_OR_RECOVERY_FAILED');
  process.stderr.write(JSON.stringify({ok:false,code,rawDetailsWithheld:true,hostedRestorePerformed:false})+'\n',()=>process.exit(1));
 });
}
