import sharp from 'sharp';
import { readFile, mkdir, copyFile, access } from 'node:fs/promises';
const jobs = JSON.parse(await readFile('assets/realms/expanded/manifest.json','utf8'));
await mkdir('public/assets/realms/expanded',{recursive:true});
const thumbs=[];
for (const job of jobs) {
 const master = `assets/realms/expanded/${job.name}.png`;
 if (!await access(master).then(() => true, () => false)) await copyFile(job.generated,master);
 await sharp(master).resize({width:1400,withoutEnlargement:true}).webp({quality:76}).toFile(`public/assets/realms/expanded/${job.name}.webp`);
 const thumb = await sharp(master).resize(240,170,{fit:'contain',background:'#e6d4bd'}).png().toBuffer();
 thumbs.push({input:thumb,left:(thumbs.length%5)*240,top:Math.floor(thumbs.length/5)*195});
}
await sharp({create:{width:1200,height:Math.ceil(jobs.length/5)*195,channels:3,background:'#e6d4bd'}}).composite(thumbs).jpeg({quality:85}).toFile('assets/review/realms-art-contact-sheet.jpg');
console.log(`Exported ${jobs.length} illustrations.`);
