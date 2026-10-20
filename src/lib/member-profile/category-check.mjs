import {enrichGameMetadata} from './game-metadata.mjs';
import {withCurrentGameIcon} from './current-game-icons.mjs';
import {needsCategoryCheck} from './game-categories.mjs';

/** @param {Array<any>} games @param {{fetcher?:typeof fetch,key?:string}} [options] */
export async function checkGameCategories(games,{fetcher=fetch,key}={}){
 const signal=AbortSignal.timeout(6000),result=[];let cursor=0;
 await Promise.all(Array.from({length:Math.min(4,games.length)},async()=>{
   while(cursor<games.length&&!signal.aborted){const game=games[cursor++];
     const current=withCurrentGameIcon(game);
     const resolved=needsCategoryCheck(current)?await enrichGameMetadata(current,{fetcher,key,signal}):current;
     if(!needsCategoryCheck(resolved))result.push(resolved);
   }
 }));return result;
}
