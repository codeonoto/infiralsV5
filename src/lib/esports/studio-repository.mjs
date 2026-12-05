import pg from 'pg';
import {versionedSnapshot,invalidateSnapshots} from './public-snapshot-cache.mjs';
import {createHash} from 'node:crypto';
import {managesAllGames,canOpenEsports,canManageEvent,canManageAccess,canDeleteContent,studioRoles,studioGameIds,removedContent,canManageCollection,scopedDocument,mergeScopedDocument,canPublishEsports} from './studio-permissions.mjs';
const registry=Symbol.for('infirals.esports-studio.pools.v3');
const pools=globalThis[registry]??=new Map();
const publicSnapshots=globalThis[Symbol.for('infirals.esports-studio.public-cache.v1')]??=new Map();
export class StudioError extends Error {
  constructor(code){super(code);this.code=code;}
}
export class StudioRepository {
  constructor(connectionString,ca){
    const url=new URL(connectionString),local=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
    for(const key of [...url.searchParams.keys()])if(key.toLowerCase().startsWith('ssl'))url.searchParams.delete(key);
    const key=createHash('sha256').update(connectionString+'\0'+(ca??'')).digest('hex');
    if(!pools.has(key)){
      const pool=new pg.Pool({connectionString:url.toString(),ssl:local?false:{rejectUnauthorized:true,...(ca?{ca}:{})},keepAlive:true,keepAliveInitialDelayMillis:10000,max:4,connectionTimeoutMillis:10000,idleTimeoutMillis:30000,statement_timeout:15000,query_timeout:18000});
      pool.on('error',()=>{});pools.set(key,pool);
    }
    this.pool=pools.get(key);this.key=key;
  }
  async transaction(fn,mutates=false){
    const db=await this.pool.connect();let broken=false;
    try{await db.query('begin');await db.query('set local role esports_studio_adapter');const result=await fn(db);await db.query('commit');if(mutates)invalidateSnapshots(publicSnapshots,this.key);return result;}
    catch(e){broken=/timeout|connection|socket|ECONN|terminated/i.test(e.message??'');if(!broken)await db.query('rollback').catch(()=>{broken=true;});throw e;}finally{db.release(broken);}
  }
  async access(db,actor,{eventId,newGame,lockMembership=false}={}){
    // Writes hold the membership lock so revocation waits for the transaction.
    const member=(await db.query('select user_id,role,event_ids,game_ids from esports_studio.members where user_id=$1'+(lockMembership?' for share':''),[actor])).rows[0];
    if(!member)throw new StudioError('FORBIDDEN');
    if(eventId){const game=(await db.query('select game from esports_studio.events where id=$1',[eventId])).rows[0]?.game??newGame;if(!canManageEvent(member,eventId,game))throw new StudioError('FORBIDDEN');}
    return member;
  }
  async visibleEventIds(db,member){
    if(!canOpenEsports(member.role))return [];
    if(member.role==='editor')return member.event_ids;
    return (await db.query('select id from esports_studio.events where $1::boolean or game=any($2::text[])',[managesAllGames(member.role),member.game_ids])).rows.map(row=>row.id);
  }
  async authorization(actor,eventId,newGame){return this.transaction(async db=>{
    const member=await this.access(db,actor,{eventId,newGame});
    return {role:member.role,gameIds:member.game_ids};
  });}
  async adminMembers(actor){return this.transaction(async db=>{
    const member=await this.access(db,actor);
    if(!managesAllGames(member.role))throw new StudioError('FORBIDDEN');
    return (await db.query('select user_id as id,role,event_ids as "eventIds",game_ids as "gameIds" from esports_studio.members order by created_at')).rows;
  });}
  async staffCount(actor){return this.transaction(async db=>{
    const member=await this.access(db,actor);
    if(!managesAllGames(member.role))throw new StudioError('FORBIDDEN');
    return (await db.query('select count(*)::int as total from esports_studio.members')).rows[0].total;
  });}
  /** @param {string} actor @param {string|null} before */
  async memberAccessHistory(actor,before=null){return this.transaction(async db=>{
    const member=await this.access(db,actor);
    if(!managesAllGames(member.role))throw new StudioError('FORBIDDEN');
    return (await db.query(`select id::text, actor_id as "actorId", target_id as "targetId",
      before_role as "beforeRole", after_role as "afterRole", before_games as "beforeGames", after_games as "afterGames",
      before_events as "beforeEvents", after_events as "afterEvents", changed_at as "changedAt"
      from esports_studio.member_access_history where ($1::bigint is null or id<$1)
      order by id desc limit 26`,[before])).rows;
  });}
  async overview(actor){return this.transaction(async db=>{
    const member=await this.access(db,actor),ids=await this.visibleEventIds(db,member);
    const counts=(await db.query(`select count(*)::int total,
      count(*) filter(where draft->>'status'='upcoming')::int upcoming,
      count(*) filter(where draft->>'status'='ongoing')::int ongoing,
      count(*) filter(where draft->>'status'='completed')::int completed,
      count(*) filter(where published is not null)::int published
      from esports_studio.events e where id=any($1::text[])
      and not exists(select 1 from esports_studio.event_trash t where t.id=e.id)`,[ids])).rows[0];
    const recent=(await db.query(`select id,game,draft->'event'->>'name' name,draft->>'status' status,updated_at as "updatedAt"
      from esports_studio.events e where id=any($1::text[])
      and not exists(select 1 from esports_studio.event_trash t where t.id=e.id)
      order by updated_at desc,id limit 4`,[ids])).rows;
    const staff=managesAllGames(member.role)?Number((await db.query('select count(*) n from esports_studio.members')).rows[0].n):null;
    const created=(await db.query('select min(h.created_at) as at from esports_studio.events e join esports_studio.history h on h.event_id=e.id where e.id=any($1::text[]) and not exists(select 1 from esports_studio.event_trash t where t.id=e.id) group by e.id',[ids])).rows.map(row=>new Date(row.at).toISOString());
    return {counts,recent,staff,created};
  });}
  async read(actor,{omitSharedArchives=false}={}){return this.transaction(async db=>{
    const member=await this.access(db,actor);
    if(!canOpenEsports(member.role))throw new StudioError('FORBIDDEN');
    const eventIds=await this.visibleEventIds(db,member);
    const sharedFilter=omitSharedArchives?"and not exists(select 1 from esports_events.events shared where shared.id=e.id)":"";
    const rows=(await db.query(`select e.id,e.revision,e.draft,e.published,e.published_at as "publishedAt",e.updated_at as "updatedAt"
      from esports_studio.events e where not exists(select 1 from esports_studio.event_trash t where t.id=e.id)
      and e.id=any($1::text[]) ${sharedFilter} order by e.updated_at desc`,[eventIds])).rows;
    for(const row of rows)row.history=(await db.query('select revision,action,note,created_at as at from esports_studio.history where event_id=$1 order by revision desc limit 30',[row.id])).rows;
    const members=member.role==='owner'?(await db.query('select user_id as id,role,event_ids as "eventIds",game_ids as "gameIds" from esports_studio.members order by created_at')).rows:[];
    const deleted=member.role==='owner'?(await db.query("select e.id,e.game,e.revision,e.draft->'event'->>'name' as name,t.deleted_at as at from esports_studio.events e join esports_studio.event_trash t on t.id=e.id where not exists(select 1 from esports_studio.event_purges p where p.id=t.id) order by t.deleted_at desc")).rows:[];return {role:member.role,gameIds:member.game_ids,eventIds,records:rows,members,deleted,deletedIds:member.role==='owner'?(await db.query('select id from esports_studio.event_trash')).rows.map(row=>row.id):[]};
  });}
  async versions(actor){return this.transaction(async db=>{
    const member=await this.access(db,actor);
    const eventIds=await this.visibleEventIds(db,member);
    return {role:member.role,versions:(await db.query("select id,revision,published_at as \"publishedAt\" from esports_studio.events where not exists(select 1 from esports_studio.event_trash t where t.id=esports_studio.events.id) and ($1::boolean or id=any($2::text[]))",[managesAllGames(member.role),eventIds])).rows};
  });}
  async directory(actor){return this.transaction(async db=>{
    const member=await this.access(db,actor);
    if(!canOpenEsports(member.role))throw new StudioError('FORBIDDEN');
    const eventIds=await this.visibleEventIds(db,member);
    const {rows}=await db.query(`select e.id,e.published_at is not null as published,e.updated_at as "updatedAt",
      draft->>'status' as status,(draft->'event') - '{archive,checkpoint,podium,awards,teamAwards,honoraryAwards,news,trailers}'::text[] ||
      jsonb_build_object('organizers',coalesce(draft#>'{event,organizers}',draft#>'{event,archive,organizers}','[]'::jsonb)) as event,
      (select action from esports_studio.history where event_id=e.id order by revision desc limit 1) as action,
      (select min(h.created_at) from esports_studio.history h where h.event_id=e.id) as "createdAt"
      from esports_studio.events e where e.id=any($1::text[]) and not exists(select 1 from esports_studio.event_trash t where t.id=e.id)`,[eventIds]);
    const deletedIds=(await db.query('select id from esports_studio.event_trash')).rows.map(row=>row.id);
    return {role:member.role,gameIds:member.game_ids,eventIds,deletedIds,rows};
  });}
  async deletedEvents(actor, includeShared = false){return this.transaction(async db=>{
    const member=await this.access(db,actor);
    if(member.role!=='owner')throw new StudioError('FORBIDDEN');
    const legacy=`select e.id,e.game,e.revision,e.draft#>>'{event,name}' as name,t.deleted_at as at,false as shared
      from esports_studio.events e join esports_studio.event_trash t on t.id=e.id
      where not exists(select 1 from esports_studio.event_purges p where p.id=t.id)`;
    return (await db.query(includeShared ? `${legacy}
      and not exists(select 1 from esports_events.events shared where shared.id=e.id)
      union all select e.id,e.game,e.draft_revision,r.document->>'name',e.deleted_at,true
      from esports_events.events e join esports_events.event_revisions r on (r.event_id,r.revision)=(e.id,e.draft_revision)
      where e.deleted_at is not null order by at desc,id` : `${legacy} order by at desc,id`)).rows;
  });}
  async record(actor,id,newGame){return this.transaction(async db=>{
    await this.access(db,actor,{eventId:id,newGame});
    const row=(await db.query('select id,revision,draft,published,published_at as "publishedAt",updated_at as "updatedAt" from esports_studio.events where id=$1 and not exists(select 1 from esports_studio.event_trash t where t.id=esports_studio.events.id)',[id])).rows[0];
    if(row)row.history=(await db.query('select revision,action,note,created_at as at from esports_studio.history where event_id=$1 order by revision desc limit 30',[id])).rows;
    return row??null;
  });}
  /** @param {string} actor @param {string} id @param {string} game @param {number | null} [before] */
  async archivedHistory(actor,id,game,before=null){return this.transaction(async db=>{
    await this.access(db,actor,{eventId:id,newGame:game});
    return (await db.query(`select revision as id,created_at as at,action,note from esports_studio.history
      where event_id=$1 and ($2::integer is null or revision<$2) order by revision desc limit 21`,[id,before])).rows;
  });}
  async write(actor,id,expected,document,action){return this.transaction(async db=>{
    await db.query('select pg_advisory_xact_lock(hashtext($1))',['esports-studio-event:'+id]);
    const member=await this.access(db,actor,{eventId:id,newGame:document.event.game,lockMembership:true});
    if(process.env.INFIRALS_LOCAL_ESPORTS_PILOTS_READY==='true' &&
      (await db.query('select 1 from esports_events.events where id=$1',[id])).rowCount)throw new StudioError('CONFLICT');
    if(action!=='save'&&!canPublishEsports(member.role))throw new StudioError('FORBIDDEN');
    const current=(await db.query('select revision,game,exists(select 1 from esports_studio.event_trash t where t.id=esports_studio.events.id) as deleted_at from esports_studio.events where id=$1 for update',[id])).rows[0];
    if(!current&&(await db.query('select 1 from esports_studio.event_trash where id=$1',[id])).rowCount)throw new StudioError('DELETED');
    if(current?.deleted_at)throw new StudioError('DELETED');
    if(action==='save'&&current){
      const same=(await db.query('select draft=$2::jsonb as same from esports_studio.events where id=$1',[id,JSON.stringify(document)])).rows[0].same;
      if(same){const record=(await db.query('select id,revision,draft,published,published_at as "publishedAt",updated_at as "updatedAt" from esports_studio.events where id=$1',[id])).rows[0];record.history=(await db.query('select revision,action,note,created_at as at from esports_studio.history where event_id=$1 order by revision desc limit 30',[id])).rows;return {revision:record.revision,record};}
    }
    if(!current&&!canManageEvent(member,id,document.event.game))throw new StudioError('FORBIDDEN');
    if((current?.revision??0)!==expected)throw new StudioError('CONFLICT');
    if(current&&current.game!==document.event.game)throw new StudioError('INVALID');
    const publish=action!=='save';
    if(current)await db.query('update esports_studio.events set revision=revision+1,draft=$2,published=case when $3 then $2 else published end,published_at=case when $3 then now() else published_at end,updated_at=now(),updated_by=$4 where id=$1',[id,JSON.stringify(document),publish,actor]);
    else await db.query('insert into esports_studio.events(id,game,draft,published,published_at,updated_by) values($1,$2,$3,case when $4 then $3::jsonb else null end,case when $4 then now() else null end,$5)',[id,document.event.game,JSON.stringify(document),publish,actor]);
    await db.query('insert into esports_studio.history(event_id,revision,actor_id,action,note,document) values($1,$2,$3,$4,$5,$6)',[id,expected+1,actor,action,document.note,JSON.stringify(document)]);
    const record=(await db.query('select id,revision,draft,published,published_at as "publishedAt",updated_at as "updatedAt" from esports_studio.events where id=$1',[id])).rows[0];
    record.history=(await db.query('select revision,action,note,created_at as at from esports_studio.history where event_id=$1 order by revision desc limit 30',[id])).rows;
    return {revision:expected+1,record};
  },true);}
  async grant(actor,target,role,gameIds=[],expected){return this.transaction(async db=>{
    // A global lock prevents concurrent owner removals from leaving no owner.
    await db.query("select pg_advisory_xact_lock(hashtext('esports-studio-members'))");
    const member=await this.access(db,actor,{lockMembership:true});
    if(!canManageAccess(member.role))throw new StudioError('FORBIDDEN');
    if(role!=='revoke'&&(!studioRoles.includes(role)||role==='owner'||!Array.isArray(gameIds)||gameIds.some(game=>!studioGameIds.includes(game))||role==='game_editor'&&!gameIds.length))throw new StudioError('INVALID_ROLE');
    if((await db.query('select 1 from esports_studio.owner_accounts where user_id=$1',[target])).rowCount)throw new StudioError('PROTECTED_OWNER');
    if(actor===target)throw new StudioError('SELF_ACCESS');
    if(expected){
      const current=(await db.query('select role,game_ids,event_ids from esports_studio.members where user_id=$1 for update',[target])).rows[0];
      const scope=(values)=>JSON.stringify([...new Set(values)].sort());
      if(expected.role!==(current?.role??'member')||scope(expected.gameIds)!==scope(current?.game_ids??[])||
        scope(expected.eventIds)!==scope(current?.event_ids??[]))throw new StudioError('STALE_ACCESS');
    }
    await db.query("select set_config('esports_studio.access_actor',$1,true)",[actor]);
    if(role==='article_editor'){await db.query("select article_room.link_author_account($1,$2,null,'grant')",[actor,target]);return;}
    if(role==='revoke')await db.query('delete from esports_studio.members where user_id=$1',[target]);
    else await db.query("insert into esports_studio.members(user_id,role,event_ids,game_ids) values($1,$2,'{}',$3) on conflict(user_id) do update set role=excluded.role,event_ids=excluded.event_ids,game_ids=excluded.game_ids",[target,role,role==='game_editor'?gameIds:[]]);
  });}
  async trashEvent(actor,id,expected,restore=false){return this.transaction(async db=>{
    await db.query('select pg_advisory_xact_lock(hashtext($1))',['esports-studio-event:'+id]);
    const member=await this.access(db,actor,{lockMembership:true});if(member.role!=='owner')throw new StudioError('FORBIDDEN');
    const trash=(await db.query("select exists(select 1 from esports_studio.event_purges p where p.id=esports_studio.event_trash.id) as purged_at,deleted_at<=clock_timestamp()-interval '28 days' as expired from esports_studio.event_trash where id=$1 for update",[id])).rows[0];
    if(restore&&(trash?.purged_at||trash?.expired))throw new StudioError('EXPIRED');
    const current=(await db.query('select revision,exists(select 1 from esports_studio.event_trash t where t.id=esports_studio.events.id) as deleted_at from esports_studio.events where id=$1 for update',[id])).rows[0];
    if(!current)throw new StudioError('INVALID');if(current.revision!==expected)throw new StudioError('CONFLICT');
    if(Boolean(current.deleted_at)===!restore)return {ok:true};
    if(restore)await db.query('delete from esports_studio.event_trash where id=$1',[id]);else await db.query('insert into esports_studio.event_trash(id,deleted_by) values($1,$2)',[id,actor]);
    await db.query('update esports_studio.events set revision=revision+1,updated_at=now(),updated_by=$2 where id=$1',[id,actor]);
    await db.query("insert into esports_studio.history(event_id,revision,actor_id,action,note,document) select id,revision,$2,'save',$3,draft from esports_studio.events where id=$1",[id,actor,restore?'Event restored from deleted events.':'Event moved to deleted events.']);
    return {ok:true};
  },true);}
  async forceDeleteEvent(actor,id,expected){return this.transaction(async db=>{const member=await this.access(db,actor,{lockMembership:true});if(member.role!=='owner')throw new StudioError('FORBIDDEN');const result=await db.query('select esports_studio.force_delete_event($1,$2,$3) count',[actor,id,expected]);return {ok:result.rows[0].count===1};},true);}
  async newsroom(actor){return this.transaction(async db=>{const member=await this.access(db,actor);if(!canManageCollection(member))throw new StudioError('FORBIDDEN');const row=(await db.query("select revision,document from esports_studio.newsroom where id='main'")).rows[0];return {...row,document:scopedDocument(member,row.document,'posts')};});}
  async writeNewsroom(actor,expected,document){return this.transaction(async db=>{
    const member=await this.access(db,actor,{lockMembership:true});if(!canManageCollection(member))throw new StudioError('FORBIDDEN');
    const current=(await db.query("select revision,document,document=$1::jsonb as same from esports_studio.newsroom where id='main' for update",[JSON.stringify(document)])).rows[0];
    document=mergeScopedDocument(member,current.document,document,'posts');if(!document)throw new StudioError('FORBIDDEN');
    if(!canDeleteContent(member.role)&&(removedContent(current.document,document,'posts')||removedContent(current.document,document,'categories')))throw new StudioError('FORBIDDEN');
    if(current.same)return {revision:current.revision,document:scopedDocument(member,current.document,'posts')};
    if(current.revision!==expected)throw new StudioError('CONFLICT');
    const known=(await db.query('select e.id,e.game,exists(select 1 from esports_studio.event_trash t where t.id=e.id) as deleted_at from esports_studio.events e')).rows;
    for(const post of document.posts)for(const content of [post.draft,post.published].filter(Boolean))if(content.eventId&&!known.some(event=>event.id===content.eventId&&event.game===content.game&&(!event.deleted_at||current.document.posts.some(before=>before.id===post.id&&[before.draft,before.published].filter(Boolean).some(old=>old.eventId===content.eventId&&old.game===content.game)))))throw new StudioError('INVALID_EVENT');
    const now=new Date().toISOString();
    // Publication times are server-owned; unchanged published content keeps its time.
    const stable=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
    for(const post of document.posts){const before=current.document.posts.find(p=>p.id===post.id);post.updatedAt=before&&stable(before.draft)===stable(post.draft)?before.updatedAt:now;post.publishedAt=post.published?(before?.published&&stable(before.published)===stable(post.published)?before.publishedAt:now):null;}
    const row=(await db.query("update esports_studio.newsroom set revision=revision+1,document=$1,updated_at=now(),updated_by=$2 where id='main' returning revision,document",[JSON.stringify(document),actor])).rows[0];
    await db.query('insert into esports_studio.newsroom_history(revision,document,actor_id) values($1,$2,$3)',[row.revision,JSON.stringify(document),actor]);return {...row,document:scopedDocument(member,row.document,'posts')};
  },true);}
  async rankings(actor){return this.transaction(async db=>{const member=await this.access(db,actor);if(!canManageCollection(member))throw new StudioError('FORBIDDEN');const row=(await db.query("select revision,document from esports_studio.rankings where id='main'")).rows[0];return {...row,document:scopedDocument(member,row.document,'boards')};});}
  async writeRankings(actor,expected,document){return this.transaction(async db=>{
   const member=await this.access(db,actor,{lockMembership:true});if(!canManageCollection(member))throw new StudioError('FORBIDDEN');
   const current=(await db.query("select revision,document,document=$1::jsonb same from esports_studio.rankings where id='main' for update",[JSON.stringify(document)])).rows[0];
   document=mergeScopedDocument(member,current.document,document,'boards');if(!document)throw new StudioError('FORBIDDEN');
   if(!canDeleteContent(member.role)&&removedContent(current.document,document,'boards'))throw new StudioError('FORBIDDEN');
   if(current.same)return {revision:current.revision,document:current.document};if(current.revision!==expected)throw new StudioError('CONFLICT');
   const stable=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
   for(const record of document.boards){const before=current.document.boards.find(b=>b.id===record.id);record.publishedAt=record.published?(before?.published&&stable(before.published)===stable(record.published)?before.publishedAt:new Date().toISOString()):null;}
   const row=(await db.query("update esports_studio.rankings set revision=revision+1,document=$1,updated_at=now(),updated_by=$2 where id='main' returning revision,document",[JSON.stringify(document),actor])).rows[0];
   await db.query('insert into esports_studio.rankings_history(revision,document,actor_id) values($1,$2,$3)',[row.revision,JSON.stringify(document),actor]);return {...row,document:scopedDocument(member,row.document,'boards')};
  },true);}
  async publicSnapshot(listing = false){
    const key = listing ? this.key + ':listing' : this.key;
    return versionedSnapshot(publicSnapshots,key,version=>this.transaction(async db=>
      (await db.query(`with payload as materialized (
select jsonb_build_object(
    'catalog',(select coalesce(jsonb_agg(
      case when not $2::boolean then c.event
        else (c.event-'archive'-'checkpoint') || jsonb_build_object(
          'organizers',coalesce(c.event#>'{archive,organizers}',c.event->'organizers'),
          'checkpoint',(c.event->'checkpoint')-'matches'-'pastDays'-'broadcasts'-'qualificationStages',
          'archive',jsonb_build_object('teams',coalesce((select jsonb_agg(jsonb_build_object('id',team->'id','logoSrc',team->'logoSrc'))
            from jsonb_array_elements(coalesce(c.event#>'{archive,teams}','[]'::jsonb)) team where team->>'logoSrc' is not null),'[]'::jsonb))
        ) end order by c.id),'[]'::jsonb) from esports_studio.catalog c where not exists(select 1 from esports_studio.event_trash t where t.id=c.id)),
    'published',(select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'published',e.published,'publishedAt',e.published_at) order by e.published_at desc),'[]'::jsonb) from esports_studio.events e where e.published is not null and not exists(select 1 from esports_studio.event_trash t where t.id=e.id)),
    'rankings',(select coalesce(jsonb_agg(item->'published'),'[]'::jsonb) from esports_studio.rankings r cross join lateral jsonb_array_elements(r.document->'boards') item where item->'published'<>'null'::jsonb),
    'newsroom',(select jsonb_set(document,'{posts}',(select coalesce(jsonb_agg(post-'draft'),'[]'::jsonb) from jsonb_array_elements(document->'posts') post)) from esports_studio.newsroom where id='main'),
    'deleted',(select coalesce(jsonb_agg(id),'[]'::jsonb) from esports_studio.event_trash)
  ) as snapshot
      ) select md5(snapshot::text) as version,case when md5(snapshot::text)=$1::text then null else snapshot end as snapshot from payload`,[version,listing])).rows[0]));
  }
  async publicEvent(id){
    return this.transaction(async db=>(await db.query(`select
      (select c.event from esports_studio.catalog c where (c.id=$1 or c.event->>'slug'=$1)
        and not exists(select 1 from esports_studio.event_trash t where t.id=c.id)
        order by (c.id=$1) desc limit 1) as catalog,
      (select jsonb_build_object('id', id, 'published', published, 'publishedAt', published_at)
        from esports_studio.events where id=$1 and published is not null
        and not exists(select 1 from esports_studio.event_trash t where t.id=$1)) as published,
      exists(select 1 from esports_studio.event_trash where id=$1) as deleted`,[id])).rows[0]);
  }
  async publicRankingNavigation(){
    return versionedSnapshot(publicSnapshots,this.key+':rankings:navigation',version=>this.transaction(async db=>
      (await db.query(`with payload as materialized (
        select coalesce(jsonb_agg(jsonb_set(board, '{rows}', jsonb_build_array(board #> '{rows,0}')) order by board->>'id'), '[]'::jsonb) as snapshot
        from esports_studio.rankings r
        cross join lateral jsonb_array_elements(r.document->'boards') item
        cross join lateral (select item->'published' as board) published
        where jsonb_array_length(board->'rows') > 0
      ) select md5(snapshot::text) as version,case when md5(snapshot::text)=$1::text then null else snapshot end as snapshot from payload`,[version])).rows[0]));
  }
  async publicLiveSnapshot(game){
    if(!['bgmi','pubgm','ffmax'].includes(game))throw new StudioError('INVALID');
    return versionedSnapshot(publicSnapshots,this.key+':live:'+game,version=>this.transaction(async db=>
      (await db.query(`with payload as materialized (
        select coalesce(jsonb_agg(jsonb_build_object('id',e.id,'published',e.published,'publishedAt',e.published_at) order by e.id),'[]'::jsonb) as snapshot
        from esports_studio.events e where e.game=$1 and e.published is not null
        and not exists(select 1 from esports_studio.event_trash t where t.id=e.id)
      ) select md5(snapshot::text) as version,case when md5(snapshot::text)=$2::text then null else snapshot end as snapshot from payload`,[game,version])).rows[0]));
  }
  async publicNewsroom(){return this.transaction(async db=>(await db.query("select document from esports_studio.newsroom where id='main'")).rows[0]?.document);}
  async deletedEventIds(){return this.transaction(async db=>(await db.query('select id from esports_studio.event_trash')).rows.map(row=>row.id));}
  async catalog(){return this.transaction(async db=>(await db.query("select c.event from esports_studio.catalog c where not (c.event ? 'scheduled') and not exists(select 1 from esports_studio.event_trash t where t.id=c.id) order by c.id")).rows.map(r=>r.event));}
  async scheduledCatalog(){return this.transaction(async db=>(await db.query("select c.event->'scheduled' as schedule from esports_studio.catalog c where c.event ? 'scheduled' and not exists(select 1 from esports_studio.event_trash t where t.id=c.id) order by c.id")).rows.map(row=>row.schedule));}
  async ongoingCatalog(){return this.transaction(async db=>(await db.query("select c.event-'scheduled' as event from esports_studio.catalog c where c.event ? 'scheduled' and c.event ? 'checkpoint' and not exists(select 1 from esports_studio.event_trash t where t.id=c.id) order by c.id")).rows.map(row=>row.event));}
  async posterLogos(){return this.transaction(async db=>(await db.query("select id,draft#>>'{event,logoSrc}' as src,draft#>'{event,logoVariants}' as variants from esports_studio.events where id=any($1::text[])",[['bmsd-2026','pmgo-2026-s2']])).rows);}
  async published(){return this.transaction(async db=>(await db.query('select id,published,published_at as "publishedAt" from esports_studio.events where published is not null and not exists(select 1 from esports_studio.event_trash t where t.id=esports_studio.events.id) order by published_at desc')).rows);}
  async revision(actor,id,revision){return this.transaction(async db=>{
    await this.access(db,actor,{eventId:id});
    return (await db.query('select document from esports_studio.history where event_id=$1 and revision=$2',[id,revision])).rows[0]?.document??null;
  });}
  async close(){pools.delete(this.key);await this.pool.end();}
}
