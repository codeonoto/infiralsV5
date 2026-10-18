import {gameRankSystem} from './game-rank-system.mjs';
import overrides from '../../content/profile-game-icon-overrides.json' with {type:'json'};
import discovery from '../../content/profile-discovery-catalog.json' with {type:'json'};
import {normalizeGameEdition} from './game-provider.mjs';
import {normalizeGameCategories} from './game-categories.mjs';

const discoveryGames=Object.values(discovery.snapshots).flatMap(snapshot=>snapshot.games);
const nameKey=value=>value.replace(/[™®©'’]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function withCurrentGameIcon(game) {
  if(game.id==='mobile-minecraft-pocket'||/^minecraft:? pocket edition$/i.test(game.name?.trim()??''))return {...game,icon:'/assets/profile-design/games/minecraft-pocket-icon.jpg',mobile:true};
  game=normalizeGameEdition(game);
  const originalAppid=/\/app\/(\d+)(?:\/|$)/.exec(game.storeUrl??'')?.[1];
  const cached=discovery.icons[game.id]??discoveryGames.find(item=>originalAppid?item.storeUrl?.includes(`/app/${originalAppid}/`):nameKey(item.name)===nameKey(game.name));
  if(cached)game={...game,...(cached.icon?{icon:cached.icon}:{}),...(cached.description?{description:cached.description}:{}),...(cached.storeUrl?{storeUrl:cached.storeUrl}:{}),...(cached.rankSystem?{rankSystem:cached.rankSystem}:{}),...(cached.name?{name:cached.name}:{})};
  const appid=/\/app\/(\d+)(?:\/|$)/.exec(game.storeUrl??'')?.[1];
  const override=appid?overrides.find(item=>String(item.appid)===appid):overrides.find(item=>item.names.some(name=>nameKey(name)===nameKey(game.name)));
  game=normalizeGameCategories(game);
  const mobileSystem=gameRankSystem(game);
  if(['pubg-mobile','cod-mobile','free-fire'].includes(mobileSystem))game={...game,rankSystem:mobileSystem,ranked:true,mobile:true};
  if(!override)return game;
  // Tint only a declared transparent wordmark; opaque shortcut icons keep their colors.
  const current={...game};delete current.iconTone;
  return {...current,icon:override.icon,...(override.iconTone?{iconTone:override.iconTone}:{})};
}
