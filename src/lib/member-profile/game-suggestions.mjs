import discovery from '../../content/profile-discovery-catalog.json' with {type:'json'};
import {gameNameKey} from './game-catalog.mjs';
import {expandGameSearch,gameCollections} from './game-discovery.mjs';
const preparedGames=[...new Map(Object.values(discovery.snapshots).flatMap(snapshot=>snapshot.games).map(game=>[game.id,game])).values()];

export function gameSuggestions(query,games=[],collection='all'){
  if(!query.trim())return [];
  const prepared=collection==='all'?preparedGames:discovery.snapshots[collection]?.games??[];
  const candidates=[...games,...prepared,...gameCollections.filter(item=>item.kind==='series').map(item=>({name:item.name,collection:item.id}))];
  const expanded=gameNameKey(expandGameSearch(query,candidates.map(game=>game.name)));
  const tokens=expanded.split(' ').filter(word=>word.length>1);
  const found=new Map();
  for(const game of candidates){const name=gameNameKey(game.name);if(name&&tokens.every(token=>name.includes(token))&&!found.has(name))found.set(name,game);}
  return [...found.values()].sort((a,b)=>Number(gameNameKey(b.name).startsWith(expanded))-Number(gameNameKey(a.name).startsWith(expanded))||a.name.length-b.name.length).slice(0,7);
}
