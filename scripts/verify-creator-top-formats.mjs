import fs from 'node:fs/promises';
const channels=JSON.parse(await fs.readFile('src/content/creator-channel-snapshots.json','utf8'));
const api=JSON.parse(await fs.readFile('src/content/creator-api-snapshots.json','utf8'));
const verified={};
function walk(x,items=[]) { if(!x||typeof x!=='object')return items;if(x.shortsLockupViewModel){const v=x.shortsLockupViewModel;const id=v.onTap?.innertubeCommand?.reelWatchEndpoint?.videoId;if(id)items.push(id);}for(const v of Object.values(x))if(v&&typeof v==='object')walk(v,items);return items; }
for(const [id,channel] of Object.entries(channels)){
  const top=api[id]?.highest;if(!top)continue;
  if(channel.highestSample?.id===top.id&&top.type!=='live')verified[top.id]='video';
  try {const html=await fetch(channel.source.replace('/videos','/shorts'),{signal:AbortSignal.timeout(15000)}).then(r=>r.text());const m=html.match(/var ytInitialData = (.*?);<\/script>/s);const ids=m?walk(JSON.parse(m[1])):[];if(ids.includes(top.id))verified[top.id]='short';console.log(id,verified[top.id]||top.type);}catch{console.log(id,'format retained');}
}
await fs.writeFile('src/content/creator-upload-formats.json',JSON.stringify(verified,null,2));
