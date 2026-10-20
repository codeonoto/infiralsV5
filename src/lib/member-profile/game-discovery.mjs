import {gameNameKey} from './game-catalog.mjs';
import awards from '../../content/profile-game-awards.json' with {type:'json'};
export const gameCollections=[
  {id:'mobile',name:'Mobile',kind:'mobile',search:'',short:'Mobile'},
  {id:'assassins-creed',name:"Assassin's Creed",kind:'series',search:"Assassin's Creed",short:'AC'},
  {id:'resident-evil',name:'Resident Evil',kind:'series',search:'Resident Evil',short:'RE'},
  {id:'grand-theft-auto',name:'Grand Theft Auto',kind:'series',search:'Grand Theft Auto',short:'GTA'},
  {id:'call-of-duty',name:'Call of Duty',kind:'series',search:'Call of Duty',short:'CoD'},
  {id:'need-for-speed',name:'Need for Speed',kind:'series',search:'Need for Speed',short:'NFS'},
  {id:'final-fantasy',name:'Final Fantasy',kind:'series',search:'Final Fantasy',short:'FF'},
  {id:'god-of-war',name:'God of War',kind:'series',search:'God of War',short:'GoW'},
  {id:'the-last-of-us',name:'The Last of Us',kind:'series',search:'The Last of Us',short:'TLoU'},
  {id:'uncharted',name:'Uncharted',kind:'series',search:'Uncharted',short:'UC'},
  {id:'dark-souls',name:'Dark Souls',kind:'series',search:'Dark Souls',short:'DS'},
  {id:'red-dead',name:'Red Dead',kind:'series',search:'Red Dead',short:'RDR'},
  {id:'forza',name:'Forza',kind:'series',search:'Forza',short:'Forza'},
  {id:'far-cry',name:'Far Cry',kind:'series',search:'Far Cry',short:'FC'},
  {id:'tomb-raider',name:'Tomb Raider',kind:'series',search:'Tomb Raider',short:'TR'},
  {id:'the-witcher',name:'The Witcher',kind:'series',search:'The Witcher',short:'TW'},
  {id:'monster-hunter',name:'Monster Hunter',kind:'series',search:'Monster Hunter',short:'MH'},
  {id:'doom',name:'DOOM',kind:'series',search:'DOOM',short:'DOOM'},
  {id:'halo',name:'Halo',kind:'series',search:'Halo',short:'Halo'},
  {id:'ubisoft',name:'Ubisoft',kind:'publisher',search:'Ubisoft',publisher:'Ubisoft Entertainment',short:'Ubisoft'},
  {id:'capcom',name:'Capcom',kind:'publisher',search:'Capcom',short:'Capcom'},
  {id:'rockstar',name:'Rockstar Games',kind:'publisher',search:'Rockstar Games',short:'Rockstar'},
  {id:'ea',name:'Electronic Arts',kind:'publisher',search:'Electronic Arts',short:'EA'},
  {id:'sony',name:'PlayStation',kind:'publisher',search:'Sony Interactive Entertainment',short:'PS'},
  {id:'xbox-studios',name:'Xbox Game Studios',kind:'publisher',search:'Xbox Game Studios',short:'Xbox'},
  {id:'bandai-namco',name:'Bandai Namco',kind:'publisher',search:'Bandai Namco Entertainment',short:'Bandai'},
  {id:'square-enix',name:'Square Enix',kind:'publisher',search:'Square Enix',short:'SE'},
  {id:'sega',name:'SEGA',kind:'publisher',search:'SEGA',short:'SEGA'},
  {id:'bethesda',name:'Bethesda',kind:'publisher',search:'Bethesda Softworks',short:'Bethesda'},
  {id:'cd-projekt',name:'CD PROJEKT RED',kind:'publisher',search:'CD PROJEKT RED',short:'CDPR'},
  {id:'devolver',name:'Devolver Digital',kind:'publisher',search:'Devolver Digital',short:'Devolver'},
  {id:'nintendo',name:'Nintendo',kind:'publisher',search:'Nintendo',short:'Nintendo'},
  ...awards.filter(item=>item.status==='complete').map(item=>({id:`goty-${item.year}`,name:`Game of the Year ${item.year}${item.year<2014?` · ${item.event}`:""}`,kind:'awards',search:'',short:String(item.year)})),
];
const aliases={ac:"assassin's creed",re:'resident evil',gta:'grand theft auto',cod:'call of duty',nfs:'need for speed',ff:'final fantasy',rdr:'red dead redemption',tlou:'the last of us',gow:'god of war',cs:'counter strike',cs2:'counter strike 2',pubg:'pubg battlegrounds',dota:'dota 2',lol:'league of legends',bf:'battlefield',ds:'dark souls',mc:'minecraft',fc:'ea sports fc',fifia:'fifa',fifa:'fifa'};
export function editDistance(a,b) {
  let previous=Array.from({length:b.length+1},(_,index)=>index);
  for(let i=0;i<a.length;i++) {
    const next=[i+1];
    for(let j=0;j<b.length;j++)next.push(Math.min(next[j]+1,previous[j+1]+1,previous[j]+Number(a[i]!==b[j])));
    previous=next;
  }
  return previous[b.length];
}
export function expandGameSearch(query,names=[]) {
  const normalized=gameNameKey(query).replace(/^(ac|re|gta|cod|nfs|ff|rdr|bf|ds|fc|fifa)(\d+)\b/,'$1 $2');
  const tokens=normalized.split(' ').filter(Boolean);
  if(aliases[tokens[0]]&&!normalized.startsWith(gameNameKey(aliases[tokens[0]])))tokens.splice(0,1,...aliases[tokens[0]].split(' '));
  const dictionary=[...new Set([...Object.values(aliases),...names,'minecraft palworld cyberpunk valorant assassin creed resident evil redemption battlefield'].flatMap(name=>gameNameKey(name).split(' ')).filter(word=>word.length>=4))];
  return tokens.map(token=>{
    if(token.length<4||token.includes("'")||dictionary.includes(token))return token;
    const candidates=dictionary.map(word=>({word,distance:editDistance(token,word)})).filter(item=>item.distance<=(token.length>=7?2:1)).sort((a,b)=>a.distance-b.distance);
    return candidates.length&&(!candidates[1]||candidates[0].distance<candidates[1].distance)?candidates[0].word:token;
  }).join(' ');
}
