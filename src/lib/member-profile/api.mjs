import {profileHearts} from './hearts.mjs';
import {withPublicGameDetails} from './public-game-details.mjs';
import {readProgress} from './progress.mjs';
import 'server-only';
import {createHash,randomUUID} from 'node:crypto';
import {inputHash} from './repository.mjs';
import {ProfileError,safeError,json} from './errors.mjs';
import * as v from './validation.mjs';
import {searchRegions} from './regions.mjs';
import {memberSearchInput,searchMembers} from './member-search.mjs';
import {admitPublicSearch,searchPublicProfiles} from './public-search.mjs';
import {defaultProfileAvatar} from '../profile-avatar.mjs';
import {connectionRequest} from './connections.mjs';
import {withConnectionStatistics} from './connection-statistics.mjs';
import {manualCountInput,readManualCounts} from './manual-statistics.mjs';
import {steamImportRequest} from './steam-import.mjs';
import {gameCollections} from './game-discovery.mjs';
import {gameUsesRank,gameRankNames} from './game-rank-system.mjs';
import {gameCategoryNames} from './game-categories.mjs';
import {resolveCatalogIdentities} from './catalog-registration.mjs';

export class ProfileApi {
  constructor(repository,media,configuration) { this.repository = repository; this.media = media; this.configuration = configuration; }
  async subject(request,cookieToken,optional = false) {
    const header = request.headers.get('authorization');
    const token = header ? (/^Bearer ([^\s]+)$/i.exec(header)?.[1] ?? '') : cookieToken;
    if (!token) { if (optional && !header) return null; throw new ProfileError('SESSION_EXPIRED'); }
    const c = this.configuration;
    let result;
    try { result = await fetch(c.authURL+'/auth/v1/user',{headers:{apikey:c.anonKey,Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(5000)}); }
    catch { throw new ProfileError('SERVICE_UNAVAILABLE'); }
    if ([401,403].includes(result.status)) throw new ProfileError('SESSION_EXPIRED');
    if (!result.ok) throw new ProfileError('SERVICE_UNAVAILABLE');
    const user = await result.json(); const subject = v.uuid(user.id);
    // getUser verifies the JWT first; only then read its session identifier.
    let session; try { session = JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString()).session_id; } catch { throw new ProfileError('SESSION_EXPIRED'); }
    if (!session) throw new ProfileError('SESSION_EXPIRED');
    const available = await this.repository.transaction(subject,'service_role',async db => (await db.query('select member_profile.verify_session($1) available',[v.uuid(session)])).rows[0].available);
    if (!available) throw new ProfileError('SESSION_EXPIRED');
    return subject;
  }
  sameOrigin(request) {
    const origin = request.headers.get('origin');
    if (origin !== this.configuration.origin || ['cross-site','same-site'].includes(request.headers.get('sec-fetch-site'))) throw new ProfileError('FORBIDDEN');
  }
  /** @param {Request} request @param {string} path @param {string|null} cookieToken */
  async handle(request,path,cookieToken = null) {
    let subject;
    try {
      if (!this.configuration.enabled) throw new ProfileError('UNAVAILABLE');
      if (!this.repository || !this.configuration.authURL || !this.configuration.anonKey || !this.configuration.origin) throw new ProfileError('SERVICE_UNAVAILABLE');
      const isMedia = path.startsWith('media/'), isPublic = path.startsWith('public/') || path === 'public-search';
      if(path==='public-search'&&request.method==='GET')admitPublicSearch(request);
      if (request.method !== 'GET') this.sameOrigin(request);
      subject = await this.subject(request,cookieToken,isMedia || isPublic);
      if (request.method !== 'GET' && !subject) throw new ProfileError('SESSION_EXPIRED');
      // Bind in-memory editor drafts to the authenticated account that loaded them.
      // Prevent a different account signed in in another tab from receiving an old draft.
      if (request.headers.has('x-profile-owner') && request.headers.get('x-profile-owner') !== createHash('sha256').update(subject ?? '').digest('hex')) throw new ProfileError('FORBIDDEN');
      if (path === 'public-search' && request.method === 'GET') {
        const params=new URL(request.url).searchParams;
        if([...params.keys()].some(key=>key!=='q')||params.getAll('q').length>1)throw new ProfileError('INVALID_REQUEST');
        return json(await searchPublicProfiles(this.repository,subject,params.get('q')??''));
      }
      if(path==='navigation' && request.method==='GET')return json(await this.repository.navigation(subject));
      if(path==='progress/claim' && request.method==='POST') {
        v.keys(await v.body(request,128),[]);
        return json(await this.repository.transaction(subject,'service_role',async db=>{
          await this.repository.member(db);
          await db.query('select member_profile.claim_daily_xp($1)',[subject]);
          return readProgress(db,subject);
        },'read committed'));
      }
      if (['steam-import/preview','steam-import/commit','steam-import/refresh'].includes(path) && request.method==='POST') return await steamImportRequest(this,request,path,subject);
      if(path==='game-categories'&&request.method==='POST'){
        const input=await v.body(request,4096);v.keys(input,['gameIds']);const ids=v.list(input.gameIds,8,id=>v.text(id,1,160));
        if(!this.configuration.gameCategories)throw new ProfileError('SERVICE_UNAVAILABLE');
        const games=await this.repository.transaction(subject,'service_role',async db=>{
          await this.repository.member(db);
          return (await db.query('select c.game_id,c.title,c.category,c.metadata from member_profile.catalog c join member_profile.library l on l.game_id=c.game_id where l.owner_id=$1 and c.game_id=any($2::text[])',[subject,ids])).rows.map(row=>({...row.metadata,id:row.game_id,name:row.metadata?.name??row.title,category:row.metadata?.category??row.category}));
        });
        await this.repository.admit(subject,randomUUID());
        const resolved=await this.configuration.gameCategories(games);
        await this.repository.transaction(subject,'service_role',async db=>{
          for(const game of resolved)await db.query('update member_profile.catalog set category=$2,metadata=coalesce(metadata,\'{}\') || $3::jsonb,ranks=$4::text[] where game_id=$1',[game.id,game.category,JSON.stringify({category:game.category,categories:game.categories,genre:game.genre,categorySource:game.categorySource}),gameUsesRank(game)?gameRankNames(game):[]]);
        });
        return json({games:resolved});
      }
      if(path==='game-artwork'&&request.method==='POST'){
        const input=await v.body(request,4096);v.keys(input,['gameIds']);
        const ids=v.list(input.gameIds,8,id=>v.text(id,1,160));
        if(!this.configuration.gameArtwork)throw new ProfileError('SERVICE_UNAVAILABLE');
        const games=await this.repository.transaction(subject,'service_role',async db=>{
          await this.repository.member(db);
          return (await db.query('select game_id,metadata from member_profile.catalog where game_id=any($1::text[])',[ids])).rows.flatMap(row=>row.metadata?[{...row.metadata,id:row.game_id}]:[]);
        });
        await this.repository.admit(subject,randomUUID());
        const artwork=await this.configuration.gameArtwork(games);
        if(artwork.length)await this.repository.transaction(subject,'service_role',async db=>{
          for(const item of artwork)await db.query("update member_profile.catalog set metadata=jsonb_set(metadata,'{icon}',to_jsonb($2::text)) where game_id=$1 and metadata is not null",[item.id,item.icon]);
        });
        return json({games:artwork});
      }
      if (path === 'game-search' && request.method === 'POST') {
        const input=await v.body(request,1024);v.keys(input,['query',...['category','collection','page'].filter(key=>Object.hasOwn(input,key))]);
        const query=v.text(input.query,0,80),category=input.category??'all';
        const collection=input.collection??'all',page=input.page??1;
        if(collection!=='all'&&!gameCollections.some(item=>item.id===collection)||!Number.isSafeInteger(page)||page<1||page>200)v.invalid();
        if(category!=='all'&&!gameCategoryNames.includes(category))v.invalid();
        await this.repository.admit(subject,randomUUID());
        if (!this.configuration.searchGames) throw new ProfileError('SERVICE_UNAVAILABLE');
        const response=await this.configuration.searchGames(query,category,collection,page);
        if (!response.ok) return response;
        const result=await response.json();const {games}=result;
        // Catalog metadata is accepted only from our server-side game lookup.
        // Registering it keeps the existing library foreign key and save validation intact.
        const registered=await this.repository.transaction(subject,'service_role',async db=>{
          await this.repository.member(db);
          const resolved=await resolveCatalogIdentities(db,games);
          if(resolved.length)await db.query(`insert into member_profile.catalog as existing(game_id,provider,title,category,ranks,metadata)
            select game_id,provider,title,category,ranks,metadata from jsonb_to_recordset($1::jsonb)
              as games(game_id text,provider text,title text,category text,ranks text[],metadata jsonb)
            order by game_id
            on conflict(game_id) do update set metadata=excluded.metadata
              where existing.metadata is distinct from excluded.metadata`,
            [JSON.stringify([...new Map(resolved.map(game=>[game.id,{game_id:game.id,provider:game.provider,title:game.name.slice(0,160),category:game.category,ranks:gameUsesRank(game)?gameRankNames(game):[],metadata:game}])).values()])]);
          return resolved;
        });
        return json({...result,games:registered});
      }
      if (path === 'presence' && request.method === 'POST') {
        const input=await v.body(request,128);v.keys(input,['active']);
        if(typeof input.active!=='boolean')v.invalid();
        return json(await this.repository.transaction(subject,'service_role',async db=>{
          await this.repository.member(db);
          if(input.active)await db.query('insert into member_profile.presence(owner_id,last_seen) values($1,now()) on conflict(owner_id) do update set last_seen=excluded.last_seen',[subject]);
          const rows=(await db.query(`select a.username,coalesce(p.last_seen>now()-interval '75 seconds',false) online
            from member_profile.relationships r join public.account_profiles a on a.user_id=case when r.low_id=$1 then r.high_id else r.low_id end
            left join member_profile.presence p on p.owner_id=a.user_id where $1 in(r.low_id,r.high_id) and r.status='accepted'
            and not exists(select 1 from member_profile.blocks b where (b.owner_id=$1 and b.target_id=a.user_id) or(b.owner_id=a.user_id and b.target_id=$1))`,[subject])).rows;
          return {statuses:Object.fromEntries(rows.map(row=>[row.username,row.online?'Online':'Offline']))};
        }));
      }
      if (path === 'member-search' && request.method === 'POST') {
        const {query,page}=memberSearchInput(await v.body(request,1024));
        await this.repository.transaction(subject,'service_role',db=>this.repository.member(db));
        await this.repository.admit(subject,randomUUID());
        return json(await searchMembers(this.repository,subject,query,page));
      }
      if (path === 'regions' && request.method === 'POST') {
        const input=await v.body(request,1024);v.keys(input,['query']);
        const query=v.text(input.query,0,160);
        await this.repository.transaction(subject,'service_role',db=>this.repository.member(db));
        return json({regions:searchRegions(query)});
      }
      if (isMedia && request.method === 'GET') return await this.media.deliver(subject,path.slice(6));
      if (isPublic && /^public\/[a-z0-9_]+\/hearts$/.test(path) && ['GET','POST'].includes(request.method)) {
        const name = v.username(path.split('/')[1]);
        let desired;
        if (request.method === 'POST') {
          const input = await v.body(request,128); v.keys(input,['hearted']);
          if (typeof input.hearted !== 'boolean') v.invalid();
          desired = input.hearted;
          await this.repository.admit(subject,randomUUID());
        }
        return json(await profileHearts(this.repository,subject,name,desired));
      }
      if (isPublic && request.method === 'GET') {
        const parts = path.slice(7).split('/');
        const name = v.username(parts[0]);
        if (parts.length > 2 || parts[1] && !['relationship','connections'].includes(parts[1])) throw new ProfileError('UNAVAILABLE');
        // relationship() performs its own availability/blocking gate exactly once.
        if (parts[1]==='relationship') return json(await this.repository.relationship(subject,name));
        let isOwnProfile=false;
        const publicResult=await this.repository.transaction(subject,'service_role',async db=>{
          // The saved public projection already includes the gated Discord identity.
          const result=(await db.query('select public.get_member_overview($1) result',[name])).rows[0].result;
          if(!result)throw new ProfileError('UNAVAILABLE');
          const owner=(await db.query('select user_id from public.account_profiles where username=$1',[name])).rows[0]?.user_id;
          if(parts[1]==='connections')return readManualCounts(db,{connections:result.connections},owner);
          isOwnProfile=Boolean(subject && owner===subject);
          result.avatarURL ||= defaultProfileAvatar(owner);
          result.progress=await readProgress(db,owner,true);
          return readManualCounts(db,await withPublicGameDetails(db,result,owner),owner);
        },'read committed');
        if(parts[1]==='connections')return json(await withConnectionStatistics(publicResult));
        const response=json(new URL(request.url).searchParams.get("profilePhase") === "base" ? publicResult : await withConnectionStatistics(publicResult));
        response.headers.set("X-Profile-Self",String(isOwnProfile));
        return response;
      }
      if (isPublic && request.method === 'POST' && /^public\/[a-z0-9_]+\/friend$/.test(path)) {
        const name = v.username(path.split('/')[1]);
        const input = await v.body(request); v.keys(input,['action','requestKey']);
        if (!['send','cancel','accept','decline'].includes(input.action)) v.invalid();
        const key = v.uuid(input.requestKey), r = this.repository;
        const target = await r.transaction(subject,'service_role',async db => {
          await r.member(db);
          const available = (await db.query('select public.get_member_overview($1) result',[name])).rows[0].result;
          if (!available) throw new ProfileError('UNAVAILABLE');
          return (await db.query('select user_id from public.account_profiles where username=$1',[name])).rows[0].user_id;
        });
        const hash = inputHash(['visitor',input.action,target]);
        const replay = await r.apiReceipt(subject,key,'friend_action',hash);
        if (!replay) {
          await r.admit(subject,key);
          await r.mutation(subject,'friend_action',[input.action,target,key],key,async (_db,result) => ({status:result.status}),hash);
        }
        return json(await r.relationship(subject,name));
      }
      const r = this.repository;
      // Fresh availability/onboarding gate before all owner privileged operations.
      await r.transaction(subject,'service_role',db => r.member(db));
      if(path==='connections/manual-link'&&request.method==='POST') {
        const input=await v.body(request,2048);v.keys(input,['provider','label','url','count']);
        if(!v.providers.includes(input.provider)||['discord','website'].includes(input.provider))v.invalid();
        const label=v.text(input.label,1,60),url=v.link(input.provider,input.url);
        const eligible=['youtube','instagram','x','linkedin','twitch','kick'].includes(input.provider);
        if(input.count!==null&&(!eligible||!Number.isSafeInteger(input.count)||input.count<0||input.count>1_000_000_000_000))v.invalid();
        await r.transaction(subject,'service_role',async db=>{
          await db.query('select member_profile.lock_request()');
          const latest=await r.snapshot(db,subject);
          if(latest.connections.some(c=>c.provider===input.provider&&c.verifiedAt))throw new ProfileError('FORBIDDEN');
          const group=v.providers.slice(9,14).includes(input.provider)?'gamingLinks':'socialLinks';
          const profile={...latest.profile,[group]:[...latest.profile[group].filter(link=>link.provider!==input.provider),{provider:input.provider,[group==='socialLinks'?'label':'handle']:label,url}]};
          await db.query('set local role authenticated');
          await db.query('select member_profile.save_profile($1,$2,$3)',[JSON.stringify(profile),latest.profileRevision,randomUUID()]);
          await db.query('set local role service_role');
          await db.query('delete from member_profile.manual_connection_counts where owner_id=$1 and provider=$2',[subject,input.provider]);
          if(input.count!==null)await db.query('insert into member_profile.manual_connection_counts(owner_id,provider,label,url,count) values($1,$2,$3,$4,$5)',[subject,input.provider,label,url,input.count]);
        },'read committed');
        return json(await r.owner(subject));
      }
      if(path==='connections/manual-count'&&request.method==='POST'){
        const input=manualCountInput(await v.body(request,2048));
        await r.transaction(subject,'service_role',async db=>{
          await db.query('select member_profile.lock_request()');
          const latest=await r.snapshot(db,subject);
          if(latest.connections.some(c=>c.provider===input.provider&&c.verifiedAt))throw new ProfileError('FORBIDDEN');
          if(!latest.profile.socialLinks.some(link=>link.provider===input.provider&&link.label===input.label&&link.url===input.url))v.invalid();
          if(input.count===null)await db.query('delete from member_profile.manual_connection_counts where owner_id=$1 and provider=$2',[subject,input.provider]);
          else await db.query('insert into member_profile.manual_connection_counts(owner_id,provider,label,url,count) values($1,$2,$3,$4,$5) on conflict(owner_id,provider) do update set label=excluded.label,url=excluded.url,count=excluded.count',[subject,input.provider,input.label,input.url,input.count]);
        },'read committed');
        return json(await r.owner(subject));
      }
      if (path === 'discord-visibility' && request.method === 'POST') {
        const input=await v.body(request,1024);v.keys(input,['visible']);
        if (typeof input.visible!=='boolean') v.invalid();
        await r.call(subject,'service_role','set_discord_visibility',[input.visible]);
        return json(await r.owner(subject));
      }
      if (/^connections\/[a-z]+\/(availability|start|callback|status|save)$/.test(path)) return await connectionRequest(this,request,path,subject);
      if (request.method === 'GET') {
        if (path === 'catalog') return json(await r.transaction(subject,'service_role',async db => ({
          gameIds:(await db.query('select game_id from member_profile.catalog')).rows.map(row => row.game_id),
          galleryIds:(await db.query('select id from member_profile.gallery')).rows.map(row => row.id),
          uploadsAvailable:Boolean(this.media.storage && this.media.moderate),mediaAvailable:Boolean(this.media.storage && this.media.deliveryAllowed),
        })));
        if (path === 'friends') return json(await r.friends(subject));
        if (path === 'notifications') return json(await r.notifications(subject));
        if (path === 'notifications/history') {
          const url=new URL(request.url),category=url.searchParams.get('category')??'all',page=Number(url.searchParams.get('page')??0);
          if(!['all','requests','mentions','system'].includes(category)||!Number.isSafeInteger(page)||page<0||page>1000)v.invalid();
          return json(await r.notificationHistory(subject,category,page));
        }
        if (!['','library','preferences','groups'].includes(path)) throw new ProfileError('UNAVAILABLE');
        const owner = await r.owner(subject);
        if (path === 'library') return json({records:owner.library,revision:owner.libraryRevision});
        if (path === 'preferences') return json(owner.preferences);
        if (path === 'groups') return json({...(await r.friends(subject)),revision:owner.groupsRevision});
        return json(owner);
      }
      if (path === 'assets' && request.method === 'POST') return json(await this.media.upload(request,subject));
      if (path === 'assets' && request.method === 'DELETE') return json(await this.media.remove(subject,await v.body(request)));
      const input = await v.body(request,path === 'library' || path === 'groups' ? 262144 : 16384);
      if (path === 'preview' && request.method === 'POST') {
        v.keys(input,['profile','expectedLibraryRevision']);
        const preview=await r.call(subject,'service_role','preview_profile',[JSON.stringify(v.profile(input.profile)),v.revision(input.expectedLibraryRevision)]);
        preview.avatarURL ||= defaultProfileAvatar(subject);
        return json(preview);
      }
      let name,args,key,select,hash;
      if (path === '' && request.method === 'PATCH') {
        v.keys(input,['contractVersion','profile','expectedRevision','requestKey']);
        if (input.contractVersion !== 'member-profile-v2') v.invalid();
        key = v.uuid(input.requestKey); name = 'save_profile'; args = [JSON.stringify(v.profile(input.profile)),v.revision(input.expectedRevision),key];
      } else if (path === 'library' && request.method === 'PATCH') {
        v.keys(input,['records','expectedRevision','requestKey']); key = v.uuid(input.requestKey); name = 'save_library'; args = [JSON.stringify(v.library(input.records)),v.revision(input.expectedRevision),key];
        select = async db => { const owner = await r.snapshot(db,subject); return {progress:owner.progress,records:owner.library,revision:owner.libraryRevision,profileRevision:owner.profileRevision,favouriteGameIds:owner.profile.favouriteGameIds}; };
      } else if (path === 'preferences' && request.method === 'PATCH') {
        v.keys(input,input.notifications === undefined ? ['birthdayWishes','expectedRevision','requestKey'] : ['birthdayWishes','expectedRevision','requestKey','notifications']); if (typeof input.birthdayWishes !== 'boolean') v.invalid();
        key = v.uuid(input.requestKey); name = 'save_preferences'; args = [input.birthdayWishes,v.revision(input.expectedRevision),key];
        if (input.notifications !== undefined) {
          v.keys(input.notifications,Object.keys(input.notifications).length===2?['community','games']:['community','games','requests','mentions','system']);
          if (Object.values(input.notifications).some(value=>typeof value!=='boolean')) v.invalid();
          args.push(JSON.stringify(input.notifications));
        }
        select = async db => (await r.snapshot(db,subject)).preferences;
      } else if (path === 'username' && request.method === 'POST') {
        v.keys(input,['username','expectedUsername','requestKey']); key = v.uuid(input.requestKey); name = 'rename_username'; args = [v.username(input.username),v.username(input.expectedUsername),key]; select = async (_db,result) => result;
      } else if ((path === 'connections/disconnect' || /^connections\/[a-z]+\/disconnect$/.test(path)) && request.method === 'POST') {
        v.keys(input,['provider','requestKey']); if (!v.providers.includes(input.provider) || path !== 'connections/disconnect' && path.split('/')[1] !== input.provider) v.invalid();
        if (input.provider === 'discord') throw new ProfileError('DISCORD_USE_SIGNIN');
        key = v.uuid(input.requestKey); name = 'disconnect'; args = [input.provider,key]; select = async db => {
          const latest = await r.snapshot(db,subject);
          const profile = {...latest.profile,
            socialLinks:latest.profile.socialLinks.filter(link=>link.provider!==input.provider),
            gamingLinks:latest.profile.gamingLinks.filter(link=>link.provider!==input.provider)};
          await db.query('set local role authenticated');
          await db.query('select member_profile.save_profile($1,$2,$3)',[JSON.stringify(profile),latest.profileRevision,randomUUID()]);
          await db.query('set local role service_role');
          await db.query('delete from member_profile.manual_connection_counts where owner_id=$1 and provider=$2',[subject,input.provider]);
          return {status:'removed'};
        };
      } else if (path === 'friends' && request.method === 'POST') {
        const initial = input.action === 'send'; v.keys(input,initial ? ['action','targetUsername','requestKey'] : ['action','targetId','requestKey']);
        if (!['send','accept','decline','cancel','remove','block','unblock'].includes(input.action)) v.invalid();
        key = v.uuid(input.requestKey); name = 'friend_action';
        const targetInput = initial ? v.username(input.targetUsername) : v.uuid(input.targetId);
        hash = inputHash([input.action,initial ? 'username' : 'id',targetInput]);
        const replay = await r.apiReceipt(subject,key,name,hash);
        if (replay) return json(replay);
        const target = initial ? await r.transaction(subject,'service_role',async db => (await db.query('select user_id from public.account_profiles where username=$1',[v.username(input.targetUsername)])).rows[0]?.user_id) : v.uuid(input.targetId);
        if (!target) throw new ProfileError('UNAVAILABLE'); args = [input.action,target,key]; select = async (_db,result) => result;
      } else if (path === 'groups' && request.method === 'PATCH') {
        v.keys(input,['groups','expectedRevision','requestKey']); key = v.uuid(input.requestKey); name = 'save_groups'; args = [JSON.stringify(v.groups(input.groups)),v.revision(input.expectedRevision),key]; select = async (_db,result) => result;
      } else throw new ProfileError('UNAVAILABLE');
      const values = args.slice(0,-1);
      if (['save_profile','save_library','save_groups'].includes(name)) values[0] = JSON.parse(values[0]);
      hash ??= inputHash(values);
      const replay = await r.apiReceipt(subject,key,name,hash);
      if (replay) return json(await withConnectionStatistics(replay));
      // Persist the validated provider reference independently of provider uptime.
      // Playback resolves and validates its stream when it is requested.
      await r.admit(subject,key);
      const result = await r.mutation(subject,name,args,key,select,hash);
      if (name === 'save_profile' && this.media.storage) await this.media.sweep(subject,key).catch(() => {});
      return json(await withConnectionStatistics(result));
    } catch (error) {
      const safe = safeError(error);
      if (safe.code === 'SERVICE_UNAVAILABLE') console.warn('Profile API unavailable',path.split('/')[0] || 'owner','code',typeof error?.code === 'string' && /^[0-9A-Z_]+$/.test(error.code) ? error.code : 'UNAVAILABLE');
      let retryAt;
      if (safe.code === 'RENAME_COOLDOWN' && subject) {
        try { retryAt = (await this.repository.owner(subject)).nextRenameAt; } catch { /* No guessed deadline on failure. */ }
      }
      return json({error:{code:safe.code,message:safe.code.replaceAll('_',' ').toLowerCase(),...(safe.code === 'SERVICE_UNAVAILABLE' && (!this.repository || !this.configuration.authURL || !this.configuration.anonKey || !this.configuration.origin) ? {reason:'CONFIGURATION_MISSING'} : {}),...(retryAt ? {retryAt} : {})}},safe.status);
    }
  }
}

// Only tests supply a fixture moderation function. No request field selects moderation.
export function testModeration(outcome) {
  if (outcome === 'approve') return async () => true;
  if (outcome === 'reject') return async () => false;
  return async () => { throw new ProfileError('SERVICE_UNAVAILABLE'); };
}
