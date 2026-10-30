import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {validateConnection,validateMetadata,framePayload,unpackPayload,runBackupJob,pathsFor,encryptedArchiveHash,successfulRestoreMatches,certificatePath,assertRestoreLoopback,canReuseDailyBackup} from '../scripts/hosting/oracle-backup-database.mjs';

test('daily backup reuse follows IST calendar day as well as age',()=>{
 const manual='2026-10-26T13:07:00+05:30';
 assert.equal(canReuseDailyBackup(manual,Date.parse('2026-10-27T03:00:00+05:30')),false,'next scheduled IST day requires a new copy even within 23 hours');
 assert.equal(canReuseDailyBackup(manual,Date.parse('2026-10-26T18:00:00+05:30')),true,'same-day logon can reuse the verified copy');
 assert.equal(canReuseDailyBackup('2026-10-26T20:00:00Z',Date.parse('2026-10-27T00:30:00Z')),true,'one IST day may span two UTC dates');
 assert.equal(canReuseDailyBackup('2026-10-26T00:01:00+05:30',Date.parse('2026-10-26T23:30:00+05:30')),false,'age safeguard still applies within the same IST day');
 for(const created of ['invalid-date','2026-10-26T19:00:00+05:30',null,undefined])assert.equal(canReuseDailyBackup(created,Date.parse('2026-10-26T18:00:00+05:30')),false);
 assert.equal(canReuseDailyBackup(manual,NaN),false);
});

test('restore address guard permits the bound host including PostgreSQL inet host mask only',()=>{
 for(const address of ['127.0.0.1','127.0.0.1/32'])assert.doesNotThrow(()=>assertRestoreLoopback(address));
 for(const address of ['127.0.0.1/8','127.0.0.2','127.0.0.2/32','localhost','0.0.0.0','92.4.89.121','::1',null,undefined])assert.throws(()=>assertRestoreLoopback(address),/RESTORE_TARGET_NOT_LOOPBACK/);
});

test('relative database CA path resolves against its credential data root',()=>{
 assert.equal(certificatePath('certificates/supabase.crt',path.resolve('existing-private-data')),path.resolve('existing-private-data/certificates/supabase.crt'));
 const absolute=path.resolve('shared-certificate.crt');
 assert.equal(certificatePath(absolute,path.resolve('another-root')),absolute);
});

test('CLI failure stays nonzero even when a dependency beforeExit hook requests zero',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'infirals-backup-exit-test-'));
 try {
  await fs.mkdir(path.join(directory,'node_modules/pg'),{recursive:true});
  await fs.mkdir(path.join(directory,'node_modules/embedded-postgres'),{recursive:true});
  await fs.writeFile(path.join(directory,'node_modules/pg/package.json'),'{"main":"index.cjs"}');
  await fs.writeFile(path.join(directory,'node_modules/pg/index.cjs'),'module.exports = {};');
  await fs.writeFile(path.join(directory,'node_modules/embedded-postgres/package.json'),'{"type":"module","exports":"./index.js"}');
  await fs.writeFile(path.join(directory,'node_modules/embedded-postgres/index.js'),"process.once('beforeExit',()=>process.exit(0)); export default class {};");
  const runner=fileURLToPath(new URL('../scripts/hosting/oracle-backup-database.mjs',import.meta.url));
  const result=spawnSync(process.execPath,[runner,'backup','--data-root',directory,'--dependencies-root',directory],{encoding:'utf8',timeout:10000,windowsHide:true});
  assert.equal(result.status,1);
  assert.equal(JSON.parse(result.stderr).ok,false);
  assert.equal(result.stderr.includes('ENOENT'),false);
  // Exercise the complete configuration path up to the database constructor,
  // with a synthetic driver that never creates a network connection.
  await fs.writeFile(path.join(directory,'node_modules/pg/index.cjs'),"module.exports = {Client:class {constructor(){throw Error('SYNTHETIC_CONNECTION_REACHED')}}};");
  await fs.writeFile(path.join(directory,'.env.local'),'PROFILE_RELEASE_DATABASE_URL=postgresql://postgres.uvyolagblkpfmagfxskg:synthetic@aws-0-ap-south-1.pooler.supabase.com:5432/postgres\nMEMBER_PROFILE_DATABASE_CA_FILE=synthetic-ca.crt\n');
  await fs.writeFile(path.join(directory,'synthetic-ca.crt'),'-----BEGIN CERTIFICATE-----\nsynthetic-test-only\n');
  const configured=spawnSync(process.execPath,[runner,'backup','--data-root',directory,'--dependencies-root',directory],{encoding:'utf8',timeout:10000,windowsHide:true});
  assert.equal(configured.status,1);
  assert.equal(JSON.parse(configured.stderr).code,'SYNTHETIC_CONNECTION_REACHED');
 }finally{
  const real=await fs.realpath(directory);
  assert.equal(path.dirname(real),await fs.realpath(os.tmpdir()));
  assert.ok(path.basename(real).startsWith('infirals-backup-exit-test-'));
  await fs.rm(real,{recursive:true});
 }
});

