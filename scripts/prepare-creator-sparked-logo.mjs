import fs from "node:fs/promises";
import sharp from "sharp";

// Recompose the official vector shapes into the requested vertical lockup.
const file = "public/assets/creators/brands/sparked-host-stacked.svg";
const source = await fs.readFile("assets/creators/brands/sparked-official.svg", "utf8");
const paths = [...source.matchAll(/<path\b[^>]*\/>/g)].map(match => match[0]);
const emblem = paths.filter(path => !path.includes('class="cls-7"')).join("");
const wordmark = paths.filter(path => path.includes('class="cls-7"')).join("");
if (!emblem || !wordmark) throw new Error("Expected official emblem and wordmark paths");
async function bounds(shapes) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="997" height="997">${shapes.replace(/class="[^"]*"/g, 'fill="white"')}</svg>`;
  const { data, info } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject:true });
  let left=997, top=997, right=0, bottom=0;
  for(let y=0;y<info.height;y++) for(let x=0;x<info.width;x++) {
    if(data[(y*info.width+x)*info.channels+3] > 0) { left=Math.min(left,x); top=Math.min(top,y); right=Math.max(right,x); bottom=Math.max(bottom,y); }
  }
  return { left,top,width:right-left+1,height:bottom-top+1 };
}
function place(shapes, box, width, height, x, y) {
  const scale = Math.min(width/box.width,height/box.height);
  const dx=x+(width-box.width*scale)/2-box.left*scale;
  const dy=y+(height-box.height*scale)/2-box.top*scale;
  return `<g transform="translate(${dx} ${dy}) scale(${scale})">${shapes.replace(/class="[^"]*"/g, 'fill="white"')}</g>`;
}
const e=await bounds(emblem), w=await bounds(wordmark);
await fs.writeFile(file, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 190">${place(emblem,e,120,116,90,0)}${place(wordmark,w,280,54,10,130)}</svg>`);
console.log("Prepared stacked official Sparked logo", { emblem:e,wordmark:w });
