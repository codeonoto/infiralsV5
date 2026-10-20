import 'server-only';
import sharp from 'sharp';
import {ProfileError} from './errors.mjs';
import {keys,invalid} from './validation.mjs';

sharp.cache({memory:16,files:0,items:16});
sharp.concurrency(1);
export function signature(input) {
  if (input.length >= 8 && input.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'image/png';
  if (input.length >= 3 && input[0] === 255 && input[1] === 216 && input[2] === 255) return 'image/jpeg';
  if (input.length >= 12 && input.toString('ascii',0,4) === 'RIFF' && input.toString('ascii',8,12) === 'WEBP') return 'image/webp';
  throw new ProfileError('FILE_UNSUPPORTED');
}
function staticContainer(input,mime) {
  if (mime === 'image/png') {
    for (let offset = 8; offset+12 <= input.length;) {
      const length = input.readUInt32BE(offset), type = input.toString('ascii',offset+4,offset+8);
      if (type === 'acTL' || type === 'fcTL' || type === 'fdAT') throw new ProfileError('IMAGE_INVALID');
      if (length > input.length-offset-12) throw new ProfileError('IMAGE_INVALID');
      offset += length+12;
    }
  }
  if (mime === 'image/webp') {
    for (let offset = 12; offset+8 <= input.length;) {
      const type = input.toString('ascii',offset,offset+4), length = input.readUInt32LE(offset+4);
      if (type === 'ANIM' || type === 'ANMF') throw new ProfileError('IMAGE_INVALID');
      if (length > input.length-offset-8) throw new ProfileError('IMAGE_INVALID');
      offset += 8+length+(length%2);
    }
  }
  if (mime === 'image/jpeg' && input.includes(Buffer.from('MPF\0'))) throw new ProfileError('IMAGE_INVALID');
}
export function crop(value) {
  if (value === null) return null;
  keys(value,['left','top','width','height']);
  if (Object.values(value).some(v => !Number.isSafeInteger(v) || v < 0) || value.width < 1 || value.height < 1 || value.width !== value.height) invalid();
  return {left:value.left,top:value.top,width:value.width,height:value.height};
}
export async function normalizeImage(input,kind,mime,rectangle) {
  if (signature(input) !== mime || kind === 'character' && mime === 'image/jpeg') throw new ProfileError('FILE_UNSUPPORTED');
  staticContainer(input,mime);
  try {
    const metadata = await sharp(input,{limitInputPixels:40000000,failOn:'warning',animated:true}).metadata();
    const {width,height,orientation} = metadata;
    if (!width || !height || width > 10000 || height > 10000 || width*height > 40000000 || (metadata.pages ?? 1) !== 1 || orientation && (orientation < 1 || orientation > 8)) throw new ProfileError('IMAGE_INVALID');
    const rotated = orientation >= 5 && orientation <= 8;
    const w = rotated ? height : width, h = rotated ? width : height;
    // Raw materialization validates the entire static decode and applies orientation once.
    const decoded = await sharp(input,{limitInputPixels:40000000,failOn:'warning'}).autoOrient().raw().toBuffer({resolveWithObject:true});
    let pipeline = sharp(decoded.data,{raw:{width:decoded.info.width,height:decoded.info.height,channels:decoded.info.channels}});
    if (kind === 'avatar') {
      const c = rectangle ?? {left:Math.floor((w-Math.min(w,h))/2),top:Math.floor((h-Math.min(w,h))/2),width:Math.min(w,h),height:Math.min(w,h)};
      if (c.left+c.width > w || c.top+c.height > h) throw new ProfileError('IMAGE_INVALID');
      pipeline = pipeline.extract(c).resize(512,512);
    } else pipeline = pipeline.resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true});
    const output = await pipeline.webp({quality:85,effort:3}).toBuffer({resolveWithObject:true});
    const ceiling = kind === 'avatar' ? 1048576 : 4194304;
    if (output.data.length > ceiling) throw new ProfileError('FILE_TOO_LARGE');
    return {buffer:output.data,bytes:output.data.length,width:output.info.width,height:output.info.height,inputWidth:width,inputHeight:height,frames:1};
  } catch (error) { if (error instanceof ProfileError) throw error; throw new ProfileError('IMAGE_INVALID'); }
}
