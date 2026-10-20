import ladders from '../../content/profile-rank-ladders.json' with {type:'json'};
// Resolve imported and manually discovered copies of the same game consistently.
export function gameRankSystem(game) {
  const appid = /\/app\/(\d+)(?:\/|$)/.exec(game.storeUrl ?? '')?.[1] ?? /^steam-(\d+)(?:-|$)/.exec(game.id ?? '')?.[1];
  const name = (game.name ?? '').replace(/[™®©]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (/^(battlegrounds mobile india|bgmi|pubg mobile|pubgm)$/.test(name)||['mobile-bgmi','mobile-pubg-mobile'].includes(game.id))return 'pubg-mobile';
  if (/^(call of duty mobile|codm)$/.test(name)||game.id==='mobile-cod-mobile')return 'cod-mobile';
  if (/^(garena )?free fire( max)?$/.test(name)||['mobile-free-fire','mobile-free-fire-max'].includes(game.id))return 'free-fire';
  if (appid === '578080' || /^(pubg|pubg battlegrounds|playerunknown s battlegrounds)$/.test(name)) return 'pubg';
  if (appid === '1938090' || /^(call of duty|call of duty (warzone|black ops [67]|modern warfare (ii|iii|2|3)))$/.test(name)) return 'cod';
  if (appid === '359550' || game.id === 'rainbow-six' || /^(tom clancy s )?rainbow six siege( x)?$/.test(name)) return 'rainbow';
  if (game.id === 'halo') return 'halo';
  if (game.id === 'the-finals') return 'finals';
  return ({valorant:'valorant',cs2:'cs2',apex:'apex',overwatch:'overwatch',destiny:'destiny',dota:'dota'})[game.id] ?? game.rankSystem;
}

/** @returns {string[]} */
export function gameRankNames(game) {
  return ladders[gameRankSystem(game)] ?? ladders.generic;
}

/** Only supported competitive games use peak rank; genre alone is not ownership proof. */
export function gameUsesRank(game) { return game.category==='FPS'||['pubg-mobile','cod-mobile','free-fire'].includes(gameRankSystem(game)); }

/** Explicit saved progress takes priority over the catalog default. */
export function recordUsesRank(record, game) {
  if (record.rank?.trim()) return true;
  if (record.completion != null) return false;
  return gameUsesRank(game);
}
