/* eslint-disable @next/next/no-img-element -- Local upload previews intentionally support data URLs. */
"use client";

import {useRef,useState,useContext} from "react";
import {UploadSimpleIcon,ImagesIcon,TrashIcon,ImageIcon,MagnifyingGlassIcon} from "@phosphor-icons/react";
import type {EditorImage} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField} from "../admin-ui";
import {ArticleUploadContext} from "./upload-state";
import s from "./editor.module.css";

export function ImageField({label,value,onChange,media,compact=false,onBusyChange}:{label:string;value:EditorImage|null;onChange:(value:EditorImage|null)=>void;media:EditorImage[];compact?:boolean;onBusyChange?:(busy:boolean)=>void}){
  const reportUpload=useContext(ArticleUploadContext);
  const busy=useRef(false);
  const [progress,setProgress]=useState<number|null>(null);
  const input=useRef<HTMLInputElement>(null);
  const [library,setLibrary]=useState(false),[query,setQuery]=useState(""),[error,setError]=useState("");
  async function upload(file:File|undefined){
    if(!file||busy.current)return;
    if(!["image/png","image/jpeg","image/webp","image/avif"].includes(file.type)){setError("Choose a PNG, JPEG, WebP or AVIF image.");return;}
    if(file.size>10*1024*1024){setError("Choose an image smaller than 10 MB.");return;}
    busy.current=true;setProgress(0);onBusyChange?.(true);reportUpload(true);
    try{
      const src=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onprogress=event=>{if(event.lengthComputable)setProgress(Math.round(event.loaded/event.total*100));};reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file);});
      await new Promise<void>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve();image.onerror=()=>reject(Error("Invalid image"));image.src=src;});
      onChange({src,alt:"",caption:"",credit:""});setError("");
    }catch{setError("The image could not be opened. Try another file.");}
    finally{busy.current=false;setProgress(null);onBusyChange?.(false);reportUpload(false);if(input.current)input.current.value="";}
  }
  const matches=media.filter(item=>`${item.alt} ${item.src}`.toLowerCase().includes(query.toLowerCase()));
  return <div className={s.imageField} data-compact={compact} onPaste={event=>{const file=Array.from(event.clipboardData.files).find(file=>file.type.startsWith("image/"));if(file){event.preventDefault();void upload(file);}}} onDragOver={event=>{if(event.dataTransfer.types.includes("Files"))event.preventDefault();}} onDrop={event=>{const file=event.dataTransfer.files[0];if(file){event.preventDefault();event.stopPropagation();void upload(file);}}}>
    {!compact&&<strong>{label}</strong>}
    {value&&!compact&&<img src={value.src} alt={value.alt||"Selected image preview"} className={s.imageThumb}/>}
    {!value&&<button className={s.uploadArea} type="button" onClick={()=>input.current?.click()}><span><UploadSimpleIcon size={24} aria-hidden="true"/></span><strong>Add an image</strong><small>Upload, paste or drop an image · up to 10 MB</small></button>}
    <div className={s.actions}><AdminButton variant="secondary" icon={UploadSimpleIcon} onClick={()=>input.current?.click()}>{value?"Replace image":"Upload image"}</AdminButton><AdminButton variant="secondary" icon={ImagesIcon} onClick={()=>setLibrary(open=>!open)} aria-expanded={library}>{library?"Close library":"Media library"}</AdminButton>{value&&<AdminButton variant="ghost" icon={TrashIcon} onClick={()=>onChange(null)} aria-label={`Remove ${label.toLowerCase()}`}>Remove</AdminButton>}</div>
    <input hidden ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/avif" aria-label={`Upload ${label}`} onChange={event=>void upload(event.target.files?.[0])}/>
    {progress!==null&&<div role="status" className={s.uploadProgress}><progress aria-label="Image upload progress" value={progress} max={100}/><span>{progress===100?"Preparing preview…":`Reading image… ${progress}%`}</span></div>}
    {error&&<p className={s.fieldError} role="alert">{error}</p>}
    {library&&<div className={s.library}><label className={s.librarySearch}><MagnifyingGlassIcon size={16} aria-hidden="true"/><input type="search" aria-label="Search existing media" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search images…"/></label><div className={s.mediaGrid}>{matches.map(item=><button type="button" key={item.src} onClick={()=>{onChange({...item,frames:undefined});setLibrary(false);}}><img src={item.src} alt="" loading="lazy"/><span>{item.alt||item.src.split("/").pop()}</span></button>)}</div>{!matches.length&&<p className={s.help}>No images match this search.</p>}</div>}
    {value&&<details className={s.imageMetadata} open={!compact}><summary><ImageIcon size={16} aria-hidden="true"/>Image details</summary><div className={s.stack}><AdminField label="Image alt text"><input value={value.alt} onChange={event=>onChange({...value,alt:event.target.value})} placeholder="Describe what the image shows"/></AdminField><AdminField label="Caption"><input value={value.caption} onChange={event=>onChange({...value,caption:event.target.value})} placeholder="Optional caption"/></AdminField><AdminField label="Image credit (optional)"><input value={value.credit} onChange={event=>onChange({...value,credit:event.target.value})} placeholder="Shown inside the image info button"/></AdminField></div></details>}
    
  </div>;
}
