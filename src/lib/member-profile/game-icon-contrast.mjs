import sharp from 'sharp';

// Inspect a small decoded copy only. The UI receives the untouched original PNG.
export async function iconContrast(bytes) {
  const {data,info}=await sharp(bytes,{limitInputPixels:16000000}).resize(32,32,{fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let visible=0,contrast=0;
  for(let i=0;i<data.length;i+=info.channels) {
    const alpha=data[i+3]/255;if(alpha<.1)continue;
    const luminance=(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])/255;
    visible+=alpha;contrast+=alpha*(luminance<.7?1:0);
  }
  return visible?contrast/visible:0;
}
