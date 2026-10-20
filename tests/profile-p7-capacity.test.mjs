// P7 preparation: fresh loopback PG, simulated identities, local image files only.
// No .env loading, Auth provider, moderation network, object upload or hosted write.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {randomUUID,createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import sharp from 'sharp';
import {profileApplyPackage} from '../scripts/profile-p7-apply-package.mjs';
import {Repository} from '../src/lib/member-profile/repository.mjs';
import {normalizeImage} from '../src/lib/member-profile/images.mjs';

const out='output/qa/p7-capacity';await fs.mkdir(out,{recursive:true});
const directory=await fs.mkdtemp(path.join(os.tmpdir(),'infirals-p7-capacity-'));
const listener=net.createServer();await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));
const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
const password=randomUUID();
const runtime=new EmbeddedPostgres({databaseDir:directory,user:'postgres',password,port,persistent:true,initdbFlags:['--encoding=UTF8'],postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}});
const result={date:'2026-10-14',status:'RUNNING',scope:'Fresh loopback PostgreSQL + actual repository/image normalizer; 500 simulated Auth identities. No browser/HTTP/Auth login/hosted concurrency proof.',network:'No external requests; no .env loading',mediaBudgetBytes:500000000,checks:[],limitations:['No production CPU, network, moderation latency, email delivery or hosting limit benchmark','No physical 500 MB bucket populated; quota accounting separately exercised','Sample images do not represent every future upload'],runtimeDirectory:directory,port};
let db,repository,started=false,failed=false;
async function batch(items,concurrency,fn) {
  let next=0;const times=[];const begin=performance.now();
  await Promise.all(Array.from({length:concurrency},async()=>{while(next<items.length){const i=next++;const at=performance.now();await fn(items[i],i);times.push(performance.now()-at);}}));
  times.sort((a,b)=>a-b);return {requests:items.length,concurrency,elapsedMs:Math.round(performance.now()-begin),p50Ms:Math.round(times[Math.floor(times.length*.5)]),p95Ms:Math.round(times[Math.floor(times.length*.95)]),maxMs:Math.round(times.at(-1))};
}
try {
  await runtime.initialise();await runtime.start();started=true;
  db=new pg.Client({host:'127.0.0.1',port,user:'postgres',password,database:'postgres'});await db.connect();
  // Reuse the portable atomic rehearsal's minimal synthetic Auth/Storage bootstrap.
  const rehearsal=await fs.readFile('tests/profile-p7-atomic-apply.test.mjs','utf8');
  const bootstrap=rehearsal.match(/await db\.query\(`(create role anon;[\s\S]*?)`\);/);
  assert.ok(bootstrap,'Reviewed synthetic bootstrap missing');await db.query(bootstrap[1]);
  await db.query(await fs.readFile('supabase/migrations/202610110001_account_profiles.sql','utf8'));
  const bundle=await profileApplyPackage();await db.query(bundle.sql);result.bundleSha256=bundle.sha256;
  const chargeFile='supabase/migrations/20261014145200_member_profile_finalized_media_charge.sql';
  const chargeSql=await fs.readFile(chargeFile,'utf8');await db.query(chargeSql);
  // The current Repository snapshot also reads post-P7 connection/preferences
  // tables. Install those dependencies in this disposable database only.
  for(const file of ['20261015060000_member_profile_notifications_gallery.sql','20261015124500_member_profile_connection_flows.sql','20261015160000_member_profile_discord_signin_visibility.sql','20261015120407_member_profile_email_signin_capability.sql','20261015121526_member_profile_account_deletion.sql','20261015125442_member_profile_sessions_notifications_defaults.sql','20261015161000_member_profile_manual_counts.sql','20261018090000_member_profile_progress.sql']) {
    await db.query(await fs.readFile('supabase/migrations/'+file,'utf8'));
  }
  result.preparedAdditionalMigration={file:chargeFile,sha256:createHash('sha256').update(chargeSql).digest('hex'),hostedApplied:false};
  await db.query("create role capacity_adapter login noinherit password 'synthetic-local-only';grant authenticated,service_role to capacity_adapter");
  repository=new Repository(`postgresql://capacity_adapter:synthetic-local-only@127.0.0.1:${port}/postgres`);
  await db.query('update member_profile.release_settings set enabled=true,public_requests_hour=5000,egress_bytes_month=1000000000,processing_global_hour=30,private_data_bytes=50000000,receipt_bytes=25000000,cleanup_batch=10');
  await db.query("update member_profile.budgets set requests_per_member_hour=120,requests_global_hour=5000,storage_per_member_bytes=10485760,storage_global_bytes=500000000,staging_per_member=3,staging_ttl=interval '24 hours',uploads_per_member_day=10");
  const members=Array.from({length:500},(_,i)=>({id:randomUUID(),username:'capacity_'+String(i).padStart(3,'0')}));
  await db.query('insert into auth.users(id,email) select x.id,x.email from jsonb_to_recordset($1) x(id uuid,email text)',[JSON.stringify(members.map(m=>({id:m.id,email:m.username+'@example.invalid'})))]);
  result.onboarding=await batch(members,16,m=>repository.transaction(m.id,'authenticated',d=>d.query('select public.complete_account_profile($1,false,true)',[m.username]),'read committed'));
  result.profileSaves=await batch(members,16,async m=>{
    const initial=await repository.owner(m.id);
    await repository.admit(m.id,randomUUID());
    const saved=await repository.call(m.id,'authenticated','save_profile',[{...initial.profile,displayName:m.username,dob:'2000-01-01',bio:'Synthetic capacity test only'},0,randomUUID()]);assert.equal(saved.profileRevision,1);
  });
  result.ownerReads=await batch(members,32,async m=>{const row=await repository.owner(m.id);assert.equal(row.username,m.username);assert.equal(row.profileRevision,1);});
  result.publicReads=await batch(members,32,async m=>{const dto=await repository.transaction(null,'service_role',d=>d.query('select public.get_member_overview($1) result',[m.username]),'read committed');const serialized=JSON.stringify(dto.rows[0].result);assert.notEqual(dto.rows[0].result,null);assert.ok(!serialized.includes(m.id));assert.ok(!serialized.includes('2000-01-01'));});
  const counts=(await db.query('select (select count(*)::int from auth.users) users,(select count(*)::int from public.account_profiles) onboarding,(select count(*)::int from member_profile.content) profiles,(select count(*)::int from member_profile.username_reservations) reservations')).rows[0];assert.deepEqual(counts,{users:500,onboarding:500,profiles:500,reservations:500});result.counts=counts;
  result.checks.push({name:'500 synthetic members: real onboarding/profile save, owner read, sanitized public projection',status:'PASS'});
  async function admissionBurst(cap,count) {
    await db.query('update member_profile.release_settings set processing_global_hour=$1',[cap]);
    await db.query("delete from member_profile.release_counters where kind='processing'"); // Own fresh synthetic counters only.
    let admitted=0,limited=0;
    const timing=await batch(members.slice(0,count),16,async m=>{try{await repository.admit(m.id,randomUUID(),'upload_processing');admitted++;}catch(e){if(e.message==='RATE_LIMITED')limited++;else throw e;}});
    assert.equal(admitted,Math.min(cap,count));assert.equal(limited,Math.max(0,count-cap));return {cap,admitted,limited,...timing};
  }
  result.admissionBursts=[await admissionBurst(30,60),await admissionBurst(100,120)];
  result.checks.push({name:'Committed processing gate admits exactly cap and safely limits excess',status:'PASS'});
  // Actual SQL storage reservation at the configured 500 MB boundary. Existing synthetic rows retained.
  await db.query('update member_profile.release_settings set processing_global_hour=10000');
  await repository.call(members[0].id,'service_role','reserve_asset',['avatar','image/png',1024,1000000,randomUUID()]);
  await db.query('update member_profile.budgets set storage_global_bytes=1000000');
  await assert.rejects(repository.call(members[1].id,'service_role','reserve_asset',['avatar','image/png',1024,1000000,randomUUID()]),/RATE_LIMITED/);
  await db.query('update member_profile.budgets set storage_global_bytes=500000000');
  await repository.call(members[1].id,'service_role','reserve_asset',['avatar','image/png',1024,1000000,randomUUID()]);
  result.checks.push({name:'Storage full denies new reservation without deleting existing profile/assets',status:'PASS',scope:'Boundary lowered to existing synthetic reserved bytes; restored 500 MB admits next reservation'});
  const charged=await repository.call(members[2].id,'service_role','reserve_asset',['character','image/png',1024,4194304,randomUUID()]);
  await assert.rejects(repository.call(members[2].id,'service_role','finalize_asset',[charged.assetId,80000,400,780,400,780,1,false,randomUUID()]),/IMAGE_INVALID/);
  assert.equal(Number((await db.query('select reserved_bytes from member_profile.assets where id=$1',[charged.assetId])).rows[0].reserved_bytes),4194304);
  const finalKey=randomUUID();await repository.call(members[2].id,'service_role','finalize_asset',[charged.assetId,80000,400,780,400,780,1,true,finalKey]);
  await repository.call(members[2].id,'service_role','finalize_asset',[charged.assetId,80000,400,780,400,780,1,true,finalKey]);
  const finalized=(await db.query('select reserved_bytes,output_bytes from member_profile.assets where id=$1',[charged.assetId])).rows[0];assert.equal(Number(finalized.reserved_bytes),80000);assert.equal(Number(finalized.output_bytes),80000);
  result.checks.push({name:'Prepared accounting fix charges verified final output; rejection keeps full reservation and replay preserves charge',status:'PASS',scope:'Synthetic SQL finalize only; does not claim physical Storage upload'});
  const sources=[['public/assets/team/sblock.webp','avatar'],['public/assets/team/rupesh.webp','avatar'],['public/assets/team/darky.webp','avatar'],['public/assets/profile-design/jett.webp','character'],['public/assets/profile-design/killjoy.webp','character']];
  const files=await fs.readdir('public/assets/profile-design/characters');sources.push(['public/assets/profile-design/characters/'+files.find(f=>f.endsWith('.webp')),'character']);
  result.images=[];const inputs=[];const previews=[];
  for(const [file,kind] of sources) {
    const input=await fs.readFile(file);const original=await sharp(input).metadata();
    const square=Math.min(original.width,original.height);
    const rectangle=kind==='avatar'?{left:Math.floor((original.width-square)/2),top:0,width:square,height:square}:null;
    const at=performance.now();const normalized=await normalizeImage(input,kind,'image/webp',rectangle);const meta=await sharp(normalized.buffer).metadata();
    const name=String(result.images.length)+'-'+kind+'.webp';await fs.writeFile(path.join(out,name),normalized.buffer);
    assert.equal(meta.format,'webp');assert.ok(!meta.exif);assert.ok(!meta.icc);
    if(kind==='avatar')assert.equal(normalized.width,512);else assert.ok(Math.max(normalized.width,normalized.height)<=1600);
    if(kind==='character'&&original.hasAlpha)assert.equal(meta.hasAlpha,true);
    result.images.push({source:file,sourceSha256:createHash('sha256').update(input).digest('hex'),kind,inputBytes:input.length,outputBytes:normalized.bytes,width:normalized.width,height:normalized.height,hasAlpha:meta.hasAlpha,normalizeMs:Math.round(performance.now()-at),crop:rectangle,output:path.join(out,name)});
    inputs.push({input,kind,rectangle});
    previews.push(await sharp(normalized.buffer).resize(280,280,{fit:'contain',background:'#e9e4cf'}).flatten({background:'#e9e4cf'}).png().toBuffer());
  }
  const composite=await sharp({create:{width:840,height:560,channels:3,background:'#e9e4cf'}}).composite(previews.map((input,i)=>({input,left:(i%3)*280,top:Math.floor(i/3)*280}))).png().toBuffer();await fs.writeFile(path.join(out,'normalized-contact-sheet.png'),composite);
  result.imageBursts=[];for(const concurrency of [1,4,8]) result.imageBursts.push(await batch(Array.from({length:24},(_,i)=>inputs[i%inputs.length]),concurrency,async x=>{await normalizeImage(x.input,x.kind,'image/webp',x.rectangle);}));
  // Deliberately difficult deterministic synthetic input; existing optimized art
  // is insufficient evidence for arbitrary uploaded photos/noisy PNGs.
  const raw=Buffer.alloc(2048*2048*4);let noise=123456789;
  for(let i=0;i<raw.length;i+=4){noise^=noise<<13;noise^=noise>>>17;noise^=noise<<5;raw[i]=noise&255;raw[i+1]=(noise>>>8)&255;raw[i+2]=(noise>>>16)&255;raw[i+3]=(i/4)%17===0?0:255;}
  const png=await sharp(raw,{raw:{width:2048,height:2048,channels:4}}).png().toBuffer();
  result.stressImages=[];for(const kind of ['avatar','character']) {const input=kind==='avatar'?await sharp(png).flatten({background:'#fff'}).jpeg({quality:95}).toBuffer():png;const mime=kind==='avatar'?'image/jpeg':'image/png';assert.ok(input.length<=(kind==='avatar'?10485760:15728640));const at=performance.now();const normalized=await normalizeImage(input,kind,mime,null);const metadata=await sharp(normalized.buffer).metadata();if(kind==='character')assert.equal(metadata.hasAlpha,true);result.stressImages.push({kind,input:'Deterministic synthetic high-entropy 2048px '+mime,inputBytes:input.length,outputBytes:normalized.bytes,width:normalized.width,height:normalized.height,normalizeMs:Math.round(performance.now()-at)});}
  result.checks.push({name:'Actual normalizer: six local samples, metadata stripping, dimensions and character alpha; 72 decodes in bounded bursts',status:'PASS'});
  result.byteCounters=(await db.query('select kind,used::text from member_profile.release_counters where kind in (\'private-bytes\',\'receipt-bytes\')')).rows;
  await db.query('update member_profile.release_settings set enabled=false,maintenance_enabled=false');
  const hold=(await db.query('select enabled,maintenance_enabled from member_profile.release_settings')).rows[0];assert.deepEqual(hold,{enabled:false,maintenance_enabled:false});
  assert.equal((await repository.transaction(null,'service_role',d=>d.query('select public.get_member_overview($1) result',[members[0].username]))).rows[0].result,null);
  await assert.rejects(repository.owner(members[0].id),/UNAVAILABLE/);
  assert.equal((await db.query('select count(*)::int n from member_profile.content')).rows[0].n,500);
  result.checks.push({name:'Final independent DB hold denies profile read/projection and preserves all 500 rows',status:'PASS'});
  result.status='PASS';
} catch(error) {failed=true;result.status='FAIL';result.error=error?.message??String(error);console.error(result.error);}
finally {
  await repository?.close();await db?.end();if(started)await runtime.stop();result.processCleanup='Own loopback database stopped; files preserved';
  await fs.writeFile('docs/accounts/profile/evidence/p7-capacity-20261014.json',JSON.stringify(result,null,2)+'\n');console.log(result.status,'P7 isolated capacity checks');
}
if(failed)process.exit(1);
