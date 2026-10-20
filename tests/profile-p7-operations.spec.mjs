// Real isolated Auth/SQL/private Storage; own synthetic fixtures only. Never .env.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import pg from 'pg';
import sharp from 'sharp';
import {maintenanceCycle} from '../scripts/lib/profile-p7-maintenance.mjs';
import {Repository} from '../src/lib/member-profile/repository.mjs';
import {writeMediaArchive,readMediaArchive} from '../scripts/lib/profile-p7-media-recovery.mjs';

const base=process.env.P3_API_TEST_URL,authURL=process.env.P2_SUPABASE_TEST_URL;
assert.equal(process.env.P2_DISPOSABLE_TEST_WRITES,'yes');
for(const target of [base,authURL,process.env.P2_SUPABASE_TEST_DB_URL,process.env.P3_ADAPTER_TEST_DB_URL])assert.equal(new URL(target).hostname,'127.0.0.1');
const admin=createClient(authURL,process.env.P2_SUPABASE_TEST_SERVICE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const db=new pg.Client({connectionString:process.env.P2_SUPABASE_TEST_DB_URL});await db.connect();
const pool=new pg.Pool({connectionString:process.env.P3_ADAPTER_TEST_DB_URL,max:4});
const storage=admin.storage.from('profile-media');const users=[],checks=[];const recoveryKey=randomBytes(32);
let failure,attached,staging,future,recoveryBucket;
const checked=async(name,fn)=>{await fn();checks.push({name,status:'PASS',scope:'Fresh loopback GoTrue/PostgreSQL/Storage/Next and own synthetic files'});console.log('PASS',name);};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const cycle=(options={})=>maintenanceCycle({pool,storage,storageOrigin:authURL,operationRole:'member_profile_maintenance',...options});
async function member() {
  const username='ops_'+randomUUID().replaceAll('-','').slice(0,12),email=username+'@example.invalid',password=randomUUID()+'Ab1!';
  const created=await admin.auth.admin.createUser({email,password,email_confirm:true});assert.ifError(created.error);users.push(created.data.user.id);
  const client=createClient(authURL,process.env.P2_SUPABASE_TEST_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const login=await client.auth.signInWithPassword({email,password});assert.ifError(login.error);
  assert.ifError((await client.rpc('complete_account_profile',{p_username:username,p_marketing_opt_in:false,p_terms_accepted:true})).error);
  return {id:created.data.user.id,username,token:login.data.session.access_token};
}
async function request(member,url,method='GET',body) {
  return fetch(base+url,{method,headers:{Origin:base,Authorization:'Bearer '+member.token,...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},body:body instanceof FormData?body:body?JSON.stringify(body):undefined});
}
async function upload(member,color) {
  const bytes=await sharp({create:{width:64,height:64,channels:4,background:color}}).png().toBuffer();
  const form=new FormData();form.set('file',new Blob([bytes],{type:'image/png'}),'synthetic.png');form.set('kind','avatar');form.set('crop','null');form.set('requestKey',randomUUID());
  const response=await request(member,'/api/member-profile/assets','POST',form);const text=await response.text();assert.equal(response.status,200,text);return JSON.parse(text);
}
try {
  const owner=await member();const initial=await (await request(owner,'/api/member-profile')).json();
  attached=await upload(owner,'#357b6d');
  const saved=await request(owner,'/api/member-profile','PATCH',{contractVersion:'member-profile-v2',profile:{...initial.profile,dob:'2000-01-01',avatarAssetId:attached.assetId,avatarPreference:'custom'},expectedRevision:initial.profileRevision,requestKey:randomUUID()});assert.equal(saved.status,200,await saved.text());
  staging=await upload(owner,'#edc64c');
  await db.query("update member_profile.assets set expires_at=now()-interval '1 day' where id=$1",[staging.assetId]); // Labelled expiry injection for own fixture.
  future=await upload(owner,'#927db5');
  await db.query("update member_profile.assets set expires_at=now()-interval '1 day',cleanup_after=now()+interval '2 days' where id=$1",[future.assetId]); // Test-only future retention marker, not a product policy.
  await checked('Original SQL reproduces premature future-deadline claim in a rolled-back synthetic transaction',async()=>{
    await db.query('begin');
    try {
      await db.query('update member_profile.release_settings set maintenance_enabled=true');
      assert.ok((await db.query('select id from member_profile.operator_cleanup_candidates()')).rows.some(x=>x.id===future.assetId));
      assert.equal(typeof (await db.query('select member_profile.operator_claim_cleanup($1) key',[future.assetId])).rows[0].key,'string');
    } finally {await db.query('rollback');}
  });
  await db.query(await fs.readFile('docs/accounts/profile/review/cleanup-deadlines-and-role.sql','utf8')); // Review candidate: isolated only.
  await db.query('grant member_profile_maintenance to '+pg.escapeIdentifier(decodeURIComponent(new URL(process.env.P3_ADAPTER_TEST_DB_URL).username))); // Own loopback adapter only; no hosted membership grant.
  await checked('Prepared minimal role has only settings reads and cleanup RPCs; future deadline denies candidate and direct claim',async()=>{
    const privileges=(await db.query("select has_table_privilege('member_profile_maintenance','member_profile.state','select') private_read,has_function_privilege('member_profile_maintenance','member_profile.operator_claim_cleanup(uuid)','execute') claim,rolcanlogin,rolsuper,rolbypassrls from pg_roles where rolname='member_profile_maintenance'")).rows[0];
    assert.equal(privileges.private_read,false);assert.equal(privileges.claim,true);assert.equal(privileges.rolcanlogin,false);assert.equal(privileges.rolsuper,false);assert.equal(privileges.rolbypassrls,false);
    await db.query('begin');
    try {
      await db.query('update member_profile.release_settings set maintenance_enabled=true');
      assert.ok(!(await db.query('select id from member_profile.operator_cleanup_candidates()')).rows.some(x=>x.id===future.assetId));
      assert.equal((await db.query('select member_profile.operator_claim_cleanup($1) key',[future.assetId])).rows[0].key,null);
      const result=await db.query('select status,reserved_bytes from member_profile.assets where id=$1',[future.assetId]);assert.equal(result.rows[0].status,'ready');assert.ok(Number(result.rows[0].reserved_bytes)>0);
    } finally {await db.query('rollback');}
  });
  await checked('Owner repository skips future deadline; owner direct cleanup claim also denies without receipt or charge changes',async()=>{
    const repository=new Repository(process.env.P3_ADAPTER_TEST_DB_URL);
    try {
      assert.ok(!(await repository.cleanupCandidates(owner.id)).some(x=>x.id===future.assetId));
      const before=(await db.query('select count(*)::int n from member_profile.operations where owner_id=$1',[owner.id])).rows[0].n;
      await assert.rejects(repository.call(owner.id,'service_role','claim_cleanup',[future.assetId,randomUUID()]),error=>error.code==='42501'&&error.message==='FORBIDDEN');
      assert.equal((await db.query('select count(*)::int n from member_profile.operations where owner_id=$1',[owner.id])).rows[0].n,before);
      assert.equal((await db.query('select status from member_profile.assets where id=$1',[future.assetId])).rows[0].status,'ready');
    }finally{await repository.close();}
  });
  await checked('Maintenance OFF skips all object access; remote cleanup request rejected',async()=>{
    await db.query('update member_profile.release_settings set maintenance_enabled=false');
    let calls=0;const forbiddenStorage={remove:async()=>{calls++;throw new Error('unexpected');}};
    const r=await cycle({storage:forbiddenStorage,allowIsolatedCleanup:true});assert.equal(r.held,true);assert.equal(calls,0);
    await assert.rejects(cycle({storageOrigin:'https://example.invalid',allowIsolatedCleanup:true}),/LIVE_CLEANUP_NOT_AUTHORIZED/);
  });
  const assets=(await db.query('select id,storage_key,status,reserved_bytes,output_bytes from member_profile.assets where id=any($1)',[[attached.assetId,staging.assetId]])).rows;
  const entries=[];for(const asset of assets){const file=await storage.download(asset.storage_key);assert.ifError(file.error);const bytes=Buffer.from(await file.data.arrayBuffer());entries.push({storageKey:asset.storage_key,bytes,metadata:{assetId:asset.id,status:asset.status,availableAtSnapshot:true,attached:asset.id===attached.assetId}});}
  await fs.mkdir('output/qa/p7-release',{recursive:true});
  const archive=await fs.mkdtemp(path.resolve('output/qa/p7-release/media-recovery-fixture-'));
  await checked('Actual private object downloads encrypted with private metadata; source objects preserved',async()=>{
    const result=await writeMediaArchive(archive,entries,recoveryKey);assert.equal(result.objects,2);assert.equal(result.keyIncluded,false);
    const encryptedManifest=await fs.readFile(path.join(archive,'manifest.p7media'));assert.ok(!encryptedManifest.includes(Buffer.from(owner.id)));
    for(const entry of entries)assert.ifError((await storage.info(entry.storageKey)).error);
    assert.equal((await fetch(authURL+'/storage/v1/object/public/profile-media/'+entries[0].storageKey)).ok,false);
  });
  await checked('Wrong recovery key and ciphertext tampering reject before restore; archive cannot overwrite',async()=>{
    const readAll=async(folder,key)=>{for await(const entry of readMediaArchive(folder,key))entry.bytes.fill(0);};
    await assert.rejects(readAll(archive,randomBytes(32)));
    const tampered=await fs.mkdtemp(path.resolve('output/qa/p7-release/media-tampered-fixture-'));
    for(const file of await fs.readdir(archive))await fs.copyFile(path.join(archive,file),path.join(tampered,file));
    const file=path.join(tampered,'0000.p7media');const blob=await fs.readFile(file);blob[blob.length-1]^=1;await fs.writeFile(file,blob);
    await assert.rejects(readAll(tampered,recoveryKey));
    await assert.rejects(writeMediaArchive(archive,entries,recoveryKey),/EEXIST/);
  });
  await db.query('update member_profile.state set available=false where owner_id=$1',[owner.id]); // Simulate a later privacy restriction.
  await checked('Recovery restores exact bytes only into new private loopback bucket; latest restriction remains',async()=>{
    recoveryBucket='p7-recovery-'+randomUUID();assert.ifError((await admin.storage.createBucket(recoveryBucket,{public:false})).error);
    const destination=admin.storage.from(recoveryBucket);let restored=0;
    for await(const entry of readMediaArchive(archive,recoveryKey)) {
      assert.equal(entry.metadata.availableAtSnapshot,true); // Stale archive must not reverse current state.
      assert.ifError((await destination.upload(entry.storageKey,entry.bytes,{contentType:'image/webp',upsert:false})).error);
      const downloaded=await destination.download(entry.storageKey);assert.ifError(downloaded.error);assert.equal(sha(Buffer.from(await downloaded.data.arrayBuffer())),sha(entry.bytes));entry.bytes.fill(0);restored++;
    }
    assert.equal(restored,2);assert.equal((await db.query('select available from member_profile.state where owner_id=$1',[owner.id])).rows[0].available,false);
    assert.equal((await fetch(base+'/api/member-profile/public/'+owner.username)).status,404);
    assert.equal((await fetch(base+'/api/profile-media/'+attached.assetId)).status,404);
  });
  await db.query('update member_profile.release_settings set maintenance_enabled=true');
  await checked('Dry-run lists unattached candidate and never deletes; attached image preserved for inactive owner',async()=>{
    const report=await cycle();assert.equal(report.candidates,1);assert.equal(report.claimed,0);assert.equal(report.deleted,0);
    const attachedKey=assets.find(x=>x.id===attached.assetId).storage_key;assert.ifError((await storage.info(attachedKey)).error);
  });
  await checked('Overlapping maintenance cycle skips while advisory lock held',async()=>{
    const lock=await pool.connect();try {await lock.query("select pg_advisory_lock(hashtextextended('member-profile:p7-maintenance',0))");assert.equal((await cycle()).busy,true);}finally{await lock.query("select pg_advisory_unlock(hashtextextended('member-profile:p7-maintenance',0))");lock.release();}
  });
  await checked('Failed object removal retains delete_pending and charged bytes; no acknowledgement',async()=>{
    const report=await cycle({allowIsolatedCleanup:true,storage:{remove:async()=>({error:new Error('test-only injected outage')})}});assert.equal(report.failed,1);assert.equal(report.acknowledged,0);
    const row=(await db.query('select status,reserved_bytes from member_profile.assets where id=$1',[staging.assetId])).rows[0];assert.equal(row.status,'delete_pending');assert.ok(Number(row.reserved_bytes)>0);
  });
  await checked('Successful retry confirms physical absence, then acknowledges; attached object and reservation retained',async()=>{
    const report=await cycle({allowIsolatedCleanup:true});assert.equal(report.acknowledged,1);assert.equal(report.failed,0);
    assert.equal((await db.query('select status from member_profile.assets where id=$1',[staging.assetId])).rows[0].status,'deleted');
    assert.ifError((await storage.info(assets.find(x=>x.id===attached.assetId).storage_key)).error);
    assert.equal((await db.query('select count(*)::int n from member_profile.username_reservations where owner_id=$1',[owner.id])).rows[0].n,1);
  });
}catch(error){failure=error;console.error(error.stack);}
finally {
  recoveryKey.fill(0);await db.query('update member_profile.release_settings set maintenance_enabled=false').catch(()=>{});
  // Only this fresh disposable stack's own fixtures; hosted deletes are impossible by target guards.
  for(const id of users){const keys=(await db.query('select storage_key from member_profile.assets where owner_id=$1',[id])).rows.map(x=>x.storage_key);if(keys.length)await storage.remove(keys);if(recoveryBucket){await admin.storage.from(recoveryBucket).remove(keys);await admin.storage.deleteBucket(recoveryBucket);}await admin.auth.admin.deleteUser(id);}
  await pool.end();await db.end();
  await fs.writeFile('docs/accounts/profile/evidence/p7-operations-recovery-20261014.json',JSON.stringify({date:'2026-10-14',status:failure?'FAIL':'PASS',scope:'Disposable actual Auth/PostgreSQL/private Storage/Next; own synthetic objects, no hosted writes/deletes or deployed scheduler',checks,encryptedFixtureKey:'Ephemeral test key wiped; archive is a test artifact, not owner disaster recovery',injections:'Synthetic identities/moderation approval, expired staging timestamp, later unavailable state and deletion outage',productionScheduler:'NOT_DEPLOYED',...(failure?{failure:failure.message}:{})},null,2)+'\n');
}
if(failure)throw failure;
