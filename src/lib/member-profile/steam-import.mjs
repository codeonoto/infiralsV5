import {randomUUID} from 'node:crypto';
import {ProfileError,json} from './errors.mjs';
import {inputHash} from './repository.mjs';
import {gameNameKey,hasLibraryGame} from './game-catalog.mjs';
import * as v from './validation.mjs';
import {gameRankNames} from './game-rank-system.mjs';

export async function steamIdentity(r,db,subject) {
  await r.member(db);
  const value=(await db.query(`select p.identity_url as url,p.identity_label as label,c.data as profile from member_profile.proofs p
    join member_profile.content c on c.owner_id=p.owner_id where p.owner_id=$1 and p.provider='steam' and p.revoked_at is null and p.verified_at is not null for share of p,c`,[subject])).rows[0];
  const steamid=/^https:\/\/steamcommunity\.com\/profiles\/(\d{17})\/?$/.exec(value?.url??'')?.[1];
  if(!steamid||!value.profile?.gamingLinks?.some(link=>link.provider==='steam'&&link.url===value.url&&link.handle===value.label))throw new ProfileError('STEAM_NOT_CONNECTED');
  return steamid;
}
export async function steamImportRequest(api,request,path,subject) {
  const r=api.repository,input=await v.body(request,4096);
  const refreshing=path==='steam-import/refresh';
  if(path==='steam-import/preview')v.keys(input,Object.hasOwn(input,'appids')?['appids']:[]);
  else v.keys(input,['appids','expectedRevision','requestKey']);
  let appids,key,hash;
  if(path==='steam-import/preview'&&Object.hasOwn(input,'appids')) {
    if(!Array.isArray(input.appids)||input.appids.length!==1||!Number.isSafeInteger(input.appids[0])||input.appids[0]<1||input.appids[0]>4294967295)v.invalid();
    appids=[...input.appids];
  }
  if(path==='steam-import/commit'||refreshing) {
    if(!Array.isArray(input.appids)||(!refreshing&&input.appids.length<1)||input.appids.length>10||new Set(input.appids).size!==input.appids.length||input.appids.some(id=>!Number.isSafeInteger(id)||id<1||id>4294967295))v.invalid();
    if(refreshing&&input.appids.length)v.invalid();
    appids=[...input.appids].sort((a,b)=>a-b);key=v.uuid(input.requestKey);v.revision(input.expectedRevision);
    hash=inputHash([refreshing?'steam-refresh':'steam-import',appids,input.expectedRevision]);
    const replay=await r.apiReceipt(subject,key,'save_library',hash);
    if(replay) return json(await r.transaction(subject,'service_role',async db=>{await steamIdentity(r,db,subject);return r.snapshot(db,subject);}));
  }
  const steamid=await r.transaction(subject,'service_role',db=>steamIdentity(r,db,subject));
  if(!api.configuration.steamLibrary)throw new ProfileError('STEAM_NOT_CONFIGURED');
  await r.admit(subject,key??randomUUID());
  let result;
  if(refreshing) {
    const snapshot=await r.transaction(subject,'service_role',db=>r.snapshot(db,subject));
    if(snapshot.libraryRevision!==input.expectedRevision)throw new ProfileError('REVISION_CONFLICT');
    const available=await api.configuration.steamLibrary.load(steamid,null,true);
    const matching=available.games.filter(item=>snapshot.library.some(record=>record.game?.storeUrl===item.game.storeUrl||record.gameId===item.game.id||record.gameId===item.game.legacyGameId));
    const ids=matching.map(item=>item.appid);result={games:[]};
    for(let i=0;i<ids.length;i+=10)result.games.push(...(await api.configuration.steamLibrary.load(steamid,ids.slice(i,i+10))).games);
  } else result=await api.configuration.steamLibrary.load(steamid,appids??null);
  if(path==='steam-import/preview') {
    if(appids)return json(result);
    const owner=await r.transaction(subject,'service_role',db=>r.snapshot(db,subject));
    return json({...result,games:result.games.filter(item=>!hasLibraryGame(item.game,owner.library))});
  }
  const owner=await r.transaction(subject,'service_role',db=>r.snapshot(db,subject));
  if(!owner.exists)throw new ProfileError('PROFILE_REQUIRED');
  if(owner.libraryRevision!==input.expectedRevision)throw new ProfileError('REVISION_CONFLICT');
  const records=owner.library.map(({id,gameId,provider,gamertag,status,hours,completion,rank,favorite,libraryGroup,platform})=>({id,gameId,provider,gamertag,...(libraryGroup?{libraryGroup}:{}),...(platform?{platform}:{}),mode:'manual',status,hours,completion,rank,favorite}));
  for(const imported of result.games) {
    const existing=owner.library.find(record=>record.gameId===imported.game.id||record.gameId===imported.game.legacyGameId||record.game?.storeUrl===imported.game.storeUrl||gameNameKey(record.game?.name??'')===gameNameKey(imported.game.name));
    const index=existing?records.findIndex(record=>record.id===existing.id):-1;
    const next={id:existing?.id??randomUUID(),gameId:imported.game.id,provider:'steam',gamertag:imported.game.category==='FPS'?owner.username:'',mode:'manual',status:existing?.status??'Playing',hours:existing?Math.max(existing.hours??0,imported.hours??0):imported.hours,completion:existing?.completion==null?imported.completion:Math.max(existing.completion,imported.completion??0),rank:existing?.rank??'',favorite:existing?.favorite??false,...(existing?.libraryGroup?{libraryGroup:existing.libraryGroup}:{}),...(existing?.platform?{platform:existing.platform}:{})};
    if(refreshing&&existing) {
      next.gameId=existing.gameId;next.provider=existing.provider;next.gamertag=existing.gamertag;next.rank=existing.rank;
      next.hours=Math.max(existing.hours??0,imported.hours??0);
      next.completion=existing.completion===null?imported.completion:Math.max(existing.completion,imported.completion??0);
      imported.game={...imported.game,...existing.game,id:existing.gameId};
    }
    if(index<0)records.push(next);else records[index]=next;
  }
  if(records.length>200)throw new ProfileError('LIBRARY_FULL');
  await r.transaction(subject,'service_role',async db=>{
    if(await steamIdentity(r,db,subject)!==steamid)throw new ProfileError('STEAM_NOT_CONNECTED');
    for(const {game} of result.games)await db.query(`insert into member_profile.catalog(game_id,provider,title,category,ranks,metadata) values($1,'steam',$2,$3,$4,$5)
      on conflict(game_id) do update set metadata=excluded.metadata`,[game.id,game.name,game.category,game.category==='FPS'?gameRankNames(game):[],JSON.stringify(game)]);
  });
  const saved=await r.mutation(subject,'save_library',[JSON.stringify(v.library(records)),input.expectedRevision,key],key,async db=>{
    if(await steamIdentity(r,db,subject)!==steamid)throw new ProfileError('STEAM_NOT_CONNECTED');
    for(const game of result.games)await db.query(`insert into member_profile.steam_imports(owner_id,game_id,steam_id,hours,completion,unlocked,total,completion_status)
      values($1,$2,$3,$4,$5,$6,$7,$8) on conflict(owner_id,game_id) do update set steam_id=excluded.steam_id,hours=excluded.hours,completion=excluded.completion,unlocked=excluded.unlocked,total=excluded.total,completion_status=excluded.completion_status,imported_at=now()`,
      [subject,game.game.id,steamid,game.hours,game.completion,game.unlocked,game.total,game.completionStatus]);
    return r.snapshot(db,subject);
  },hash);
  return json(saved);
}
