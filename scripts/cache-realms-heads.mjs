import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import sharp from 'sharp';

const directory = 'public/assets/realms/heads/skins';
await fs.mkdir(directory, { recursive: true });
const fingerprint = async data => crypto.createHash('sha256').update(await sharp(data).resize(8,8,{kernel:'nearest'}).ensureAlpha().raw().toBuffer()).digest('hex');
const download = async name => {
  const response = await fetch(`https://mc-heads.net/avatar/${encodeURIComponent(name)}/48`, {signal:AbortSignal.timeout(12000)});
  if (!response.ok) throw new Error('Head unavailable');
  return Buffer.from(await response.arrayBuffer());
};
const defaultHashes = new Set();
for (const name of ['MHF_Steve','MHF_Alex','infirals_missing_975312']) {
  try { defaultHashes.add(await fingerprint(await download(name))); } catch {}
}
const pool = [];
for (const name of ['Technoblade','Grian','TommyInnit','DanTDM','GeorgeNotFound','Sapnap','MumboJumbo']) {
  try {
    const data=await download(name);
    if(defaultHashes.has(await fingerprint(data))) continue;
    const file=`generic-${pool.length}.png`;
    await fs.writeFile(`${directory}/${file}`,data);
    pool.push(`/assets/realms/heads/skins/${file}`);
  } catch {}
}
if (!pool.length) throw new Error('No custom fallback heads retrieved');
const source = await fs.readFile('src/content/spirals-archive.ts','utf8');
const names=JSON.parse(source.match(/export const communityCredits = (\[[\s\S]*?\]);/)[1]);
const aliases={erawatbgm:'Nizgamer',som:'pandu',proknight:'proknight0',arontex:'ducky',devilspy_:'senpaispider',royal_uni:'Technoblade',rishabh:'deadpool',deadpool:'deadpool695224',notdragonsharma:'NDSVW',rkboss:'rkboss95yt',aman:'amann',toyo:'TOYO444KING',suniarayt:'senpaispider'};
const heads={};
let cursor=0;
await Promise.all(Array.from({length:5},async()=>{
 while(cursor<names.length){
  const index=cursor++,name=names[index];
  const generic=()=>({src:pool[index%pool.length],generic:true});
  try{
   const data=await download(aliases[name.toLowerCase()]??name);
   if(defaultHashes.has(await fingerprint(data)))heads[name.toLowerCase()]=generic();
   else{
    const file=`player-${index}.png`;
    await fs.writeFile(`${directory}/${file}`,data);
    heads[name.toLowerCase()]={src:`/assets/realms/heads/skins/${file}`,generic:false};
   }
  }catch{heads[name.toLowerCase()]=generic();}
 }
}));
await fs.writeFile('src/content/realms-player-heads.json',JSON.stringify({pool,heads},null,2)+'\n');
console.log(JSON.stringify({players:names.length,customFallbacks:pool.length,genericAssignments:Object.values(heads).filter(h=>h.generic).length}));
