"use client";

import {altFromImageName,type EditorImage} from "@/lib/admin/article-editor-model";

export const articleImageTypes=["image/png","image/jpeg","image/webp","image/avif"] as const;
export const articleImageAccept=articleImageTypes.join(",");
export const maxArticleImageBytes=10*1024*1024;

export type ImageDimensions={width?:number;height?:number};

/** Natural size of a picked image. Resolves to empty dimensions if the browser cannot decode it. */
export function articleImageDimensions(src:string):Promise<ImageDimensions>{
  return new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>resolve({width:image.naturalWidth||undefined,height:image.naturalHeight||undefined});
    image.onerror=()=>resolve({});
    image.src=src;
  });
}

function readDataUrl(file:File):Promise<string>{
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(Error("The image could not be opened. Try another file."));
    reader.readAsDataURL(file);
  });
}

function blobDataUrl(blob:Blob):Promise<string>{
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(Error("The image could not be converted."));
    reader.readAsDataURL(blob);
  });
}

const webpMaxEdge=2400;
const webpQuality=0.86;
/** Re-encode a picked image as WebP so article storage stays small. Already-WebP files
 *  are kept as-is unless they are large; the original file is used if the browser
 *  cannot decode or encode it, so uploads never fail just because conversion failed. */
async function convertToWebp(file:File):Promise<{src:string;width?:number;height?:number;name:string}>{
  const original=await readDataUrl(file);
  const fallback=async()=>{const dimensions=await articleImageDimensions(original);return {src:original,width:dimensions.width,height:dimensions.height,name:file.name.slice(0,300)};};
  if(file.type==="image/webp"&&file.size<=1.5*1024*1024)return fallback();
  try{
    const bitmap=await createImageBitmap(file,{imageOrientation:"from-image"}).catch(()=>createImageBitmap(file));
    const scale=Math.min(1,webpMaxEdge/Math.max(bitmap.width,bitmap.height));
    const width=Math.max(1,Math.round(bitmap.width*scale)),height=Math.max(1,Math.round(bitmap.height*scale));
    const canvas=document.createElement("canvas");
    canvas.width=width;canvas.height=height;
    const context=canvas.getContext("2d",{alpha:true});
    if(!context)throw Error("Canvas unavailable");
    context.imageSmoothingEnabled=true;
    context.imageSmoothingQuality="high";
    context.drawImage(bitmap,0,0,width,height);
    bitmap.close();
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",webpQuality));
    if(!blob||!blob.size||blob.type!=="image/webp")throw Error("WebP encoding unavailable");
    return {src:await blobDataUrl(blob),width,height,name:file.name.replace(/\.[a-z0-9]{2,5}$/i,".webp").slice(0,300)};
  }catch{return fallback();}
}

/** Shared upload path for ImageField and the multi-image media picker. */
export async function uploadArticleImage(file:File):Promise<EditorImage>{
  if(!(articleImageTypes as readonly string[]).includes(file.type))throw Error("Choose a PNG, JPEG, WebP or AVIF image.");
  if(file.size>maxArticleImageBytes)throw Error("Choose an image smaller than 10 MB.");
  const converted=await convertToWebp(file);
  if(!converted.width||!converted.height)throw Error("The image could not be opened. Try another file.");
  return {src:converted.src,alt:altFromImageName(file.name),caption:"",credit:"",name:converted.name,width:converted.width,height:converted.height};
}

export type LibraryImage={src:string;alt?:string;caption?:string;credit?:string;name?:string;width?:number;height?:number};

/** Library items never carry empty/generic alt text: fall back to the file name, then the field label. */
export function editorImageFromLibrary(item:LibraryImage,fallback="Article image"):EditorImage{
  const alt=item.alt?.trim()||altFromImageName(item.name||item.src,fallback);
  return {src:item.src,alt,caption:item.caption??"",credit:item.credit??"",...(item.name?{name:item.name.slice(0,300)}:{}),...(item.width?{width:item.width}:{}),...(item.height?{height:item.height}:{})};
}
