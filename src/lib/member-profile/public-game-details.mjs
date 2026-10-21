import {withCurrentGameIcon} from './current-game-icons.mjs';
import {gameRankSystem} from './game-rank-system.mjs';
import {isMobileGame} from './mobile-games.mjs';

function publicImage(value) {
  if(typeof value!=='string'||value.length>2048)return undefined;
  if(/^\/assets\/[a-zA-Z0-9_./%-]+$/.test(value)&&!value.includes('..'))return value;
  try { const url=new URL(value);
    if(url.protocol!=='https:'||url.username||url.password)return undefined;
    return ['media.rawg.io','cdn2.steamgriddb.com','cdn.steamgriddb.com','cdn.cloudflare.steamstatic.com','cdn.akamai.steamstatic.com','shared.akamai.steamstatic.com','shared.fastly.steamstatic.com','steamcdn-a.akamaihd.net'].includes(url.hostname)?value:undefined;
  }catch{return undefined;}
}
/** Extend an already-authorized public projection with only requested game display fields. */
export async function withPublicGameDetails(db,value,owner) {
  if(!value||!owner)return value;
  const records=value.gameActivities?.available?value.gameActivities.records??[]:[];
  const ids=[...new Set([...value.favourites??[],...records].map(record=>record.gameId))];
  if(!ids.length)return value;
  const {rows}=await db.query(`select l.game_id as "gameId",l.rank,l.favorite,to_jsonb(l)->>'library_group' as "libraryGroup",to_jsonb(l)->>'platform' as platform,c.metadata from member_profile.library l join member_profile.catalog c on c.game_id=l.game_id where l.owner_id=$1 and l.game_id=any($2::text[])`,[owner,ids]);
  const details=new Map(rows.map(row=>[row.gameId,row]));
  const enrich=record=>{
    const row=details.get(record.gameId);if(!row)return record;
    const game=withCurrentGameIcon({...row.metadata,id:record.gameId,name:record.title,category:record.category});
    return {...record,favorite:row.favorite===true,rank:typeof row.rank==='string'?row.rank.slice(0,60):record.rank??'',
      icon:publicImage(game.icon),art:publicImage(game.art),rankSystem:gameRankSystem(game)??'',...(row.libraryGroup==="story"||row.libraryGroup==="fps"?{libraryGroup:row.libraryGroup}:{}),mobile:row.platform?row.platform==="mobile":isMobileGame(game),...(row.platform==="mobile"||row.platform==="pc"?{platformOverride:row.platform}:{}),
      categories:Array.isArray(game.categories)?game.categories.filter(item=>typeof item==='string').slice(0,20).map(item=>item.slice(0,60)):[]};
  };
  return {...value,favourites:(value.favourites??[]).map(enrich),...(value.gameActivities?{gameActivities:{...value.gameActivities,records:records.map(enrich)}}:{})};
}
