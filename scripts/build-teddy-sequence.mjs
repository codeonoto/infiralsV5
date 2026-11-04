// Extract both owner-supplied videos verbatim. No keying, cutouts or colour filters.
// TEDDY_FFMPEG=<local FFmpeg executable> node scripts/build-teddy-sequence.mjs
import {spawnSync} from 'node:child_process';
import {mkdir, readdir, writeFile, unlink} from 'node:fs/promises';
import sharp from 'sharp';
const sources={light:'public/assets/landing/animated-teddy-scrub-v2.mp4',dark:'assets/landing/teddy-dark-flow-source.mp4'};
for(const [theme,source] of Object.entries(sources)){
 if(process.argv[2] && process.argv[2]!==theme)continue;
 const directory=theme==='dark'?'dark-flow':'light';
 const raw=`.local/teddy-${directory}-frames`,output=`public/assets/landing/teddy-sequence/${directory}`;
 await mkdir(raw,{recursive:true});
 await mkdir(output,{recursive:true});
 if(!process.env.TEDDY_FFMPEG)throw Error('Set TEDDY_FFMPEG to a local FFmpeg executable');
 // A shorter replacement video must not inherit leftover frames from an earlier extraction.
 for(const file of await readdir(raw))if(/^frame-\d+\.png$/.test(file))await unlink(`${raw}/${file}`);
 const result=spawnSync(process.env.TEDDY_FFMPEG,['-y','-hide_banner','-loglevel','error','-i',source,'-an','-vf','scale=960:-1','-fps_mode','passthrough',`${raw}/frame-%03d.png`],{stdio:'inherit',windowsHide:true});
 if(result.status!==0)throw Error('Video extraction failed');
 const files=(await readdir(raw)).filter(name=>/^frame-\d+\.png$/.test(name)).sort();
 let largeBytes=0,smallBytes=0;
 const frameCount=97;
 for(let index=0;index<frameCount;index++){
  const file=files[Math.round(index*(files.length-1)/(frameCount-1))];
  const image=sharp(`${raw}/${file}`),name=String(index).padStart(3,'0');
  largeBytes+=(await image.clone().webp({quality:85}).toFile(`${output}/${name}.webp`)).size;
  smallBytes+=(await image.clone().resize(480).webp({quality:82}).toFile(`${output}/${name}-small.webp`)).size;
  if(index===0)await image.clone().webp({quality:88}).toFile(`${output}/poster.webp`);
 }
 const {width,height}=await sharp(`${raw}/${files[0]}`).metadata();
 await writeFile(`${output}/manifest.json`,JSON.stringify({source,frames:frameCount,sourceFrames:files.length,fps:24,width,height,mobileWidth:480,largeBytes,smallBytes,processing:'Nearest source frame at equal normalized progress; resize and WebP encoding. No motion interpolation, keying or colour filters.'},null,2)+'\n');
 console.log(`${theme}: ${files.length} source frames mapped to ${frameCount} scrub positions, desktop ${(largeBytes/1024/1024).toFixed(2)} MiB, mobile ${(smallBytes/1024/1024).toFixed(2)} MiB`);
}
