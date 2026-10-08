import fs from 'node:fs/promises';
import sharp from 'sharp';
async function main() {
  const {data,info} = await sharp('public/brand/infirals-original.png').resize(540,540).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const w=info.width,h=info.height;
  const inside=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&data[(y*w+x)*4+3]>150;
  const edges=new Map();
  const add=(a,b)=>{const k=a.join(','); const list=edges.get(k)||[];list.push(b);edges.set(k,list);};
  let minX=w,minY=h,maxX=0,maxY=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(inside(x,y)){
    minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x+1);maxY=Math.max(maxY,y+1);
    if(!inside(x,y-1))add([x,y],[x+1,y]);
    if(!inside(x+1,y))add([x+1,y],[x+1,y+1]);
    if(!inside(x,y+1))add([x+1,y+1],[x,y+1]);
    if(!inside(x-1,y))add([x,y+1],[x,y]);
  }
  const paths=[];
  while(edges.size){const start=edges.keys().next().value;let key=start;const points=[];let guard=0;
    do{const point=key.split(',').map(Number);points.push(point);const list=edges.get(key);if(!list)break;const next=list.pop();if(!list.length)edges.delete(key);key=next.join(',');}while(key!==start&&++guard<100000);
    if(points.length<20)continue;
    const simple=points.filter((p,i)=>{const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];return (p[0]-a[0])*(b[1]-p[1])!==(p[1]-a[1])*(b[0]-p[0]);});
    // Quadratic segments through edge midpoints remove raster stair steps.
    const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const first=midpoint(simple[simple.length-1],simple[0]);
    paths.push('M'+first.join(' ')+simple.map((p,i)=>'Q'+p.join(' ')+' '+midpoint(p,simple[(i+1)%simple.length]).join(' ')).join('')+'Z');
  }
  const viewBox=`${minX-2} ${minY-2} ${maxX-minX+4} ${maxY-minY+4}`;
  await fs.writeFile('public/brand/infirals-mark.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><path fill="currentColor" fill-rule="evenodd" d="${paths.join('')}"/></svg>`);
  await fs.writeFile('src/components/logo-data.ts',`// Traced from the alpha silhouette of the supplied INFIRALS logo.\nexport const logoViewBox = ${JSON.stringify(viewBox)};\nexport const logoPath = ${JSON.stringify(paths.join(''))};\n`);
  console.log({viewBox,contours:paths.length});
}
main().catch(e=>{console.error(e);process.exit(1);});