test('reviewed source root stays separate from existing credential, tools and output root',()=>{
 const paths=pathsFor({root:path.resolve('reviewed-source'),'data-root':path.resolve('existing-private-data')});
 assert.equal(paths.script,path.resolve('reviewed-source/scripts/hosting/oracle-backup.py'));
 assert.equal(paths.folder,path.resolve('existing-private-data/output/oracle-migration-20261026/backups/database'));
 assert.equal(paths.pgDump,path.resolve('existing-private-data/output/qa/p7-release/tools/bin/pg_dump.exe'));
 const separate=pathsFor({root:path.resolve('reviewed-source'),'data-root':path.resolve('existing-private-data'),'backup-root':path.resolve('approved-recovery')});
 assert.equal(separate.folder,path.resolve('approved-recovery/database'));
 assert.equal(separate.script,paths.script);
});

test('restore success is bound to the encrypted file content, so a changed archive is rechecked',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'infirals-backup-test-'));
 const filename=path.join(directory,'synthetic.infbackup');
 try {
  await fs.writeFile(filename,'synthetic encrypted archive');
  const report={archive:filename,allCountsAndFingerprintsMatch:true,testDatabaseRemoved:true,encryptedSha256:await encryptedArchiveHash(filename)};
  assert.equal(await successfulRestoreMatches(report,filename),true);
  await fs.writeFile(filename,'changed synthetic encrypted archive');
  assert.equal(await successfulRestoreMatches(report,filename),false);
  assert.equal(await successfulRestoreMatches({...report,encryptedSha256:undefined},filename),false);
 }finally{await fs.unlink(filename);await fs.rmdir(directory);}
});

function fixture() {
 const dump=Buffer.from('PGDMPsynthetic-database-backup');
 const metadata={version:1,target:'uvyolagblkpfmagfxskg',schemas:['public','auth','member_profile','esports_studio'],roles:['authenticated','service_role'],extensions:[{extname:'pgcrypto',nspname:'extensions'}],checks:{'public.account_profiles':{rows:1,fingerprint:'a'.repeat(32)}},archiveBytes:dump.length,archiveSha256:createHash('sha256').update(dump).digest('hex')};
 return {dump,metadata};
}

test('database connection guard accepts only existing hosted project and strips driver TLS query overrides',()=>{
 const url=validateConnection('postgresql://postgres.uvyolagblkpfmagfxskg:synthetic@aws-0-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=disable');
 assert.equal(url.searchParams.has('sslmode'),false);
 for(const target of ['postgresql://postgres:synthetic@localhost/postgres','postgresql://postgres.other:synthetic@aws-0-ap-south-1.pooler.supabase.com/postgres','https://db.uvyolagblkpfmagfxskg.supabase.co/postgres'])assert.throws(()=>validateConnection(target));
});

test('feedback backup metadata roundtrips while prior archives remain supported',()=>{
 const {metadata,dump}=fixture();
 assert.doesNotThrow(()=>validateMetadata(metadata));
 metadata.schemas.push('content_feedback');
 metadata.schemas.push('supabase_migrations');
 metadata.checks['content_feedback.votes']={rows:3,fingerprint:'b'.repeat(32)};
 metadata.checks['content_feedback.write_limits']={rows:2,fingerprint:'c'.repeat(32)};
 metadata.checks['supabase_migrations.schema_migrations']={rows:4,fingerprint:'d'.repeat(32)};
 const recovered=unpackPayload(framePayload(metadata,dump));
 assert.deepEqual(recovered.metadata,metadata);
 assert.deepEqual(recovered.dump,dump);
 const missingSchema=structuredClone(metadata);
 missingSchema.schemas=missingSchema.schemas.filter(value=>value!=='content_feedback');
 assert.throws(()=>validateMetadata(missingSchema),/RECOVERY_CHECKS_INVALID/);
});

