import fs from 'node:fs/promises';
import sharp from 'sharp';

const blocks=['grass_block','bricks','tnt','sponge','crafting_table','dirt','bookshelf','stone','cobblestone','oak_log','sand','diamond_block','emerald_block','pumpkin'];
await fs.mkdir('assets/accounts/block-avatars',{recursive:true});
await fs.mkdir('public/assets/accounts/block-avatars',{recursive:true});
const entries=[];
for(const id of blocks){
 const source=`https://blockrender.dev/render/block/${id}.png?size=128`;
 const response=await fetch(source,{signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error(`${id}: HTTP ${response.status}`);
 const buffer=Buffer.from(await response.arrayBuffer());
 const metadata=await sharp(buffer).metadata();
 if(metadata.format!=='png'||!metadata.hasAlpha||metadata.width>512||metadata.height>512)throw Error(`${id}: invalid PNG`);
 await fs.writeFile(`assets/accounts/block-avatars/${id}.png`,buffer);
 const {data,info}=await sharp(buffer).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const bins=new Map();
 for(let offset=0;offset<data.length;offset+=info.channels){
  const [r,g,b,a]=data.subarray(offset,offset+4);if(a<200)continue;
  const saturation=(Math.max(r,g,b)-Math.min(r,g,b))/255;
  const key=[r>>5,g>>5,b>>5].join(',');const value=bins.get(key)??{score:0,r:0,g:0,b:0,count:0};
  value.score+=1+saturation*3;value.r+=r;value.g+=g;value.b+=b;value.count++;bins.set(key,value);
 }
 const dominant=[...bins.values()].sort((a,b)=>b.score-a.score)[0];
 const rgb=['r','g','b'].map(channel=>Math.round(dominant[channel]/dominant.count));
 const background=rgb.map(channel=>Math.round(channel*.35+255*.65));
 const block=await sharp(buffer).trim().resize(98,98,{fit:'inside',kernel:'nearest'}).png().toBuffer();
 await sharp({create:{width:128,height:128,channels:4,background:{r:background[0],g:background[1],b:background[2],alpha:1}}}).composite([{input:block,gravity:'centre'}]).png({palette:true}).toFile(`public/assets/accounts/block-avatars/${id}.png`);
 entries.push({id,source,sourceFile:`assets/accounts/block-avatars/${id}.png`,output:`public/assets/accounts/block-avatars/${id}.png`,dominant:'#'+rgb.map(c=>c.toString(16).padStart(2,'0')).join(''),background:'#'+background.map(c=>c.toString(16).padStart(2,'0')).join('')});
}
await fs.writeFile('assets/accounts/block-avatars/manifest.json',JSON.stringify({source:'Block Render',rights:'Minecraft textures belong to Mojang/Microsoft. Not an official Minecraft product.',purpose:'Permanent default member avatars; real profile photos take priority.',entries},null,2)+'\n');
console.log(`Prepared ${entries.length} local block avatars with matching backgrounds.`);
