import {gameRankNames,gameUsesRank,gameRankSystem} from './game-rank-system.mjs';

// Only database catalog metadata supplies the ladder, never a client rank/name.
// Repair older catalog entries in the same transaction as the library save.
export async function syncCatalogRanks(db,gameIds) {
  const {rows}=await db.query('select game_id,title,category,ranks,metadata from member_profile.catalog where game_id=any($1::text[]) order by game_id for update',[gameIds]);
  for(const row of rows) {
    const game={...row.metadata,id:row.game_id,name:row.title,category:row.category};
    if(!gameUsesRank(game))continue;
    const names=gameRankNames(game);
    const system=gameRankSystem(game);
    if(['pubg-mobile','cod-mobile','free-fire'].includes(system)&&row.metadata?.rankSystem!==system)await db.query("update member_profile.catalog set metadata=coalesce(metadata,'{}'::jsonb)||jsonb_build_object('rankSystem',$2::text,'ranked',true,'mobile',true) where game_id=$1",[row.game_id,system]);
    const merged=[...new Set([...names,...(row.ranks??[])])];
    if(JSON.stringify(merged)!==JSON.stringify(row.ranks))await db.query('update member_profile.catalog set ranks=$2::text[] where game_id=$1',[row.game_id,merged]);
  }
}
