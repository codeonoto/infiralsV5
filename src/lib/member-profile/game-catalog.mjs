import {isMobileGame} from './mobile-games.mjs';
import {withCurrentGameIcon} from './current-game-icons.mjs';
import {normalizeGameEdition} from './game-provider.mjs';
import {categoryLabels,classifyCategories,providerCategories} from './game-categories.mjs';
// Provider-independent catalog metadata. Account ownership is never inferred here.
export function gameCategory(game) {
  const labels=categoryLabels([...(game.genres??[]).flatMap(item=>typeof item==='string'?[item]:[item.name??item.slug?.replaceAll('-',' ')]),...providerCategories(game.tags??[])]);
  const firstPerson=(game.tags??[]).some(item=>item.slug==='first-person');
  return classifyCategories(firstPerson&&labels.includes('Shooter')?[...labels,'FPS']:labels);
}
export function gameNameKey(name) { return name.replace(/[™®©]/g,'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim(); }
export function hasLibraryGame(game,records,knownGames=[]) {
  const appid=/\/app\/(\d+)(?:\/|$)/.exec(game.storeUrl??'')?.[1];
  const name=gameNameKey(game.name??'');
  return records.some(record=>{
    if(record.gameId===game.id||record.gameId===game.legacyGameId)return true;
    const saved=record.game??knownGames.find(known=>known.id===record.gameId);
    const savedAppid=/\/app\/(\d+)(?:\/|$)/.exec(saved?.storeUrl??'')?.[1]??/^steam-(\d+)(?:-|$)/.exec(record.gameId)?.[1];
    return Boolean((appid&&appid===savedAppid)||(name&&saved?.name&&name===gameNameKey(saved.name)));
  });
}
export function gameCategories(game) {
  return categoryLabels([game.category,...(game.categories??[]),...(game.genre??'').split(/\s*[·|]\s*/)]);
}
export function rawgGame(game,knownGames=[]) {
  if(!Number.isSafeInteger(game.id)||game.id<1||typeof game.name!=='string'||!game.name.trim())return null;
  game=normalizeGameEdition(game);
  const known=knownGames.find(item=>gameNameKey(item.name)===gameNameKey(game.name));
  const detectedCategory=gameCategory(game);
  const categories=categoryLabels([detectedCategory,...providerCategories([...(game.genres??[]),...(game.tags??[])])]);
  // A new FPS classification uses its own catalog entry; preserve existing saved
  // games and their manually entered completion rather than rewriting those rows.
  if(known&&!(detectedCategory==='FPS'&&known.category!=='FPS'))return withCurrentGameIcon({...known,mobile:isMobileGame(game)||isMobileGame(known),categories:[...new Set([known.category,...categories.filter(category=>category!=='Others')])]});
  const category=detectedCategory;
  const image=typeof game.background_image==='string'&&/^https:\/\/media\.rawg\.io\//.test(game.background_image)?game.background_image:'/assets/profile-design/games/game-placeholder.svg';
  return withCurrentGameIcon({id:`rawg-${game.id}`,name:game.name.slice(0,160),category,genre:(game.genres??[]).map(item=>item.name).filter(name=>typeof name==='string').join(' · ').slice(0,160)||category,
    description:'',art:image,icon:'/assets/profile-design/games/game-placeholder.svg',categories,ranked:false,rankSystem:category==='FPS'?'steam-unranked':'',provider:'manual',
    storeUrl:game.storeUrl??`https://rawg.io/games/${game.id}`,isFree:false,mobile:isMobileGame(game),catalogSource:'rawg'});
}
