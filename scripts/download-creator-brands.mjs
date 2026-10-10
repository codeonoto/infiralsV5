import fs from 'node:fs/promises';
import sharp from 'sharp';
const assets=[['turnip','https://uploads-ssl.webflow.com/5f070a44bfec1a6dc8895bb1/60073c34cea7fbf95bcaf850_Turnip_Full%20Logo%20Main.png'],['sparked-host','https://sparkedhost.com/_next/static/media/logo-text.01s37zlus3clu.svg'],['world-of-tanks','https://cdn.akamai.steamstatic.com/steam/apps/1407200/logo.png'],['world-of-warships','https://cdn.akamai.steamstatic.com/steam/apps/552990/logo.png'],['mcdonalds','https://upload.wikimedia.org/wikipedia/commons/4/4b/McDonald%27s_logo.svg']];
await fs.mkdir('public/assets/creators/brands',{recursive:true});
const manifest=[];
for(const [id,url]of assets){try{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('status '+r.status);const b=Buffer.from(await r.arrayBuffer());const m=await sharp(b).metadata();const ext=url.endsWith('.svg')?'svg':'png';await fs.writeFile(`public/assets/creators/brands/${id}.${ext}`,b);manifest.push({id,source:url,file:`${id}.${ext}`,width:m.width,height:m.height});console.log(id,m.width,m.height);}catch(e){console.log(id,e.message);}}
await fs.writeFile('assets/creators/brand-sources.json',JSON.stringify(manifest,null,2));