test('framed internal database pipe validates metadata, dump type, size and hash',()=>{
 const {metadata,dump}=fixture();
 const framed=framePayload(metadata,dump);
 assert.deepEqual(unpackPayload(framed).dump,dump);
 const corrupt=Buffer.from(framed);corrupt[corrupt.length-1]^=1;
 assert.throws(()=>unpackPayload(corrupt),/HASH_MISMATCH/);
 assert.throws(()=>unpackPayload(Buffer.from('short')),/PIPE_INVALID/);
 for(const mutate of [m=>m.schemas.push('unreviewed'),m=>m.roles.push('postgres'),m=>m.extensions.push({extname:'untrusted',nspname:'public'}),m=>m.checks['outside.private']={rows:1,fingerprint:'a'.repeat(32)}]) {
  const invalid=structuredClone(metadata);mutate(invalid);assert.throws(()=>validateMetadata(invalid));
 }
});

test('SSH pull failure does not stop independent DB export and restore verification, but job remains failed',async()=>{
 let backed=false,verified=false,saved;
 const result=await runBackupJob({
  pullMedia:async()=>{throw Error('SSH_KEY_LOCKED');},findRecentDatabase:async()=>null,
  createDatabase:async()=>{backed=true;return {archive:'new-database.infbackup'};},
  findVerifiedRestore:async()=>false,verifyDatabaseArchive:async archive=>{assert.equal(archive,'new-database.infbackup');verified=true;return {allCountsAndFingerprintsMatch:true};},
  saveReport:async report=>{saved=report;},
 });
 assert.equal(backed,true);assert.equal(verified,true);assert.equal(result.ok,false);
 assert.equal(saved.media.code,'SSH_KEY_LOCKED');assert.equal(result.database.archive,'new-database.infbackup');
});

test('fresh backup with a failed prior restore retries verification on the next job',async()=>{
 let previous=null,backups=0,attempts=0;
 const dependencies={
  pullMedia:async()=>({ciphertextOnly:true}),findRecentDatabase:async()=>previous,
  createDatabase:async()=>{backups++;previous={archive:'same-immutable.infbackup'};return previous;},
  findVerifiedRestore:async()=>false,
  verifyDatabaseArchive:async()=>{attempts++;if(attempts===1)throw Error('RESTORE_FAILED');return {allCountsAndFingerprintsMatch:true,testDatabaseRemoved:true};},
  saveReport:async()=>{},
 };
 assert.equal((await runBackupJob(dependencies)).ok,false);
 const retried=await runBackupJob(dependencies);
 assert.equal(retried.ok,true);assert.equal(backups,1);assert.equal(attempts,2);
 assert.equal(retried.database.skippedFreshBackup,true);
 assert.equal(retried.restoreVerification.skippedFreshVerification,undefined);
});

test('only a matching successful restore permits skipping a fresh archive verification',async()=>{
 let verified=0;
 const dependencies={pullMedia:async()=>({ciphertextOnly:true}),findRecentDatabase:async()=>({archive:'verified.infbackup'}),createDatabase:async()=>{throw Error('UNEXPECTED_EXPORT');},findVerifiedRestore:async archive=>archive==='verified.infbackup',verifyDatabaseArchive:async()=>{verified++;return {};},saveReport:async()=>{}};
 const result=await runBackupJob(dependencies);
 assert.equal(result.ok,true);assert.equal(verified,0);assert.equal(result.restoreVerification.skippedFreshVerification,true);
 dependencies.findVerifiedRestore=async()=>{throw Error('MISSING_VERIFICATION_RECORD');};
 await runBackupJob(dependencies);
 assert.equal(verified,1);
});

test('DB export failure is recorded with no successful restore claim and no raw diagnostics',async()=>{
 const result=await runBackupJob({pullMedia:async()=>({ciphertextOnly:true}),findRecentDatabase:async()=>null,createDatabase:async()=>{throw Error('connection string contains synthetic credential');},findVerifiedRestore:async()=>false,verifyDatabaseArchive:async()=>{throw Error('MUST_NOT_RUN');},saveReport:async()=>{}});
 assert.equal(result.ok,false);assert.equal(result.database.code,'BACKUP_STEP_FAILED');
 assert.equal(result.restoreVerification.code,'NO_CURRENT_DATABASE_BACKUP_TO_VERIFY');
 assert.equal(JSON.stringify(result).includes('synthetic credential'),false);
 const untyped=await runBackupJob({pullMedia:async()=>{throw undefined;},findRecentDatabase:async()=>null,createDatabase:async()=>{throw 'synthetic private detail';},findVerifiedRestore:async()=>false,verifyDatabaseArchive:async()=>{},saveReport:async()=>{}});
 assert.equal(untyped.ok,false);assert.equal(untyped.media.code,'BACKUP_STEP_FAILED');assert.equal(untyped.database.code,'BACKUP_STEP_FAILED');
 assert.equal(JSON.stringify(untyped).includes('synthetic private detail'),false);
});
