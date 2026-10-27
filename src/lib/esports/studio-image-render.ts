import sharp from "sharp";
import { studioImagePlacement,type StudioImageSettings,type StudioImageView } from "./studio-artwork";

/** Compose a bounded output; input is already decoded, oriented and resized by the upload handler. */
export async function renderStudioImage(input:Buffer,view:StudioImageView,settings:StudioImageSettings){
  const meta=await sharp(input).metadata(),placement=studioImagePlacement({width:meta.width!,height:meta.height!},view,settings);
  if(placement.width>12000||placement.height>12000||placement.width*placement.height>32000000)throw Error("Reduce zoom or choose Fit for this image.");
  const resized=await sharp(input).resize({width:placement.width,height:placement.height,fit:"fill"}).toBuffer();
  const left=Math.max(0,placement.left),top=Math.max(0,placement.top),sourceLeft=Math.max(0,-placement.left),sourceTop=Math.max(0,-placement.top);
  const width=Math.min(placement.width-sourceLeft,view.width-left),height=Math.min(placement.height-sourceTop,view.height-top);
  const background=settings.background==="none"?sharp({create:{width:view.width,height:view.height,channels:4,background:"#00000000"}}):sharp(Buffer.from(`<svg width="${view.width}" height="${view.height}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${settings.background==="light"?"#ffffff":"#30343a"}"/><stop offset="1" stop-color="${settings.background==="light"?"#eeeae2":"#151719"}"/></linearGradient></defs><path fill="url(#g)" d="M0 0H${view.width}V${view.height}H0z"/></svg>`));
  if(width<=0||height<=0)throw Error("Move the image inside the preview before saving.");
  const visible=await sharp(resized).extract({left:sourceLeft,top:sourceTop,width,height}).toBuffer();
  return background.composite([{input:visible,left,top}]).webp({quality:88}).toBuffer();
}
