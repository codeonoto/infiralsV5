// Public catalog/artwork snapshot only. No account data, Git or deployment actions.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createPopularGames} from '../src/lib/member-profile/popular-games.mjs';
import {resolveGameArtwork} from '../src/lib/member-profile/game-artwork.mjs';
const path='src/content/profile-discovery-catalog.json';
const discovery=JSON.parse(await fs.readFile(path,'utf8'));
const imported=JSON.parse(await fs.readFile('src/content/profile-game-catalog.json','utf8'));
const snapshot=await createPopularGames({catalog:imported,useSnapshot:false})(1);
if(snapshot.rankingSource!=='steam-most-played'||!snapshot.games.length)throw Error('No chart data');
let cursor=0;
await Promise.all(Array.from({length:4},async()=>{
  while(cursor<snapshot.games.length){const game=snapshot.games[cursor++];if(game.icon.startsWith('/assets/')&&!game.icon.includes('placeholder'))continue;
    const icon=await resolveGameArtwork(game,{key:process.env.STEAMGRIDDB_API_KEY});
    if(!icon)continue;
    const response=await fetch(icon,{signal:AbortSignal.timeout(10000)});if(!response.ok)continue;
    const bytes=Buffer.from(await response.arrayBuffer());
    const ext=new URL(icon).pathname.split('.').pop();
    const name=`popular-${game.id}-${createHash('sha256').update(bytes).digest('hex').slice(0,12)}.${ext}`;
    await fs.writeFile(`public/assets/profile-design/games/${name}`,bytes);game.icon=`/assets/profile-design/games/${name}`;
  }
}));
discovery.snapshots.all=snapshot;
await fs.writeFile(path,JSON.stringify(discovery,null,2)+'\n');
console.log(JSON.stringify({ranking:snapshot.rankingSource,games:snapshot.games.length,localIcons:snapshot.games.filter(game=>game.icon.startsWith('/assets/')&&!game.icon.includes('placeholder')).length,first:snapshot.games.slice(0,5).map(game=>game.name)}));
const logos=JSON.parse(await fs.readFile('src/content/profile-collection-logos.json','utf8'));
for(const [publisher,url] of Object.entries({ubisoft:'https://raw.githubusercontent.com/simple-icons/simple-icons/master/icons/ubisoft.svg',rockstar:'https://raw.githubusercontent.com/simple-icons/simple-icons/master/icons/rockstargames.svg',ea:'https://raw.githubusercontent.com/simple-icons/simple-icons/master/icons/ea.svg',capcom:'https://www.capcom.co.jp/ir/english/assets/images/cms_common/logo.png'})){
 const response=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error(`Publisher image unavailable: ${publisher}`);
 const bytes=Buffer.from(await response.arrayBuffer()),extension=url.endsWith('.svg')?'svg':'png';
 const target=`/assets/profile-design/games/publisher-${publisher}.${extension}`;await fs.writeFile('public'+target,bytes);logos[publisher]=target;
}
await fs.writeFile('src/content/profile-collection-logos.json',JSON.stringify(logos,null,2)+'\n');
