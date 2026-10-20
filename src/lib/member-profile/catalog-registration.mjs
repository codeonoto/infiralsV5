/** Reuse historical category-suffixed Steam IDs before registering new metadata.
 * Existing library/favorite references are never rewritten or deleted.
 */
export async function resolveCatalogIdentities(db,games){
  const appids=[...new Set(games.flatMap(game=>/^steam-(\d+)$/.exec(game.id)?.[1]??[]))];
  if(!appids.length)return games;
  const {rows}=await db.query(`select requested.appid,c.game_id
    from unnest($1::text[]) as requested(appid) join member_profile.catalog c
      on c.provider='steam' and (c.game_id='steam-'||requested.appid or c.game_id like 'steam-'||requested.appid||'-%')
    order by requested.appid,(c.game_id='steam-'||requested.appid) desc,
      (select count(*) from member_profile.library l where l.game_id=c.game_id) desc,c.game_id`,[appids]);
  const known=new Map();
  for(const row of rows)if(!known.has(row.appid))known.set(row.appid,row.game_id);
  return games.map(game=>{
    const appid=/^steam-(\d+)$/.exec(game.id)?.[1],id=known.get(appid);
    return id&&id!==game.id?{...game,id}:game;
  });
}
