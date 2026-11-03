/* eslint-disable @next/next/no-img-element -- Local upload previews intentionally support data URLs. */
"use client";

import {useContext,useRef,useState} from "react";
import {UploadSimpleIcon,ImagesIcon,TrashIcon,MagnifyingGlassIcon,ImageIcon} from "@phosphor-icons/react";
import {altFromImageName,type EditorImage} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField} from "../admin-ui";
import {ImagePlacement} from "./image-placement";
import {ArticleUploadContext} from "./upload-state";
import {articleImageAccept,editorImageFromLibrary,uploadArticleImage} from "./blocks/image-utils";
import {ImageAltField,imageSizeLabel} from "./blocks/image-details";
import {useArticleMediaLibrary} from "./blocks/media-picker";
import b from "./blocks/blocks.module.css";
import s from "./editor.module.css";

export function ImageField({label,value,onChange,media,compact=false,onBusyChange,placement,placementLabel}:{label:string;value:EditorImage|null;onChange:(value:EditorImage|null)=>void;media:EditorImage[];compact?:boolean;onBusyChange?:(busy:boolean)=>void;placement?:"portrait"|"logo";placementLabel?:string}){
  const [pendingPlacement,setPendingPlacement]=useState<EditorImage|null>(null);
  function selectImage(image:EditorImage){if(placement)setPendingPlacement(image);else onChange(image);}
  const reportUpload=useContext(ArticleUploadContext);
  const busy=useRef(false);
  const [working,setWorking]=useState(false);
  const input=useRef<HTMLInputElement>(null);
  const [library,setLibrary]=useState(false),[query,setQuery]=useState(""),[error,setError]=useState("");
  const fetched=useArticleMediaLibrary(library);

  async function upload(file:File|undefined){
    if(!file||busy.current)return;
    busy.current=true;setWorking(true);setError("");onBusyChange?.(true);reportUpload(true);
    try{selectImage(await uploadArticleImage(file));}
    catch(uploadError){setError(uploadError instanceof Error?uploadError.message:"The image could not be opened. Try another file.");}
    finally{busy.current=false;setWorking(false);onBusyChange?.(false);reportUpload(false);if(input.current)input.current.value="";}
  }

  const seen=new Set<string>();
  const items:{image:EditorImage;name:string}[]=[];
  for(const item of fetched.items){
    if(seen.has(item.src))continue;
    seen.add(item.src);
    items.push({image:editorImageFromLibrary(item,"Article image"),name:item.name});
  }
  for(const item of media){
    if(seen.has(item.src))continue;
    seen.add(item.src);
    items.push({image:{...item,alt:item.alt?.trim()||altFromImageName(item.src,"Article image")},name:item.src.split("/").pop()??"Article image"});
  }
  const matches=items.filter(item=>`${item.name} ${item.image.alt} ${item.image.src}`.toLowerCase().includes(query.toLowerCase()));

  return <><div className={s.imageField} data-compact={compact} onPaste={event=>{const file=Array.from(event.clipboardData.files).find(file=>file.type.startsWith("image/"));if(file){event.preventDefault();void upload(file);}}} onDragOver={event=>{if(event.dataTransfer.types.includes("Files"))event.preventDefault();}} onDrop={event=>{const file=event.dataTransfer.files[0];if(file){event.preventDefault();event.stopPropagation();void upload(file);}}}>
    {!compact&&<strong>{label}</strong>}
    {value&&!compact&&<img src={value.src} alt={value.alt||"Selected image preview"} className={s.imageThumb}/>}
    {!value&&<button className={s.uploadArea} type="button" onClick={()=>input.current?.click()} disabled={working}><span><UploadSimpleIcon size={24} aria-hidden="true"/></span><strong>Add an image</strong><small>Upload, paste or drop · up to 10 MB · saved as WebP automatically</small></button>}
    <div className={s.actions}>{value&&placement&&<AdminButton variant="secondary" disabled={working} onClick={()=>setPendingPlacement(value)}>Adjust {placement==="portrait"?"photo":"logo"}</AdminButton>}<AdminButton variant="secondary" icon={UploadSimpleIcon} disabled={working} aria-busy={working} onClick={()=>input.current?.click()}>{working?"Reading image…":value?"Replace image":"Upload image"}</AdminButton><AdminButton variant="secondary" icon={ImagesIcon} onClick={()=>setLibrary(open=>!open)} aria-expanded={library}>{library?"Close library":"Media library"}</AdminButton>{value&&<AdminButton variant="ghost" icon={TrashIcon} onClick={()=>onChange(null)} aria-label={`Remove ${label.toLowerCase()}`}>Remove</AdminButton>}</div>
    <input hidden ref={input} type="file" accept={articleImageAccept} aria-label={`Upload ${label}`} onChange={event=>void upload(event.target.files?.[0])}/>
    {error&&<p className={s.fieldError} role="alert">{error}</p>}
    {value&&<div className={b.altField}>
      <ImageAltField label={label} value={value} onChange={onChange} required compact={compact}/>
      <p className={b.hint}>{imageSizeLabel(value)}{value.width&&value.height?" · used to reserve layout space so the article does not jump while loading.":""}</p>
      {compact&&<details className={s.imageMetadata}><summary><ImageIcon size={16} aria-hidden="true"/>Caption &amp; credit</summary><div className={s.stack}><AdminField label="Caption (optional)"><input value={value.caption} onChange={event=>onChange({...value,caption:event.target.value})} placeholder="Optional caption"/></AdminField><AdminField label="Image credit (optional)"><input value={value.credit} onChange={event=>onChange({...value,credit:event.target.value})} placeholder="Photographer or source"/></AdminField></div></details>}
    </div>}
    {library&&<div className={s.library}><label className={s.librarySearch}><MagnifyingGlassIcon size={16} aria-hidden="true"/><input type="search" aria-label="Search existing media" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search images…"/></label>{fetched.status==="loading"&&<p className={b.hint} role="status">Loading the media library…</p>}{fetched.status==="error"&&<p className={b.hint} role="status">Media library unavailable ({fetched.error}). Upload an image instead.</p>}<div className={s.mediaGrid}>{matches.map(item=><button type="button" key={item.image.src} onClick={()=>{selectImage({...item.image,frames:undefined});setLibrary(false);}}><img src={item.image.src} alt="" loading="lazy"/><span>{item.image.alt||item.name}</span></button>)}</div>{!matches.length&&fetched.status!=="loading"&&<p className={s.help}>No images match this search.</p>}</div>}
  </div>{pendingPlacement&&placement&&<ImagePlacement image={pendingPlacement} kind={placement} label={placementLabel||label} onClose={()=>setPendingPlacement(null)} onApply={image=>{onChange(image);setPendingPlacement(null);}}/>}</>;
}
