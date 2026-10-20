import 'server-only';
import pg from 'pg';
import {readProgress,levelProgress} from './progress.mjs';
import {defaultProfileAvatar} from '../profile-avatar.mjs';
import {createHash} from 'node:crypto';
import {ProfileError} from './errors.mjs';
import {withConnectionStatistics} from './connection-statistics.mjs';
import {readManualCounts} from './manual-statistics.mjs';
import {steamImportState} from './steam-import-state.mjs';
import {withCurrentGameIcon} from './current-game-icons.mjs';
import {registerBundledLibraryGames} from './bundled-library-games.mjs';
import {syncCatalogRanks} from './catalog-ranks.mjs';
import {defaultProfileAppearance} from './appearance.mjs';

// Route bundles and Next dev reloads share one bounded pool per connection config.
const poolRegistryKey=Symbol.for('infirals.profile.pg-pools.v1');
const pools=globalThis[poolRegistryKey]??=new Map();

export function operationKey(owner,key,stage) {
  const h = createHash('sha256').update(owner+'\0'+key+'\0'+stage).digest('hex');
  return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20,32)}`;
}
export function inputHash(value) {
  const canonical = item => Array.isArray(item) ? item.map(canonical) : item && typeof item === 'object' ? Object.fromEntries(Object.keys(item).sort().map(key => [key,canonical(item[key])])) : item;
  return createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
}
export class Repository {
  /** @param {string} url @param {import('node:tls').ConnectionOptions | undefined} ssl */
  constructor(url,ssl = undefined) {
    this.poolKey=createHash('sha256').update(JSON.stringify([url,ssl])).digest('hex');
    let entry=pools.get(this.poolKey);
    if(!entry) {
      const pool=new pg.Pool({connectionString:url,ssl,max:2,connectionTimeoutMillis:10000,idleTimeoutMillis:5000,statement_timeout:10000});
      pool.on('error',()=>{}); // Never log raw driver messages or credentials.
      entry={pool,users:0};pools.set(this.poolKey,entry);
    }
    entry.users++;this.pool=entry.pool;this.closed=false;
  }
  async close() {
    if(this.closed)return;this.closed=true;
    const entry=pools.get(this.poolKey);
    if(entry&&--entry.users===0){pools.delete(this.poolKey);await entry.pool.end();}
  }
  async transaction(subject,role,fn,isolation = 'repeatable read') {
    const db = await this.pool.connect();
    try {
      await db.query(isolation === 'read committed' ? 'begin isolation level read committed' : 'begin isolation level repeatable read');
      await db.query(role === 'authenticated' ? 'set local role authenticated' : 'set local role service_role');
      await db.query("select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)",[subject ?? '',JSON.stringify({sub:subject,role})]);
      const result = await fn(db); await db.query('commit'); return result;
    } catch (error) { await db.query('rollback').catch(() => {}); throw error; }
    finally { db.release(); }
  }
  async member(db) { await db.query('select member_profile.verify_member()'); }
  async call(subject,role,name,args) {
    return this.transaction(subject,role, async db => this.invoke(db,name,args),'read committed');
  }
  async invoke(db,name,args) {
    const allowed = ['admit_attempt','save_profile','save_library','save_preferences','rename_username','disconnect','friend_action','save_groups','reserve_asset','reserve_admitted_asset','finalize_asset','authorize_media','claim_cleanup','acknowledge_cleanup','preview_profile','remove_staging','set_discord_visibility'];
    if (!allowed.includes(name)) throw new ProfileError('FORBIDDEN');
    return (await db.query(`select member_profile.${name}(${args.map((_,i) => '$'+(i+1)).join(',')}) result`,args)).rows[0].result;
  }
  async snapshot(db,subject) {
    await this.member(db);
    const row = (await db.query(`select a.username,to_jsonb(a)->>'date_of_birth' as onboarding_dob,s.profile_revision,s.library_revision,s.groups_revision,s.username_changed_at,c.data,coalesce((to_jsonb(c)->>'dob_changes')::int,0) as dob_changes,(to_jsonb(c) ? 'dob_changes') as dob_corrections_available
      from public.account_profiles a left join member_profile.state s on s.owner_id=a.user_id left join member_profile.content c on c.owner_id=a.user_id where a.user_id=$1`,[subject])).rows[0];
    const library = (await db.query(`select id,game_id as "gameId",provider,gamertag,mode,status,hours::float8,completion::float8,rank,favorite,to_jsonb(library)->>'library_group' as "libraryGroup",to_jsonb(library)->>'platform' as platform from member_profile.library where owner_id=$1 order by id`,[subject])).rows;
    const dynamicIds=library.map(record=>record.gameId);
    if (dynamicIds.length) {
      const games=(await db.query('select game_id,title,category,metadata from member_profile.catalog where game_id=any($1::text[])',[dynamicIds])).rows;
      for (const record of library) {
        const game=games.find(game=>game.game_id===record.gameId);
        if (!game) continue;
        if (game.metadata) {record.game=withCurrentGameIcon(game.metadata);continue;}
        if (!record.gameId.startsWith('steam-')) continue;
        const appid=/^steam-(\d+)/.exec(record.gameId)?.[1];
        record.game={id:record.gameId,name:game.title,category:game.category,genre:game.category,description:'',
          art:`https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`,icon:`https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/capsule_184x69.jpg`,
          ranked:false,rankSystem:game.category==='FPS'?'steam-unranked':'',provider:'steam',storeUrl:`https://store.steampowered.com/app/${appid}/`,isFree:false};
      }
    }
    const preference = (await db.query('select birthday_wishes as "birthdayWishes",notifications,revision from member_profile.preferences where owner_id=$1',[subject])).rows[0];
    const connections = (await db.query('select provider,identity_label as label,identity_url as url,verified_at as "verifiedAt" from member_profile.proofs where owner_id=$1 and revoked_at is null',[subject])).rows;
    if(library.some(game=>game.provider==='steam')&&(await db.query("select to_regclass('member_profile.steam_imports') is not null as available")).rows[0].available) {
      const imports=(await db.query("select game_id,steam_id,hours::float8,completion::float8,unlocked,total,imported_at,to_jsonb(s)->>'completion_status' as completion_status from member_profile.steam_imports s where owner_id=$1",[subject])).rows;
      for(const record of library) {
        const imported=imports.find(value=>value.game_id===record.gameId);
        Object.assign(record,steamImportState(record,imported,connections,row.data));
      }
    }
    await db.query('select member_profile.ensure_discord_visibility_default()');
    const discord = (await db.query('select member_profile.get_discord_account() value')).rows[0].value;
    const emailPasswordEnabled = (await db.query('select member_profile.has_email_password() value')).rows[0].value;
    for(const link of row.data?.socialLinks??[])if(!connections.some(item=>item.provider===link.provider&&item.label===link.label&&item.url===link.url))connections.push({...link,verifiedAt:null});
    return readManualCounts(db,{progress:await readProgress(db,subject),ownerKey:createHash('sha256').update(subject).digest('hex'),defaultAvatarURL:defaultProfileAvatar(subject,row.data?.avatarPreference),exists:Boolean(row.data),profileRevision:Number(row.profile_revision ?? 0),libraryRevision:Number(row.library_revision ?? 0),groupsRevision:Number(row.groups_revision ?? 0),username:row.username,
      dobChangesUsed:Number(row.dob_changes),dobCorrectionsAvailable:Boolean(row.dob_corrections_available),usernameChangedAt:row.username_changed_at,nextRenameAt:row.username_changed_at ? new Date(new Date(row.username_changed_at).getTime()+90*86400000).toISOString() : null,
      profile:row.data ? {...row.data,dob:row.data.dob || row.onboarding_dob || ''} : {displayName:row.username,firstName:'',lastName:'',dob:row.onboarding_dob ?? '',bio:'',pronouns:'none',location:'',avatarAssetId:null,avatarPreference:'initials',character:{kind:'none',galleryId:null,assetId:null},appearance:{...defaultProfileAppearance},socialLinks:[],gamingLinks:[],favouriteGameIds:[],spotify:null},
      library,preferences:{birthdayWishes:preference?.birthdayWishes ?? true,notifications:preference?.notifications ?? {community:true,games:true,requests:true,mentions:true,system:true},revision:Number(preference?.revision ?? 0)},connections,discord,emailPasswordEnabled},subject);
  }
  async owner(subject) { return withConnectionStatistics(await this.transaction(subject,'service_role',db => this.snapshot(db,subject))); }
  async navigation(subject) {
    return this.transaction(subject,'service_role',async db=>{
      const row=(await db.query(`select a.username,c.data->>'displayName' as display_name,
        c.data->>'avatarAssetId' as avatar_id,c.data->>'avatarPreference' as avatar_preference,
        (select coalesce(sum(x.xp),0) from member_profile.xp_events x where x.owner_id=a.user_id) as xp
        from public.account_profiles a left join member_profile.content c on c.owner_id=a.user_id
        where a.user_id=$1`,[subject])).rows[0];
      if(!row)return {signedIn:false};
      await this.member(db);
      const {level,fill}=levelProgress(row.xp);
      return {signedIn:true,displayName:row.display_name||row.username,
        avatar:row.avatar_id?`/api/profile-media/${row.avatar_id}`:defaultProfileAvatar(subject,row.avatar_preference),level,xpFill:fill};
    });
  }
  async relationship(subject,username) {
    return this.transaction(subject,'service_role',async db => {
      const value = (await db.query('select public.get_member_overview($1) result',[username])).rows[0].result;
      if (!value) throw new ProfileError('UNAVAILABLE');
      if (!subject) return {state:'signed-out'};
      await this.member(db);
      const target = (await db.query('select user_id from public.account_profiles where username=$1',[username])).rows[0].user_id;
      if (target === subject) return {state:'self'};
      const row = (await db.query('select status,requester_id from member_profile.relationships where low_id=least($1::uuid,$2::uuid) and high_id=greatest($1::uuid,$2::uuid)',[subject,target])).rows[0];
      return {state:row?.status === 'accepted' ? 'friends' : row?.status === 'pending' ? row.requester_id === subject ? 'outgoing' : 'incoming' : 'none'};
    },'read committed');
  }
  async admit(subject,key,category = 'request') {
    // A separate COMMITTED transaction, never rolled back by a later failure.
    return this.call(subject,'service_role','admit_attempt',[category,operationKey(subject,key,'admission:'+category)]);
  }
  async reserveUpload(subject,key,kind,mime,size) {
    const args=[kind,mime,size,kind==='avatar'?1048576:4194304,operationKey(subject,key,'reserve')];
    try { return await this.call(subject,'service_role','reserve_admitted_asset',[...args,operationKey(subject,key,'admission:upload_processing')]); }
    catch(error) {
      // Old databases remain usable until this additive migration is installed.
      if(error?.code!=='42883')throw error;
      return this.call(subject,'service_role','reserve_asset',args);
    }
  }
  async apiReceipt(subject,key,name,hash) {
    return this.transaction(subject,'service_role',async db => { await this.member(db); return this.replay(db,subject,key,name,hash); });
  }
  async replay(db,subject,key,name,hash) {
    const old = (await db.query('select operation,input_hash,result from member_profile.http_receipts where owner_id=$1 and request_key=$2',[subject,key])).rows[0];
    if (old && (old.operation !== name || old.input_hash !== hash)) throw new ProfileError('REQUEST_KEY_REUSED');
    return old?.result ?? null;
  }
  async storeReceipt(subject,key,name,hash,result) {
    return this.transaction(subject,'service_role',async db => {
      await db.query('select member_profile.lock_request()');
      const old = await this.replay(db,subject,key,name,hash);
      if (old) return old;
      await db.query('insert into member_profile.http_receipts(owner_id,request_key,operation,input_hash,result) values($1,$2,$3,$4,$5)',[subject,key,name,hash,JSON.stringify(result)]);
      return result;
    },'read committed');
  }
  async mutation(subject,name,args,key,selectResult,hash) {
    return this.transaction(subject,'service_role',async db => {
      if(name==='save_library'){const ids=JSON.parse(args[0]).map(record=>record.gameId);await registerBundledLibraryGames(db,ids);await syncCatalogRanks(db,ids);}
      const ownerFunctions = ['save_profile','save_library','save_preferences','rename_username','disconnect','friend_action','save_groups'];
      if (ownerFunctions.includes(name)) await db.query('set local role authenticated');
      const receipt = await this.invoke(db,name,args);
      await db.query('set local role service_role');
      const prior = await this.replay(db,subject,key,name,hash);
      if (prior) return prior;
      const result = receipt.apiResult ?? (selectResult ? await selectResult(db,receipt) : await this.snapshot(db,subject));
      await db.query('update member_profile.operations set result=result || jsonb_build_object(\'apiResult\',$3::jsonb) where owner_id=$1 and request_key=$2',[subject,key,JSON.stringify(result)]);
      await db.query('insert into member_profile.http_receipts(owner_id,request_key,operation,input_hash,result) values($1,$2,$3,$4,$5)',[subject,key,name,hash,JSON.stringify(result)]);
      return result;
    },'read committed');
  }
  async friends(subject) {
    return this.transaction(subject,'service_role',async db => {
      await this.member(db);
      const friends = (await db.query(`select r.low_id,r.high_id,r.requester_id,r.status,r.revision,a.username,
        public.get_member_overview(a.username)->>'avatarURL' as "avatarURL",
        case when r.low_id=$1 then r.high_id else r.low_id end as "targetId"
        from member_profile.relationships r join public.account_profiles a on a.user_id=case when r.low_id=$1 then r.high_id else r.low_id end where $1 in (r.low_id,r.high_id)`,[subject])).rows;
      const blocks = (await db.query('select b.target_id as "targetId",a.username from member_profile.blocks b join public.account_profiles a on a.user_id=b.target_id where b.owner_id=$1',[subject])).rows.map(row=>({...row,avatarURL:defaultProfileAvatar(row.targetId)}));
      const groups = (await db.query(`select g.id,g.name,coalesce(jsonb_agg(m.friend_id) filter(where m.friend_id is not null),'[]') as "friendIds" from member_profile.groups g left join member_profile.group_members m on m.owner_id=g.owner_id and m.group_id=g.id where g.owner_id=$1 group by g.id order by g.id`,[subject])).rows;
      return {friends:friends.map(r => ({targetId:r.targetId,username:r.username,avatarURL:r.avatarURL||defaultProfileAvatar(r.targetId),status:r.status,revision:Number(r.revision),direction:r.requester_id===subject ? 'outgoing' : 'incoming'})),blocks,groups};
    });
  }
  async notifications(subject) {
    const history=await this.notificationHistory(subject,'all',0,30);
    return {ownerKey:createHash('sha256').update(subject).digest('hex'),items:history.items};
  }
  async notificationHistory(subject,category='all',page=0,size=25) {
    return this.transaction(subject,'service_role',async db=>{
      await this.member(db);
      const filter=category==='all'?null:category;
      const where="owner_id=$1 and created_at>=now()-interval '28 days' and ($2::text is null or category=$2)";
      const total=Number((await db.query('select count(*) count from member_profile.notification_history where '+where,[subject,filter])).rows[0].count);
      const pages=Math.max(1,Math.ceil(total/size)),currentPage=Math.min(page,pages-1);
      const rows=(await db.query('select id,title,created_at as at,section,category from member_profile.notification_history where '+where+' order by created_at desc,id desc limit $3 offset $4',[subject,filter,size,currentPage*size])).rows;
            const items=rows.map(row=>{
        if(row.category!=='requests')return row;
        const username=/^@([a-z0-9_]+) sent a friend request$/.exec(row.title)?.[1];
        return {...row,...(username?{requestUsername:username}:{})};
      });
      return {items,total,page:currentPage,pageCount:pages,retentionDays:28};
    });
  }
  async pruneNotifications() {
    return this.transaction(null,'service_role',async db=>(await db.query('select member_profile.prune_notification_history() count')).rows[0].count,'read committed');
  }
  async asset(subject,id) {
    return this.transaction(subject,'service_role',async db => { await this.member(db); return (await db.query('select id,storage_key,status,kind from member_profile.assets where owner_id=$1 and id=$2',[subject,id])).rows[0]; });
  }
  async cleanupCandidates(subject) {
    return this.transaction(subject,'service_role',async db => { await this.member(db); return (await db.query(`select id from member_profile.assets where owner_id=$1 and status<>'deleted' and coalesce(cleanup_after,expires_at)<=now() and not exists(select 1 from member_profile.attachments where asset_id=assets.id) order by (status='delete_pending'),cleanup_after nulls last,staged_at limit 10`,[subject])).rows; });
  }
  async uploadLock(subject,key,fn) {
    if (!key) throw new ProfileError('INVALID_REQUEST');
    const db=await this.pool.connect(),ownerLock='owner-lifecycle:'+subject,requestLock=subject+':'+key;
    try {
      // Uploads share the owner lock; account deactivation/deletion takes it exclusively.
      if(!(await db.query('select pg_try_advisory_lock_shared(hashtextextended($1,0)) locked',[ownerLock])).rows[0].locked)throw new ProfileError('REVISION_CONFLICT');
      if(!(await db.query('select pg_try_advisory_lock(hashtextextended($1,0)) locked',[requestLock])).rows[0].locked)throw new ProfileError('REVISION_CONFLICT');
      return await fn();
    } finally {
      await db.query('select pg_advisory_unlock(hashtextextended($1,0))',[requestLock]).catch(()=>{});
      await db.query('select pg_advisory_unlock_shared(hashtextextended($1,0))',[ownerLock]).catch(()=>{});
      db.release();
    }
  }
  async lifecycleLock(subject,fn) {
    const db = await this.pool.connect(); const lock = 'owner-lifecycle:'+subject;
    try {
      const result = await db.query('select pg_try_advisory_lock(hashtextextended($1,0)) locked',[lock]);
      if (!result.rows[0].locked) throw new ProfileError('REVISION_CONFLICT');
      return await fn();
    } finally { await db.query('select pg_advisory_unlock(hashtextextended($1,0))',[lock]).catch(() => {}); db.release(); }
  }
  async uploadReceipt(subject,key,hash,result = null) {
    return this.transaction(subject,'service_role',async db => {
      await this.member(db);
      await db.query('select member_profile.lock_request()');
      const old = (await db.query('select operation,encode(input_hash,\'hex\') hash,result from member_profile.operations where owner_id=$1 and request_key=$2',[subject,key])).rows[0];
      if (old && (old.operation !== 'upload_http' || old.hash !== hash)) throw new ProfileError('REQUEST_KEY_REUSED');
      if (result) await db.query('update member_profile.operations set result=$3 where owner_id=$1 and request_key=$2',[subject,key,JSON.stringify(result)]);
      else if (!old) await db.query(`insert into member_profile.operations(owner_id,request_key,operation,input_hash,result) values($1,$2,'upload_http',decode($3,'hex'),'{}')`,[subject,key,hash]);
      return result ?? old?.result ?? {};
    });
  }
}


