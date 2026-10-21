// Real disposable PostgreSQL, simulated Supabase auth/storage schemas. NEVER reads .env.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';

const folder = await fs.mkdtemp(path.join(os.tmpdir(),'infirals-p2-'));
const port = 55432;
const password = randomUUID();
const runtime = new EmbeddedPostgres({databaseDir:folder,user:'postgres',password,port,persistent:true,initdbFlags:['--encoding=UTF8'],
  postgresFlags:['-c','listen_addresses=127.0.0.1'],onLog:()=>{},onError:()=>{}});
const config = {host:'127.0.0.1',port,user:'postgres',password,database:'postgres'};
const clients = [];
const results = [];
const A='10000000-0000-4000-8000-000000000001', B='20000000-0000-4000-8000-000000000002', C='30000000-0000-4000-8000-000000000003';
let admin;
async function connect(role='postgres',id='') {
  const client = new pg.Client(config); await client.connect(); clients.push(client);
  if(role!=='postgres') await client.query(`set role ${role}`);
  await client.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
  return client;
}
async function check(name,fn) { await fn(); results.push({name,result:'PASS'}); console.log('PASS',name); }
async function fails(client,sql,args,message) {
  await assert.rejects(client.query(sql,args),error=>message.test(error.message));
}
async function call(client,name,args) {
  const p=args.map((_,i)=>`$${i+1}`).join(',');
  return (await client.query(`select member_profile.${name}(${p}) result`,args)).rows[0].result;
}
async function revision(id) {return Number((await admin.query('select profile_revision from member_profile.state where owner_id=$1',[id])).rows[0]?.profile_revision??0);}
const profile = () => ({displayName:'Test Member',firstName:'PRIVATE_FIRST',lastName:'PRIVATE_LAST',dob:'2000-02-29',bio:'Saved public bio',pronouns:'none',location:'',avatarAssetId:null,avatarPreference:'initials',character:{kind:'none',galleryId:null,assetId:null},appearance:{mode:'light',start:'#aabbcc',end:'#112233'},socialLinks:[],gamingLinks:[],favouriteGameIds:[],spotify:null});
const save = (client,p,rev,k=randomUUID()) => call(client,'save_profile',[JSON.stringify(p),rev,k]);
const read = async (client,name) => (await client.query('select public.get_member_overview($1) dto',[name])).rows[0].dto;
let started=false;
let failed=false;
try {
  await runtime.initialise(); await runtime.start(); started=true; admin=await connect();
  await admin.query(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key,email text,deleted_at timestamptz,banned_until timestamptz);
    create table auth.identities(user_id uuid,provider text,identity_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to anon,authenticated,service_role; grant execute on function auth.uid() to anon,authenticated,service_role;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
    alter table storage.buckets enable row level security; alter table storage.objects enable row level security;
    grant usage on schema storage to anon,authenticated,service_role;
    grant all on all tables in schema storage to anon,authenticated,service_role;
    create policy existing_broad_objects on storage.objects for all to anon,authenticated using(true) with check(true);
    create policy existing_broad_buckets on storage.buckets for all to anon,authenticated using(true) with check(true);`);
  // Old migration only in this freshly-created fixture. Never reruns against a real project.
  await admin.query(await fs.readFile(new URL('../supabase/migrations/202610110001_account_profiles.sql',import.meta.url),'utf8'));
  const oldFunction=(await admin.query("select pg_get_functiondef('public.complete_account_profile(text,boolean,boolean)'::regprocedure) d")).rows[0].d;
  await admin.query('insert into auth.users(id,email) values($1,$2),($3,$4),($5,$6)',[A,'synthetic-a@example.invalid',B,'synthetic-b@example.invalid',C,'synthetic-c@example.invalid']);
  const a=await connect('authenticated',A), b=await connect('authenticated',B), c=await connect('authenticated',C), anon=await connect('anon'), server=await connect('service_role',A);
  for(const [client,name] of [[a,'member_a'],[b,'member_b'],[c,'member_c']]) await client.query('select public.complete_account_profile($1,false,true)',[name]);
  await admin.query(await fs.readFile(new URL('../supabase/migrations/20261014032728_member_profile_p2.sql',import.meta.url),'utf8'));
  if(process.argv.includes('--game-catalog')||process.argv.includes('--steam-import')||process.argv.includes('--mobile-ranks')||process.argv.includes('--game-preferences')) await admin.query(await fs.readFile(new URL('../supabase/migrations/20261016090000_member_profile_game_catalog.sql',import.meta.url),'utf8'));
  if(process.argv.includes('--steam-import')) await admin.query(await fs.readFile(new URL('../supabase/migrations/20261016100000_member_profile_steam_imports.sql',import.meta.url),'utf8'));
  if(process.argv.includes('--steam-import')) await admin.query(await fs.readFile(new URL('../supabase/migrations/20261016103000_member_profile_steam_completion_status.sql',import.meta.url),'utf8'));
  if(process.argv.includes('--mobile-ranks'))await admin.query(await fs.readFile(new URL('../supabase/migrations/20261016091534_member_profile_catalog_categories.sql',import.meta.url),'utf8'));
  if(process.argv.includes('--mobile-ranks'))await admin.query(await fs.readFile(new URL('../supabase/migrations/20261016110000_member_profile_mobile_peak_ranks.sql',import.meta.url),'utf8'));
  await check('Onboarding RPC source and grants preserved',async()=>{
    assert.equal((await admin.query("select pg_get_functiondef('public.complete_account_profile(text,boolean,boolean)'::regprocedure) d")).rows[0].d,oldFunction);
    await a.query("select public.complete_account_profile('ignored_retry',false,true)");
    assert.equal((await a.query('select username from public.account_profiles')).rows[0].username,'member_a');
    await fails(anon,"select * from public.account_profiles",[],/permission denied/);
  });
  await check('Reads do not initialize public or private records',async()=>{
    assert.equal(await read(anon,'member_a'),null);
    assert.equal((await a.query('select * from member_profile.content')).rowCount,0);
    assert.equal((await admin.query('select * from member_profile.state')).rowCount,0);
  });
  await check('Unconfigured durable limits fail closed',async()=>{
    await assert.rejects(save(a,profile(),0),/LIMITS_UNCONFIGURED/);
    assert.equal(await revision(A),0);
  });
  await admin.query(`update member_profile.budgets set requests_per_member_hour=10000,requests_global_hour=100000,storage_per_member_bytes=50000000,storage_global_bytes=100000000,staging_per_member=5,staging_ttl=interval '24 hours',uploads_per_member_day=100`);
  const p=profile(), key=randomUUID();
  await check('First Save atomically creates allowlisted saved Overview',async()=>{
    assert.equal((await save(a,p,0,key)).profileRevision,1);
    const dto=await read(anon,'member_a'); assert.equal(dto.displayName,p.displayName);
    for(const forbidden of ['dob','firstName','lastName','birthdayWishes','owner_id','ownerId','email','tokens','loginMethods','groups','library','operations','billing','storageKey']) assert.equal(Object.hasOwn(dto,forbidden),false,forbidden);
    assert.equal(JSON.stringify(dto).includes('PRIVATE_'),false);
    assert.equal(dto.stats.games,0); assert.equal(dto.xp,'Coming soon');
  });
  await save(b,profile(),0);
  if(process.argv.includes('--hearts')) {
    // This harness starts from P2. Install the exact P3 member-check adapter.
    const boundary=await fs.readFile(new URL('../supabase/migrations/20261014043709_member_profile_p3_boundary.sql',import.meta.url),'utf8');
    const memberAdapter=boundary.slice(boundary.indexOf('create function member_profile.verify_member()'),boundary.indexOf('create function member_profile.verify_session('));
    await admin.query(memberAdapter);
    await admin.query(await fs.readFile(new URL('../supabase/migrations/20261018134344_member_profile_hearts.sql',import.meta.url),'utf8'));
    await admin.query(await fs.readFile(new URL('../supabase/migrations/20261018141159_member_profile_self_hearts.sql',import.meta.url),'utf8'));
    const {Repository}=await import('../src/lib/member-profile/repository.mjs');
    const {profileHearts}=await import('../src/lib/member-profile/hearts.mjs');
    const repository=new Repository(`postgresql://postgres:${password}@127.0.0.1:${port}/postgres`);
    try {
      await check('Hearts persist, retries deduplicate, multiple viewers count and removal is idempotent',async()=>{
        assert.deepEqual(await profileHearts(repository,null,'member_a'),{hearted:false,state:'signed-out'});
        await Promise.all(Array.from({length:5},()=>profileHearts(repository,B,'member_a',true)));
        assert.deepEqual(await profileHearts(repository,B,'member_a'),{hearted:true,state:'member'});
        assert.equal((await profileHearts(repository,C,'member_a',true)).hearted,true);
        assert.equal((await admin.query('select count(*)::int count from member_profile.profile_hearts where profile_id=$1',[A])).rows[0].count,2);
        assert.deepEqual(await profileHearts(repository,null,'member_a'),{hearted:false,state:'signed-out'});
        await profileHearts(repository,B,'member_a',false);
        assert.equal((await profileHearts(repository,B,'member_a',false)).hearted,false);
        await profileHearts(repository,C,'member_a',false);
        assert.equal((await admin.query('select count(*)::int count from member_profile.profile_hearts where profile_id=$1',[A])).rows[0].count,0);
      });
      await check('Self hearts save once and remove; unavailable, blocked and unauthenticated writes fail; rows stay private',async()=>{
        await profileHearts(repository,A,'member_a',true);
        assert.deepEqual(await profileHearts(repository,A,'member_a',true),{hearted:true,state:'self'});
        assert.equal((await profileHearts(repository,A,'member_a')).hearted,true);
        await profileHearts(repository,A,'member_a',false);
        await assert.rejects(profileHearts(repository,null,'member_a',true));
        await assert.rejects(profileHearts(repository,B,'missing_member',true),/UNAVAILABLE/);
        for(const client of [anon,a,b])for(const operation of ['select * from','delete from'])await fails(client,`${operation} member_profile.profile_hearts`,[],/permission denied/);
        await fails(a,'insert into member_profile.profile_hearts(profile_id,viewer_id) values($1,$2)',[A,B],/permission denied/);
        await admin.query('insert into member_profile.blocks(owner_id,target_id) values($1,$2)',[A,B]);
        try {
          await assert.rejects(profileHearts(repository,B,'member_a'),/UNAVAILABLE/);
          await assert.rejects(profileHearts(repository,B,'member_a',true),/UNAVAILABLE/);
        } finally {await admin.query('delete from member_profile.blocks where owner_id=$1 and target_id=$2',[A,B]);}
        assert.equal((await admin.query('select count(*)::int count from member_profile.profile_hearts')).rows[0].count,0);
      });
    } finally {await repository.close();}
  }
  await check('Same normalized key/body retry replays; changed body conflicts',async()=>{
    const same={...p,displayName:'  Test Member  '}; assert.equal((await save(a,same,0,key)).profileRevision,1);
    await assert.rejects(save(a,{...p,bio:'Different'},1,key),/REQUEST_KEY_REUSED/);
    assert.equal(await revision(A),1);
  });
  await check('Invalid mutations, DOB edits, unknown keys and stale revisions are atomic',async()=>{
    for(const invalid of [{...p,bio:'word '.repeat(101)},{...p,displayName:'x'.repeat(61)},{...p,dob:'2099-01-01'},{...p,dob:'2001-02-29'},{...p,dob:'2000-03-01'},{...p,verified:true},{...p,birthdayWishes:true},{...p,spotify:{kind:'track',id:'invalid'}},{...p,appearance:{...p.appearance,start:'red'}}]) await assert.rejects(save(a,invalid,1));
    await assert.rejects(save(a,p,0),/REVISION_CONFLICT/);
    assert.equal(await revision(A),1); assert.equal((await read(anon,'member_a')).bio,p.bio);
  });
  await check('Owner-only private tables; anon denied; all direct writes denied',async()=>{
    for(const table of ['state','content','preferences','library','favourites','operations','blocks','groups','group_members','attachments']) {
      const rows=await b.query(`select * from member_profile.${table} where owner_id=$1`,[A]); assert.equal(rows.rowCount,0,table);
      await fails(anon,`select * from member_profile.${table}`,[],/permission denied/);
      await fails(a,`delete from member_profile.${table}`,[],/permission denied/);
      await fails(anon,`delete from member_profile.${table}`,[],/permission denied/);
      await fails(b,`delete from member_profile.${table} where owner_id=$1`,[A],/permission denied/);
    }
    for(const table of ['overviews','proofs','username_reservations','budgets']) await fails(a,`select * from member_profile.${table}`,[],/permission denied/);
    await fails(a,'select storage_key from member_profile.assets',[],/permission denied/);
    await assert.rejects(save(anon,p,1),/permission denied/);
  });
  await check('Separate birthday preference Save cannot be overwritten by profile Save',async()=>{
    await call(a,'save_preferences',[true,0,randomUUID()]); await save(a,{...p,bio:'Next saved'},1);
    assert.equal((await a.query('select birthday_wishes from member_profile.preferences')).rows[0].birthday_wishes,true);
    assert.equal((await b.query('select * from member_profile.preferences where owner_id=$1',[A])).rowCount,0);
    assert.equal(Object.hasOwn(await read(anon,'member_a'),'birthdayWishes'),false);
  });
  await check('Concurrent same-revision saves accept exactly one',async()=>{
    const a2=await connect('authenticated',A), rev=await revision(A);
    const outcomes=await Promise.allSettled([save(a,{...p,bio:'Race one'},rev),save(a2,{...p,bio:'Race two'},rev)]);
    assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1); assert.match(outcomes.find(x=>x.status==='rejected').reason.message,/REVISION_CONFLICT/);
  });
  await check('Username rename updates canonical/public lookup; old names reserved',async()=>{
    await call(a,'rename_username',['renamed_a','member_a',randomUUID()]);
    assert.equal(await read(anon,'member_a'),null); assert.equal((await read(anon,'renamed_a')).username,'renamed_a');
    assert.equal((await a.query('select username from public.account_profiles')).rows[0].username,'renamed_a');
    await assert.rejects(call(b,'rename_username',['member_a','member_b',randomUUID()]),/USERNAME_RESERVED/);
    await assert.rejects(call(a,'rename_username',['member_a','renamed_a',randomUUID()]),/RENAME_COOLDOWN/);
  });
  await check('Exact 2160-hour cooldown, owner reclaim, collision race and onboarding reservation',async()=>{
    await admin.query("update member_profile.state set username_changed_at=now()-interval '2160 hours'+interval '10 seconds' where owner_id=$1",[A]);
    await assert.rejects(call(a,'rename_username',['member_a','renamed_a',randomUUID()]),/RENAME_COOLDOWN/);
    await admin.query("update member_profile.state set username_changed_at=now()-interval '2160 hours' where owner_id=$1",[A]);
    await call(a,'rename_username',['member_a','renamed_a',randomUUID()]);
    const outcomes=await Promise.allSettled([call(b,'rename_username',['collision_name','member_b',randomUUID()]),call(c,'rename_username',['collision_name','member_c',randomUUID()])]);
    assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);
    await fails(admin,"insert into public.account_profiles(user_id,username,terms_version) values($1,'renamed_a','test')",[C],/USERNAME_RESERVED/);
  });
  const gameId=randomUUID(); const record={id:gameId,gameId:'hades',provider:'steam',gamertag:'Private tag',mode:'manual',status:'Played',hours:20,completion:100,rank:'',favorite:true};
  await check('Bounded owned library and ordered favourites; client linked mode rejected',async()=>{
    await call(a,'save_library',[JSON.stringify([record]),0,randomUUID()]);
    await assert.rejects(call(a,'save_library',[JSON.stringify([{...record,mode:'linked'}]),1,randomUUID()]),/FIELD_INVALID/);
    await assert.rejects(call(b,'save_library',[JSON.stringify([record]),0,randomUUID()]),/FIELD_INVALID/);
    await save(a,{...p,favouriteGameIds:[gameId]},await revision(A));
    assert.equal((await a.query('select * from member_profile.library')).rowCount,1);
    assert.equal((await b.query('select * from member_profile.library where owner_id=$1',[A])).rowCount,0);
    assert.equal((await b.query('select * from member_profile.favourites where owner_id=$1',[A])).rowCount,0);
    assert.equal((await read(anon,'member_a')).favourites[0].title,'Hades');
    assert.equal(JSON.stringify(await read(anon,'member_a')).includes('Private tag'),false);
    await assert.rejects(save(b,{...p,favouriteGameIds:[gameId]},await revision(B)),/FIELD_INVALID/);
  });
  if(process.argv.includes('--game-preferences'))await check('Ten manual games save atomically with independent placement, platform and progress',async()=>{
    for(const migration of ['20261019090000_member_profile_progress_choice.sql','20261019090000_member_profile_progress_choice.sql','20261019093000_member_profile_library_preferences.sql']) await admin.query(await fs.readFile(new URL('../supabase/migrations/'+migration,import.meta.url),'utf8'));
    const items=Array.from({length:10},(_,index)=>({...record,id:randomUUID(),gameId:'batch-game-'+index,provider:'manual',hours:index*15,completion:index*10,rank:'',libraryGroup:index%2?'fps':'story',platform:index%2?'pc':'mobile'}));
    for(const item of items)await admin.query("insert into member_profile.catalog(game_id,provider,title,category,ranks) values($1,'manual',$1,'FPS',array['Unranked'])",[item.gameId]);
    await a.query('begin');try{
      const key=randomUUID();
      await call(a,'save_library',[JSON.stringify([record,...items]),1,key]);
      await call(a,'save_library',[JSON.stringify([record,...items]),1,key]);
      const rows=(await a.query("select game_id,hours,completion,library_group,platform from member_profile.library where game_id like 'batch-game-%' order by game_id")).rows;
      assert.equal(rows.length,10);
      rows.forEach((row,index)=>{assert.equal(Number(row.hours),index*15);assert.equal(Number(row.completion),index*10);assert.equal(row.library_group,items[index].libraryGroup);assert.equal(row.platform,items[index].platform);});
      await a.query('savepoint invalid_batch');
      await assert.rejects(call(a,'save_library',[JSON.stringify([record,...items.map((item,index)=>index===9?{...item,platform:'console'}:item)]),2,randomUUID()]),/FIELD_INVALID/);
      await a.query('rollback to invalid_batch');
      assert.equal((await a.query("select count(*)::int count from member_profile.library where game_id like 'batch-game-%'")).rows[0].count,10);
      await call(a,'save_library',[JSON.stringify([record,...items.map(item=>({...item,libraryGroup:item.libraryGroup==='fps'?'story':'fps',platform:item.platform==='pc'?'mobile':'pc'}))]),2,randomUUID()]);
      assert.equal((await a.query("select platform from member_profile.library where game_id='batch-game-0'")).rows[0].platform,'pc');
    }finally{await a.query('rollback');}
  });
  if(process.argv.includes('--game-preferences'))await check('Bundled Far Cry selections register and save together without a prior remote search',async()=>{
    const {registerBundledLibraryGames}=await import('../src/lib/member-profile/bundled-library-games.mjs');
    const gameIds=['rawg-19560','rawg-19600','rawg-3497','rawg-463723','rawg-2767','rawg-274767'];
    await admin.query('begin');try{
      await admin.query("select set_config('request.jwt.claim.sub',$1,true)",[A]);
      await registerBundledLibraryGames(admin,gameIds);
      const batch=gameIds.map((gameId,index)=>({...record,id:randomUUID(),gameId,provider:'manual',rank:'',completion:75,hours:10+index,libraryGroup:'story',platform:'pc'}));
      await call(admin,'save_library',[JSON.stringify([record,...batch]),1,randomUUID()]);
      const saved=(await admin.query('select game_id,completion,library_group from member_profile.library where owner_id=$1 and game_id=any($2::text[])',[A,gameIds])).rows;
      assert.equal(saved.length,6);assert.ok(saved.every(item=>Number(item.completion)===75&&item.library_group==='story'));
    }finally{await admin.query('rollback');}
  });
  if(process.argv.includes('--mobile-ranks'))await check('Mobile peak ranks persist and replay while unsupported ranks remain rejected',async()=>{
    const {gameRankNames}=await import('../src/lib/member-profile/game-rank-system.mjs');
    for(const [id,title,category,system,rank] of [['mobile-bgmi','Battlegrounds Mobile India','FPS','pubg-mobile','Conqueror'],['mobile-pubg-mobile','PUBG Mobile','FPS','pubg-mobile','Ace Dominator'],['mobile-cod-mobile','Call of Duty: Mobile','FPS','cod-mobile','Legendary'],['mobile-free-fire','Garena Free Fire','Shooter','free-fire','Grandmaster VI'],['mobile-free-fire-max','Free Fire MAX','Shooter','free-fire','Elite Master III']]){
      await admin.query("insert into member_profile.catalog(game_id,provider,title,category,ranks,metadata) values($1,'manual',$2,$3,$4,$5)",[id,title,category,gameRankNames({id,name:title,rankSystem:system}),JSON.stringify({id,name:title,rankSystem:system})]);
      await a.query('begin');try{
        const item={...record,id:randomUUID(),gameId:id,provider:'manual',completion:null,rank,hours:168};const key=randomUUID();
        await call(a,'save_library',[JSON.stringify([record,item]),1,key]);
        await call(a,'save_library',[JSON.stringify([record,item]),1,key]);
        const saved=(await a.query('select hours,rank,completion from member_profile.library where game_id=$1',[id])).rows[0];
        assert.equal(Number(saved.hours),168);assert.equal(saved.rank,rank);assert.equal(saved.completion,null);
      }finally{await a.query('rollback');}
      await assert.rejects(call(a,'save_library',[JSON.stringify([record,{...record,id:randomUUID(),gameId:id,provider:'manual',completion:null,rank:'Invented rank'}]),1,randomUUID()]),/FIELD_INVALID/);
    }
  });
  if(process.argv.includes('--game-catalog')) await check('Cross-platform manual games save with metadata, without claiming a provider connection',async()=>{
    const metadata={id:'rawg-123',name:'Catalog test',category:'FPS',provider:'manual',catalogSource:'rawg'};
    await admin.query(`insert into member_profile.catalog(game_id,provider,title,category,ranks,metadata) values('rawg-123','manual','Catalog test','FPS',array['Unranked'],$1)`,[JSON.stringify(metadata)]);
    await a.query('begin');
    try {
      const games=[record,{...record,id:randomUUID(),gameId:'minecraft',provider:'manual',completion:20,rank:''},
        {...record,id:randomUUID(),gameId:'rawg-123',provider:'manual',completion:null,rank:'Unranked'}];
      await call(a,'save_library',[JSON.stringify(games),1,randomUUID()]);
      const saved=(await a.query('select game_id,provider from member_profile.library order by game_id')).rows;
      assert.equal(saved.find(game=>game.game_id==='minecraft').provider,'manual');
      assert.equal(saved.find(game=>game.game_id==='rawg-123').provider,'manual');
      assert.deepEqual((await admin.query("select metadata from member_profile.catalog where game_id='rawg-123'")).rows[0].metadata,metadata);
      assert.equal((await a.query('select * from member_profile.library')).rowCount,3);
    } finally { await a.query('rollback'); }
  });
  if(process.argv.includes('--steam-import')) await check('Steam evidence is server-only, bounded and removed with its library entry',async()=>{
    await fails(a,"insert into member_profile.steam_imports(owner_id,game_id,steam_id,hours) values($1,'hades','76561198000000000',20)",[A],/permission denied/);
    await fails(anon,'select * from member_profile.steam_imports',[],/permission denied/);
    await server.query("insert into member_profile.steam_imports(owner_id,game_id,steam_id,hours,completion,unlocked,total) values($1,'hades','76561198000000000',20,100,3,3)",[A]);
    await assert.rejects(server.query("update member_profile.steam_imports set unlocked=5,total=3 where owner_id=$1",[A]),/check constraint/);
    await assert.rejects(server.query("update member_profile.steam_imports set completion_status='invented' where owner_id=$1",[A]),/check constraint/);
    await a.query('begin');
    try {
      await call(a,'save_library',['[]',1,randomUUID()]);
      await a.query('set local role service_role');
      assert.equal((await a.query('select * from member_profile.steam_imports where owner_id=$1',[A])).rowCount,0);
    } finally {await a.query('rollback');}
    await server.query('delete from member_profile.steam_imports where owner_id=$1',[A]);
  });
  await check('Library deletion prunes projection and rejects stale/deleted favourites',async()=>{
    const oldRev=await revision(A); await call(a,'save_library',['[]',1,randomUUID()]);
    assert.equal((await read(anon,'member_a')).favourites.length,0);
    await assert.rejects(save(a,{...p,favouriteGameIds:[gameId]},oldRev),/FIELD_INVALID|REVISION_CONFLICT/);
    assert.equal((await a.query('select data from member_profile.content')).rows[0].data.favouriteGameIds.length,0);
  });
  await check('Client cannot grant provider proof; server proof unique, edited/disconnected revoked',async()=>{
    const linked={...p,socialLinks:[{provider:'github',label:'test-member',url:'https://github.com/test-member'}]};
    await save(a,linked,await revision(A)); await save(b,linked,await revision(B));
    await fails(a,'select member_profile.record_proof($1,$2,$3,$4,$5)',['github','stable-synthetic','test-member','https://github.com/test-member',randomUUID()],/permission denied/);
    await call(server,'record_proof',['github','stable-synthetic','test-member','https://github.com/test-member',randomUUID()]);
    assert.equal((await read(anon,'member_a')).connections[0].verified,true);
    const serverB=await connect('service_role',B); await assert.rejects(call(serverB,'record_proof',['github','stable-synthetic','test-member','https://github.com/test-member',randomUUID()]),/duplicate key/);
    await call(a,'disconnect',['github',randomUUID()]); assert.equal((await read(anon,'member_a')).connections[0].verified,false);
    assert.equal((await a.query('select data from member_profile.content')).rows[0].data.socialLinks[0].label,'test-member');
    await call(server,'record_proof',['github','stable-synthetic','test-member','https://github.com/test-member',randomUUID()]);
    await save(a,{...linked,socialLinks:[{provider:'github',label:'changed',url:'https://github.com/changed'}]},await revision(A));
    assert.equal((await read(anon,'member_a')).connections[0].verified,false);
    assert.equal((await admin.query('select count(*) n from auth.identities')).rows[0].n,'0');
  });
  await check('Request transitions, private groups, blocking cleanup and authenticated denial',async()=>{
    await call(a,'friend_action',['send',B,randomUUID()]);
    await assert.rejects(call(a,'friend_action',['accept',B,randomUUID()]),/REVISION_CONFLICT/);
    await call(b,'friend_action',['accept',A,randomUUID()]);
    const group={id:randomUUID(),name:'Private friends',friendIds:[B]};
    const grev=Number((await a.query('select groups_revision from member_profile.state')).rows[0].groups_revision);
    await call(a,'save_groups',[JSON.stringify([group]),grev,randomUUID()]);
    assert.equal((await b.query('select * from member_profile.groups')).rowCount,0);
    await call(a,'friend_action',['block',B,randomUUID()]);
    assert.equal((await a.query('select * from member_profile.group_members')).rowCount,0);
    assert.equal(await read(b,'member_a'),null); assert.ok(await read(anon,'member_a'));
    await assert.rejects(call(b,'friend_action',['send',A,randomUUID()]),/FORBIDDEN/);
    await call(a,'friend_action',['unblock',B,randomUUID()]); assert.ok(await read(b,'member_a'));
  });
  let asset;
  await check('Private storage bucket/object denies arbitrary clients despite broad policies',async()=>{
    assert.equal((await admin.query("select public from storage.buckets where id='profile-media'")).rows[0].public,false);
    await admin.query("insert into storage.objects(bucket_id,name) values('profile-media','synthetic.webp')");
    for(const client of [anon,a,b]) {
      assert.equal((await client.query("select * from storage.objects where bucket_id='profile-media'")).rowCount,0);
      await fails(client,"insert into storage.objects(bucket_id,name) values('profile-media','forged.webp')",[],/row-level security/);
      assert.equal((await client.query("delete from storage.objects where bucket_id='profile-media'")).rowCount,0);
    }
  });
  await check('Privileged media lifecycle, foreign asset denial and replacement failure retain old',async()=>{
    await fails(a,'select member_profile.reserve_asset($1,$2,$3,$4,$5)',['avatar','image/png',1000,1000,randomUUID()],/permission denied/);
    asset=(await call(server,'reserve_asset',['avatar','image/png',1000,1000,randomUUID()])).assetId;
    assert.equal((await a.query('select id from member_profile.assets')).rowCount,1);
    assert.equal((await b.query('select id from member_profile.assets where owner_id=$1',[A])).rowCount,0);
    await fails(anon,'select id from member_profile.assets',[],/permission denied/);
    await assert.rejects(call(server,'finalize_asset',[asset,800,512,512,10001,100,1,true,randomUUID()]),/IMAGE_INVALID/);
    await call(server,'finalize_asset',[asset,800,512,512,1024,1024,1,true,randomUUID()]);
    await save(a,{...p,avatarAssetId:asset,avatarPreference:'custom'},await revision(A));
    await assert.rejects(save(b,{...p,avatarAssetId:asset,avatarPreference:'custom'},await revision(B)),/FIELD_INVALID/);
    await assert.rejects(save(a,{...p,avatarAssetId:randomUUID(),avatarPreference:'custom'},await revision(A)),/FIELD_INVALID/);
    assert.equal((await read(anon,'member_a')).avatarURL,'/api/profile-media/'+asset);
    const anonymousServer=await connect('service_role'); assert.ok(await call(anonymousServer,'authorize_media',[asset]));
    await save(a,p,await revision(A)); assert.equal(await call(anonymousServer,'authorize_media',[asset]),null);
    await call(server,'claim_cleanup',[asset,randomUUID()]);
    await assert.rejects(save(a,{...p,avatarAssetId:asset,avatarPreference:'custom'},await revision(A)),/FIELD_INVALID/);
    await call(server,'acknowledge_cleanup',[asset,randomUUID()]);
  });
  await check('Disabled/deleted account public projections and media are unavailable',async()=>{
    await admin.query('update member_profile.state set available=false where owner_id=$1',[A]);
    assert.equal(await read(anon,'member_a'),null); await assert.rejects(save(a,p,await revision(A)),/UNAVAILABLE/);
    await admin.query('update member_profile.state set available=true where owner_id=$1',[A]);
    await admin.query('update auth.users set deleted_at=now() where id=$1',[A]); assert.equal(await read(anon,'member_a'),null);
    await admin.query('update auth.users set deleted_at=null where id=$1',[A]);
  });
  await check('Every definer/helper permission and RLS audited',async()=>{
    const functions=await admin.query("select proname,prosecdef,proconfig,has_function_privilege('anon',p.oid,'EXECUTE') anon_exec from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='member_profile'");
    for(const f of functions.rows) { assert.equal(f.anon_exec,false); assert.ok(f.proconfig.includes('search_path=""')); }
    assert.equal((await admin.query("select count(*) n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='member_profile' and c.relkind='r' and not c.relrowsecurity")).rows[0].n,'0');
  });
  await check('Unicode code-point/NFC and all nullable field types are enforced',async()=>{
    const rev=await revision(A);
    for(const field of Object.keys(p).filter(x=>!['avatarAssetId','spotify'].includes(x))) await assert.rejects(save(a,{...p,[field]:null},rev),undefined,field);
    await save(a,{...p,displayName:'😀'.repeat(60),bio:'Cafe\u0301'},rev);
    assert.equal((await read(anon,'member_a')).bio,'Café');
    await assert.rejects(save(a,{...p,displayName:'😀'.repeat(61)},await revision(A)),/FIELD_INVALID/);
    await assert.rejects(save(a,{...p,bio:'internal\tcontrol'},await revision(A)),/FIELD_INVALID/);
    await save(a,p,await revision(A));
  });
  await check('Concurrent identical request retries produce one revision and receipt',async()=>{
    const a2=await connect('authenticated',A), rev=await revision(A), k=randomUUID();
    const outcomes=await Promise.all([save(a,p,rev,k),save(a2,p,rev,k)]); assert.deepEqual(outcomes[0],outcomes[1]);
    assert.equal(await revision(A),rev+1);
    assert.equal((await admin.query('select count(*) n from member_profile.operations where owner_id=$1 and request_key=$2',[A,k])).rows[0].n,'1');
  });
  await check('Favourite deletion/save race converges without resurrection; receipt replay survives deletion',async()=>{
    const newId=randomUUID(), a2=await connect('authenticated',A), rec={...record,id:newId};
    let libRev=Number((await a.query('select library_revision from member_profile.state')).rows[0].library_revision);
    await call(a,'save_library',[JSON.stringify([rec]),libRev,randomUUID()]); libRev++;
    const fav={...p,favouriteGameIds:[newId]}, rev=await revision(A), retryKey=randomUUID();
    const original=await save(a,fav,rev,retryKey);
    const outcomes=await Promise.allSettled([save(a,fav,await revision(A)),call(a2,'save_library',['[]',libRev,randomUUID()])]);
    assert.equal(outcomes[1].status,'fulfilled'); assert.equal((await read(anon,'member_a')).favourites.length,0);
    assert.deepEqual(await save(a,fav,rev,retryKey),original);
    await assert.rejects(save(a,fav,await revision(A)),/FIELD_INVALID/);
  });
  await check('All social/gaming providers enforce exact enums, host/path and proof keys',async()=>{
    const social=[['youtube','https://youtube.com/@membertest'],['instagram','https://instagram.com/membertest'],['x','https://x.com/membertest'],['github','https://github.com/membertest'],['discord','https://discord.com/users/12345678901234567'],['linkedin','https://linkedin.com/in/membertest'],['website','https://example.org/page?q=1#part'],['twitch','https://twitch.tv/membertest'],['kick','https://kick.com/membertest']].map(([provider,url])=>({provider,label:'Test',url}));
    const gaming=[['riot','https://account.riotgames.com/'],['steam','https://steamcommunity.com/id/membertest'],['epic','https://epicgames.com/id/account'],['xbox','https://xbox.com/en-us/play/user/membertest'],['playstation','https://profile.playstation.com/membertest']].map(([provider,url])=>({provider,handle:'Test',url}));
    await save(a,{...p,socialLinks:social,gamingLinks:gaming},await revision(A)); assert.equal((await read(anon,'member_a')).connections.length,14);
    for(const links of [[...social,social[0]],[{...social[0],verified:true}],[{provider:'facebook',label:'x',url:'https://facebook.com/x'}],[{provider:'github',label:'x',url:'https://github.com/settings'}],[{provider:'github',label:'x',url:'https://github.com/membertest?token=private'}],[{provider:'github',label:'x',url:'https://evil.example/membertest'}],[{provider:'website',label:'x',url:'https://user:secret@example.org/'}]]) await assert.rejects(save(a,{...p,socialLinks:links},await revision(A)));
    await save(a,p,await revision(A));
  });
  await check('Cross-send, cancel, decline, remove and block/accept races are safe',async()=>{
    const cross=await Promise.allSettled([call(a,'friend_action',['send',B,randomUUID()]),call(b,'friend_action',['send',A,randomUUID()])]);
    assert.equal(cross.filter(x=>x.status==='fulfilled').length,1);
    const req=(await admin.query('select requester_id from member_profile.relationships where low_id=$1 and high_id=$2',[A,B])).rows[0].requester_id;
    await call(req===A?a:b,'friend_action',['cancel',req===A?B:A,randomUUID()]);
    await call(a,'friend_action',['send',B,randomUUID()]); await call(b,'friend_action',['decline',A,randomUUID()]);
    await call(a,'friend_action',['send',B,randomUUID()]); await call(b,'friend_action',['accept',A,randomUUID()]); await call(a,'friend_action',['remove',B,randomUUID()]);
    await call(a,'friend_action',['send',B,randomUUID()]);
    const race=await Promise.allSettled([call(a,'friend_action',['block',B,randomUUID()]),call(b,'friend_action',['accept',A,randomUUID()])]);
    assert.equal(race[0].status,'fulfilled');
    assert.equal((await admin.query('select * from member_profile.relationships where low_id=$1 and high_id=$2',[A,B])).rowCount,0);
    await call(a,'friend_action',['unblock',B,randomUUID()]);
    await assert.rejects(call(a,'friend_action',['send',A,randomUUID()]),/FIELD_INVALID/);
    const grev=Number((await a.query('select groups_revision from member_profile.state')).rows[0].groups_revision);
    await assert.rejects(call(a,'save_groups',[JSON.stringify([{id:randomUUID(),name:'No friendship',friendIds:[B]}]),grev,randomUUID()]),/FIELD_INVALID/);
  });
  await check('Durable global request limit resists concurrent independent members',async()=>{
    const used=Number((await admin.query("select used from member_profile.request_counters where scope='global' and window_start=date_trunc('hour',now())")).rows[0].used);
    await admin.query('update member_profile.budgets set requests_global_hour=$1',[used+1]);
    const ar=Number((await a.query('select revision from member_profile.preferences')).rows[0]?.revision??0), br=Number((await b.query('select revision from member_profile.preferences')).rows[0]?.revision??0);
    const race=await Promise.allSettled([call(a,'save_preferences',[false,ar,randomUUID()]),call(b,'save_preferences',[false,br,randomUUID()])]);
    assert.equal(race.filter(x=>x.status==='fulfilled').length,1); assert.match(race.find(x=>x.status==='rejected').reason.message,/RATE_LIMITED/);
    await admin.query('update member_profile.budgets set requests_global_hour=100000');
  });
  await check('Durable storage reservation/staging budgets resist upload races',async()=>{
    const serverB=await connect('service_role',B), serverA2=await connect('service_role',A);
    await admin.query('update member_profile.budgets set storage_global_bytes=1000');
    const race=await Promise.allSettled([call(server,'reserve_asset',['character','image/png',750,750,randomUUID()]),call(serverB,'reserve_asset',['character','image/png',750,750,randomUUID()])]);
    assert.equal(race.filter(x=>x.status==='fulfilled').length,1); assert.match(race.find(x=>x.status==='rejected').reason.message,/RATE_LIMITED/);
    await admin.query('update member_profile.budgets set storage_global_bytes=100000000,staging_per_member=(select count(*)+1 from member_profile.assets where owner_id=$1 and status in (\'staged\',\'processing\',\'ready\') and attached_at is null)',[A]);
    const stageRace=await Promise.allSettled([call(server,'reserve_asset',['avatar','image/png',100,100,randomUUID()]),call(serverA2,'reserve_asset',['avatar','image/png',100,100,randomUUID()])]);
    assert.equal(stageRace.filter(x=>x.status==='fulfilled').length,1);
    await admin.query('update member_profile.budgets set staging_per_member=5');
  });
  await check('Committed admission survives downstream failure without double-counting retry',async()=>{
    const k=randomUUID(); await call(server,'admit_attempt',['upload_processing',k]);
    const before=Number((await admin.query("select used from member_profile.request_counters where scope=$1 and window_start=date_trunc('day',now())",['upload:'+A])).rows[0].used);
    await assert.rejects(call(server,'finalize_asset',[randomUUID(),100,512,512,512,512,1,true,randomUUID()]),/FORBIDDEN/);
    await call(server,'admit_attempt',['upload_processing',k]);
    const after=Number((await admin.query("select used from member_profile.request_counters where scope=$1 and window_start=date_trunc('day',now())",['upload:'+A])).rows[0].used); assert.equal(after,before);
  });
  await admin.query(await fs.readFile(new URL('../supabase/migrations/20261015060000_member_profile_notifications_gallery.sql',import.meta.url),'utf8'));
  await check('Notification categories persist privately with replay, validation and stale-revision protection',async()=>{
    const rev=Number((await a.query('select revision from member_profile.preferences')).rows[0].revision);
    const key=randomUUID(), notices={community:false,games:true};
    const result=await call(a,'save_preferences',[true,rev,key,JSON.stringify(notices)]);
    assert.deepEqual(await call(a,'save_preferences',[true,rev,key,JSON.stringify(notices)]),result);
    assert.deepEqual((await a.query('select notifications from member_profile.preferences')).rows[0].notifications,notices);
    assert.equal((await b.query('select notifications from member_profile.preferences where owner_id=$1',[A])).rowCount,0);
    await fails(anon,'select notifications from member_profile.preferences',[],/permission denied/);
    await fails(a,'select member_profile.save_preferences(true,$1,$2,$3)',[rev,randomUUID(),JSON.stringify(notices)],/REVISION_CONFLICT/);
    await fails(a,'select member_profile.save_preferences(true,$1,$2,$3)',[rev+1,randomUUID(),JSON.stringify({community:'yes',games:true})],/FIELD_INVALID/);
    await fails(a,'select member_profile.save_preferences(true,$1,$2,$3)',[rev,key,JSON.stringify({...notices,games:false})],/REQUEST_KEY_REUSED/);
  });
  await check('Killjoy and Jett are approved gallery selections that survive profile Save',async()=>{
    for(const id of ['killjoy','jett']) {
      const data=(await a.query('select data from member_profile.content')).rows[0].data;
      await save(a,{...data,character:{kind:'gallery',galleryId:id,assetId:null}},await revision(A));
      assert.equal((await a.query('select data from member_profile.content')).rows[0].data.character.galleryId,id);
      assert.equal((await read(anon,'member_a')).character.galleryId,id);
    }
  });
  if(process.argv.includes('--upload-quota')) {
    await admin.query(await fs.readFile(new URL('../supabase/migrations/20261015085257_member_profile_upload_admission_accounting.sql',import.meta.url),'utf8'));
    const uploadCount=async()=>Number((await admin.query("select used from member_profile.request_counters where scope=$1 and window_start=date_trunc('day',now())",['upload:'+A])).rows[0]?.used??0);
    const before=await uploadCount();
    await admin.query('update member_profile.budgets set staging_per_member=20,uploads_per_member_day=$1',[before+2]);
    await check('Upload admission and reservation spend exactly one daily upload; replay spends none',async()=>{
      const admission=randomUUID(),key=randomUUID();
      await call(server,'admit_attempt',['upload_processing',admission]);
      assert.equal(await uploadCount(),before+1);
      const args=['character','image/webp',100,100,key,admission];
      const reserved=await call(server,'reserve_admitted_asset',args);
      assert.deepEqual(await call(server,'reserve_admitted_asset',args),reserved);
      await call(server,'admit_attempt',['upload_processing',admission]);
      assert.equal(await uploadCount(),before+1);
      await assert.rejects(call(server,'reserve_admitted_asset',[...args.slice(0,4),randomUUID(),admission]),/FORBIDDEN/);
    });
    await check('Missing, wrong-owner and non-upload receipts cannot authorize upload reservation',async()=>{
      const args=['character','image/webp',100,100,randomUUID(),randomUUID()];
      await assert.rejects(call(server,'reserve_admitted_asset',args),/FORBIDDEN/);
      const other=await connect('service_role',B),admission=randomUUID();
      await call(other,'admit_attempt',['upload_processing',admission]);
      await assert.rejects(call(server,'reserve_admitted_asset',[...args.slice(0,5),admission]),/FORBIDDEN/);
      const request=randomUUID();await call(server,'admit_attempt',['request',request]);
      await assert.rejects(call(server,'reserve_admitted_asset',[...args.slice(0,5),request]),/FORBIDDEN/);
      await assert.rejects(call(a,'reserve_admitted_asset',args),/permission denied/);
      await assert.rejects(call(anon,'reserve_admitted_asset',args),/permission denied/);
    });
    await check('Failed reservations stay charged once; daily cap and legacy direct-reserve limits still hold',async()=>{
      const admission=randomUUID();await call(server,'admit_attempt',['upload_processing',admission]);
      await admin.query('update member_profile.budgets set storage_global_bytes=1');
      await assert.rejects(call(server,'reserve_admitted_asset',['character','image/webp',100,100,randomUUID(),admission]),/RATE_LIMITED/);
      assert.equal(await uploadCount(),before+2);
      await admin.query('update member_profile.budgets set storage_global_bytes=100000000');
      await assert.rejects(call(server,'admit_attempt',['upload_processing',randomUUID()]),/RATE_LIMITED/);
      await assert.rejects(call(server,'reserve_asset',['character','image/webp',100,100,randomUUID()]),/RATE_LIMITED/);
      assert.equal(await uploadCount(),before+2);
      await call(server,'reserve_admitted_asset',['character','image/webp',100,100,randomUUID(),admission]);
      assert.equal(await uploadCount(),before+2);
    });
  }
  if (process.argv.includes('--dob-policy')) {
    await admin.query(await fs.readFile(new URL('../supabase/migrations/20261015120000_member_profile_dob_corrections.sql',import.meta.url),'utf8'));
    await check('Initial DOB selection does not consume either correction',async()=>{
      const id=randomUUID();
      await admin.query('insert into auth.users(id,email) values($1,$2)',[id,'synthetic-dob@example.invalid']);
      const fresh=await connect('authenticated',id);
      await fresh.query("select public.complete_account_profile('dob_fresh',false,true)");
      await save(fresh,profile(),0);
      assert.equal((await fresh.query('select dob_changes from member_profile.content')).rows[0].dob_changes,0);
    });
    await check('DOB corrections: first save stays free; replay, stale writes and unrelated edits do not spend corrections',async()=>{
      const original=(await a.query('select data,dob_changes from member_profile.content')).rows[0];
      assert.equal(original.dob_changes,0);
      let rev=await revision(A);
      const changed={...original.data,dob:'2000-03-01'},key=randomUUID();
      await save(a,changed,rev,key);
      await save(a,changed,rev,key);
      assert.equal((await a.query('select dob_changes from member_profile.content')).rows[0].dob_changes,1);
      await assert.rejects(save(a,{...changed,dob:'2000-03-02'},rev),/REVISION_CONFLICT/);
      await save(a,{...changed,bio:'Unrelated edit after DOB correction'},await revision(A));
      assert.equal((await a.query('select dob_changes from member_profile.content')).rows[0].dob_changes,1);
    });
    await check('Second DOB correction is atomic under concurrency; third correction and counter reset are rejected',async()=>{
      const other=await connect('authenticated',A);
      const current=(await a.query('select data from member_profile.content')).rows[0].data,rev=await revision(A);
      const attempts=await Promise.allSettled([save(a,{...current,dob:'2000-03-02'},rev),save(other,{...current,dob:'2000-03-03'},rev)]);
      assert.equal(attempts.filter(result=>result.status==='fulfilled').length,1);
      assert.match(attempts.find(result=>result.status==='rejected').reason.message,/REVISION_CONFLICT/);
      const saved=(await a.query('select data,dob_changes from member_profile.content')).rows[0];
      assert.equal(saved.dob_changes,2);
      await assert.rejects(save(a,{...saved.data,dob:'2000-03-04'},await revision(A)),/DOB_CHANGE_LIMIT_REACHED/);
      await assert.rejects(a.query('update member_profile.content set dob_changes=0'),/permission denied/);
      await admin.query('update member_profile.content set dob_changes=0 where owner_id=$1',[A]);
      assert.equal((await a.query('select dob_changes from member_profile.content')).rows[0].dob_changes,2);
      assert.equal((await a.query('select data from member_profile.content')).rows[0].data.dob,saved.data.dob);
      assert.equal(Object.hasOwn(await read(anon,'member_a'),'dob_changes'),false);
      assert.equal(Object.hasOwn(await read(anon,'member_a'),'dobChangesUsed'),false);
      await admin.query(await fs.readFile(new URL('../supabase/migrations/20261015120000_member_profile_dob_corrections.sql',import.meta.url),'utf8'));
      assert.equal((await a.query('select dob_changes from member_profile.content')).rows[0].dob_changes,2);
    });
  }
  if(process.argv.includes('--poster-layout')) {
    await admin.query('create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz)');
    await admin.query(await fs.readFile(new URL('../supabase/migrations/20261014043709_member_profile_p3_boundary.sql',import.meta.url),'utf8'));
    await admin.query(await fs.readFile(new URL('../supabase/migrations/20261021100000_member_profile_poster_layout.sql',import.meta.url),'utf8'));
    await admin.query(await fs.readFile(new URL('../supabase/migrations/20261021140000_member_profile_poster_controls.sql',import.meta.url),'utf8'));
    await admin.query(await fs.readFile(new URL('../supabase/migrations/20261021140001_member_profile_poster_pattern.sql',import.meta.url),'utf8'));
    await admin.query(await fs.readFile(new URL('../supabase/migrations/20261021140002_member_profile_poster_visibility_gradient.sql',import.meta.url),'utf8'));
    await admin.query(await fs.readFile(new URL('../supabase/migrations/20261021140003_member_profile_poster_connections.sql',import.meta.url),'utf8'));
    await admin.query(await fs.readFile(new URL('../supabase/migrations/20261021140004_member_profile_poster_scale.sql',import.meta.url),'utf8'));
    const {defaultPosterLayout,parsePosterLayout}=await import('../src/lib/member-profile/poster-layout.mjs');
    const D='40000000-0000-4000-8000-000000000004';
    await admin.query('insert into auth.users(id,email) values($1,$2)',[D,'synthetic-poster@example.invalid']);
    const posterMember=await connect('authenticated',D),posterServer=posterMember,otherServer=await connect('authenticated',D);
    await posterMember.query('select public.complete_account_profile($1,false,true)',['poster_member']);
    await admin.query('update member_profile.budgets set requests_per_member_hour=10000,requests_global_hour=100000');
    const initial=profile(),initialKey=randomUUID();
    await check('Poster migration keeps legacy retries and exposes only numeric public layout data',async()=>{
      const edge=defaultPosterLayout();Object.assign(edge.layers.find(l=>l.id==='socials'),{x:-244.5,y:1124.5,rotation:-14.25});
      assert.deepEqual((await admin.query('select member_profile.normalize_poster_layout($1) value',[JSON.stringify(edge)])).rows[0].value,parsePosterLayout(edge));
      const legacy={version:1,layers:defaultPosterLayout().layers.filter(layer=>layer.id!=='connections').map(({id,x,y,rotation})=>({id,x,y,rotation}))};
      legacy.layers.find(layer=>layer.id==='socials').x=615;
      legacy.layers.find(layer=>layer.id==='socials').y=905;
      const {patternOpacity: _pattern,gradient: _gradient,...previous}=defaultPosterLayout();previous.version=2;previous.layers=previous.layers.filter(layer=>layer.id!=='connections').map(({hidden,...layer})=>layer);
      previous.layers.find(layer=>layer.id==='socials').y=905;
      const {gradient: _oldGradient,...v3}=defaultPosterLayout();v3.version=3;v3.layers=v3.layers.filter(layer=>layer.id!=='connections').map(({hidden,...layer})=>layer);
      const v4={...defaultPosterLayout(),version:4};v4.layers=v4.layers.filter(l=>l.id!=='connections');
      for(const older of [legacy,previous,v3,v4]) assert.deepEqual((await admin.query('select member_profile.normalize_poster_layout($1) value',[JSON.stringify(older)])).rows[0].value,parsePosterLayout(older));
      await save(posterServer,initial,0,initialKey);
      await save(posterServer,initial,0,initialKey);
      const arranged=defaultPosterLayout();arranged.layers[0].scale=1.25;arranged.layers.reverse();arranged.layers[0].x=400;arranged.layers[0].rotation=-12;arranged.theme="dark";arranged.patternOpacity=16;arranged.gradient={start:"#123456",end:"#abcdef"};arranged.layers[0].hidden=true;arranged.layers[0].locked=true;arranged.layers[0].opacity=28;
      await save(posterServer,{...initial,posterLayout:arranged},1);
      const dto=await read(anon,'poster_member');assert.deepEqual(dto.posterLayout,arranged);assert.ok(!JSON.stringify(dto).includes('PRIVATE_'));
      const stored=(await admin.query('select data from member_profile.content where owner_id=$1',[D])).rows[0].data;
      assert.equal(stored.firstName,initial.firstName);assert.equal(stored.dob,initial.dob);
      await save(posterServer,{...initial,bio:'Legacy edit preserves arrangement'},2);
      assert.deepEqual((await read(anon,'poster_member')).posterLayout,arranged);
    });
    await check('Poster layout rejects unknown fields, layers and bounds atomically; other members cannot change its layout',async()=>{
      const rev=await revision(D),saved=(await read(anon,'poster_member')).posterLayout;
      for(const mutate of [l=>l.layers[0].scale=.59,l=>l.layers[0].scale=1.41,l=>l.layers[0].scale="1",l=>l.layers.pop(),l=>l.layers[0].id='socials',l=>l.layers[0].id='html',l=>l.layers[0].x=10000,l=>l.layers[0].rotation=46,l=>l.layers[0].privateData='PRIVATE_CANARY',l=>l.layers[0].locked='yes',l=>l.layers[0].opacity=101,l=>l.theme='css',l=>l.patternOpacity=101,l=>l.patternOpacity='4',l=>l.layers[0].hidden='yes',l=>l.gradient={start:'red',end:'#aabbcc'},l=>l.gradient={start:'#aabbcc',end:'#ddeeff',css:'CANARY'}]) {
        const bad=defaultPosterLayout();mutate(bad);await assert.rejects(save(posterServer,{...initial,posterLayout:bad},rev));
      }
      assert.equal(await revision(D),rev);assert.deepEqual((await read(anon,'poster_member')).posterLayout,saved);
      await fails(posterMember,'update member_profile.content set data=data||$1::jsonb where owner_id=$2',[JSON.stringify({posterLayout:null}),D],/permission denied/);
      assert.equal((await b.query('select * from member_profile.content where owner_id=$1',[D])).rowCount,0);
      await fails(anon,'select member_profile.normalize_poster_layout($1)',[JSON.stringify(saved)],/permission denied/);
    });
    await check('Concurrent poster saves honor revision checks and exact retries; reset restores the default choice',async()=>{
      const rev=await revision(D),first={...initial,posterLayout:defaultPosterLayout()},second=structuredClone(first);second.posterLayout.layers[0].rotation=17;
      const keys=[randomUUID(),randomUUID()];
      const attempts=await Promise.allSettled([save(posterServer,first,rev,keys[0]),save(otherServer,second,rev,keys[1])]);
      assert.equal(attempts.filter(r=>r.status==='fulfilled').length,1);assert.match(attempts.find(r=>r.status==='rejected').reason.message,/REVISION_CONFLICT/);
      const winner=attempts[0].status==='fulfilled'?0:1;await save(posterServer,[first,second][winner],rev,keys[winner]);assert.equal(await revision(D),rev+1);
      await save(posterServer,{...initial,posterLayout:null},rev+1);assert.equal((await read(anon,'poster_member')).posterLayout,null);
    });
  }
  console.log(`Verified ${results.length} database groups. Full service verification is recorded separately in p2-supabase-service-results-20261014.json.`);
} catch(error) {
  console.error('FAIL:',error?.message??String(error)); failed=true; process.exitCode=1;
} finally {
  const evidence={environment:'Disposable embedded PostgreSQL 17.4; Supabase auth/storage schema fixtures; role context simulation',date:process.argv.includes('--poster-layout')?'2026-10-21':process.argv.includes('--hearts')?'2026-10-18':'2026-10-14',results,passed:!failed,scope:'Database engine evidence only; real service/JWT/object evidence is recorded separately',serviceEvidence:'p2-supabase-service-results-20261014.json',laterReleasePrerequisites:['Production auth/session regression','SMTP email delivery/recovery','Launch budgets/egress/retention configuration']};
  await fs.mkdir(new URL('../docs/accounts/profile/evidence/',import.meta.url),{recursive:true});
  const evidenceFile=process.argv.includes('--poster-layout')?'profile-poster-layout-database-results-20261021.json':process.argv.includes('--hearts')?'profile-hearts-database-results-20261018.json':process.argv.includes('--steam-import')?'steam-import-database-results-20261016.json':process.argv.includes('--game-catalog')?'game-catalog-database-results-20261016.json':process.argv.includes('--upload-quota')?'upload-quota-database-results-20261015.json':process.argv.includes('--dob-policy')?'dob-corrections-database-results-20261015.json':'p2-database-results-20261014.json';
  if(process.argv.includes('--game-catalog'))evidence.date='2026-10-16';
  if(process.argv.includes('--steam-import'))evidence.date='2026-10-16';
  if(process.argv.includes('--dob-policy')||process.argv.includes('--upload-quota'))evidence.date='2026-10-15';
  await fs.writeFile(new URL('../docs/accounts/profile/evidence/'+evidenceFile,import.meta.url),JSON.stringify(evidence,null,2)+'\n');
  await Promise.allSettled(clients.map(c=>c.end())); if(started) await runtime.stop();
}
process.exit(failed?1:0);
