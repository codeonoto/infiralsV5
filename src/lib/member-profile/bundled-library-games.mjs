import discovery from '../../content/profile-discovery-catalog.json' with {type:'json'};
import {mobileGames} from './mobile-games.mjs';
import {gameRankNames,gameUsesRank} from './game-rank-system.mjs';

// The instant picker uses these same trusted server-owned snapshots.
const bundledGames=new Map();
for(const game of [...Object.values(discovery.snapshots).flatMap(snapshot=>snapshot.games),...mobileGames]) {
  if(!bundledGames.has(game.id))bundledGames.set(game.id,game);
}

/** Register only missing, known bundled games in the library save transaction. */
export async function registerBundledLibraryGames(db,gameIds) {
  const ids=[...new Set(gameIds)];
  if(!ids.length)return;
  const {rows}=await db.query('select game_id from member_profile.catalog where game_id=any($1::text[])',[ids]);
  const existing=new Set(rows.map(row=>row.game_id));
  const missing=ids.filter(id=>!existing.has(id)).map(id=>bundledGames.get(id)).filter(Boolean);
  if(!missing.length)return;
  const records=missing.map(game=>({game_id:game.id,provider:game.provider,title:game.name.slice(0,160),
    category:game.category,ranks:gameUsesRank(game)?gameRankNames(game):[],metadata:game}));
  await db.query(`insert into member_profile.catalog(game_id,provider,title,category,ranks,metadata)
    select game_id,provider,title,category,ranks,metadata from jsonb_to_recordset($1::jsonb)
      as games(game_id text,provider text,title text,category text,ranks text[],metadata jsonb)
    order by game_id on conflict(game_id) do nothing`,[JSON.stringify(records)]);
}
