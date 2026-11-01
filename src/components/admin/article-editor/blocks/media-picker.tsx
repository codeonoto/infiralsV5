/* eslint-disable @next/next/no-img-element -- Media library previews include local data URLs. */
"use client";

import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import {ArrowClockwiseIcon,CheckCircleIcon,CheckIcon,ImagesIcon,MagnifyingGlassIcon,UploadSimpleIcon,XIcon} from "@phosphor-icons/react";
import type {EditorImage} from "@/lib/admin/article-editor-model";
import {altFromImageName} from "@/lib/admin/article-editor-model";
import {AdminBadge,AdminButton} from "../../admin-ui";
import {AdminSelect} from "../../admin-controls";
import {editorImageFromLibrary,uploadArticleImage,articleImageAccept} from "./image-utils";
import b from "./blocks.module.css";

export type MediaLibraryItem={src:string;alt:string;caption:string;credit:string;width?:number;height?:number;name:string;origin:string};
type LibraryState={items:MediaLibraryItem[];status:"loading"|"ready"|"error";error:string};

let cachedLibrary:LibraryState|null=null;
let pendingLibrary:Promise<LibraryState>|null=null;

function libraryItem(value:unknown):MediaLibraryItem|null{
  if(!value||typeof value!=="object")return null;
  const row=value as Record<string,unknown>;
  if(typeof row.src!=="string"||!row.src)return null;
  const number=(key:string)=>typeof row[key]==="number"&&Number.isFinite(row[key] as number)&&(row[key] as number)>0?(row[key] as number):undefined;
  return {
    src:row.src,
    alt:typeof row.alt==="string"?row.alt:"",
    caption:typeof row.caption==="string"?row.caption:"",
    credit:typeof row.credit==="string"?row.credit:"",
    name:typeof row.name==="string"&&row.name?row.name:row.src.split("/").pop()??"Article image",
    origin:typeof row.origin==="string"?row.origin:"library",
    width:number("width"),
    height:number("height"),
  };
}

async function loadLibrary(force=false):Promise<LibraryState>{
  if(force){cachedLibrary=null;pendingLibrary=null;}
  if(cachedLibrary)return cachedLibrary;
  if(!pendingLibrary)pendingLibrary=fetch("/api/admin/articles/media",{cache:"no-store"})
    .then(async response=>{
      const body=await response.json().catch(()=>null) as {items?:unknown;error?:unknown}|null;
      if(!response.ok)throw Error(typeof body?.error==="string"?body.error:"The media library could not be loaded.");
      const items=Array.isArray(body?.items)?body.items.map(libraryItem).filter((item):item is MediaLibraryItem=>item!==null):[];
      cachedLibrary={items,status:"ready",error:""};
      return cachedLibrary;
    })
    .catch(error=>{
      cachedLibrary={items:[],status:"error",error:error instanceof Error?error.message:"The media library could not be loaded."};
      return cachedLibrary;
    })
    .finally(()=>{pendingLibrary=null;});
  return pendingLibrary;
}

/** Cached media-library request shared by ImageField and the multi-image picker. */
export function useArticleMediaLibrary(active:boolean){
  const [state,setState]=useState<LibraryState>(cachedLibrary??{items:[],status:"loading",error:""});
  const [reloadTick,setReloadTick]=useState(0);
  useEffect(()=>{
    if(!active)return;
    let live=true;
    void loadLibrary(reloadTick>0).then(next=>{if(live)setState(next);});
    return()=>{live=false;};
  },[active,reloadTick]);
  const reload=useCallback(()=>{cachedLibrary=null;setState({items:[],status:"loading",error:""});setReloadTick(value=>value+1);},[]);
  return {...state,reload};
}

function editorImageLabel(image:EditorImage){
  if(image.alt.trim())return image.alt;
  try{return decodeURIComponent(image.src.split("/").pop()??"")||"Article image";}catch{return "Article image";}
}

export function MediaPicker({label,media=[],multiple=true,limit,existingSrcs=[],onSelect,onCancel}:{label:string;media?:EditorImage[];multiple?:boolean;limit?:number;existingSrcs?:string[];onSelect:(images:EditorImage[])=>void;onCancel:()=>void}){
  const library=useArticleMediaLibrary(true);
  const [query,setQuery]=useState(""),[selected,setSelected]=useState<EditorImage[]>([]),[uploading,setUploading]=useState(false),[error,setError]=useState("");
  const [source,setSource]=useState<"all"|"uploads"|"bundled">("all");
  const [sort,setSort]=useState<"name"|"largest">("name");
  const input=useRef<HTMLInputElement>(null);

  const merged=useMemo(()=>{
    const map=new Map<string,EditorImage>();
    for(const item of library.items){
      if(existingSrcs.includes(item.src))continue;
      map.set(item.src,editorImageFromLibrary(item,"Article image"));
    }
    for(const item of media){
      if(existingSrcs.includes(item.src)||map.has(item.src))continue;
      map.set(item.src,{...item,alt:item.alt?.trim()||altFromImageName(item.src,"Article image")});
    }
    return Array.from(map.values());
  },[library.items,media,existingSrcs]);

  const matches=useMemo(()=>{
    const needle=query.trim().toLowerCase();
    const uploaded=(item:EditorImage)=>item.src.startsWith("data:image/")||item.src.startsWith("/article-media/");
    const filtered=merged.filter(item=>source==="all"||(source==="uploads"?uploaded(item):!uploaded(item)));
    const byName=filtered.filter(item=>!needle||`${item.alt} ${item.caption} ${item.src}`.toLowerCase().includes(needle));
    return [...byName].sort((a,b)=>{
      if(sort==="largest")return (b.width??0)*(b.height??0)-(a.width??0)*(a.height??0);
      return editorImageLabel(a).localeCompare(editorImageLabel(b),undefined,{sensitivity:"base"});
    });
  },[merged,query,source,sort]);

  const room=limit===undefined?Infinity:Math.max(0,limit-selected.length);

  function toggle(item:EditorImage){
    if(!multiple){onSelect([item]);return;}
    setSelected(current=>current.some(row=>row.src===item.src)?current.filter(row=>row.src!==item.src):room<=0?current:[...current,item]);
  }

  async function upload(files:FileList|null){
    if(!files?.length)return;
    const list=Array.from(files);
    setUploading(true);setError("");
    try{
      const uploaded:EditorImage[]=[];
      for(const file of list)uploaded.push(await uploadArticleImage(file));
      const allowed=limit===undefined?uploaded:uploaded.slice(0,room);
      if(!allowed.length)setError(`Remove an image first — this picker takes at most ${limit??0}.`);
      else setSelected(current=>[...current,...allowed]);
      if(allowed.length<uploaded.length)setError(`Only ${allowed.length} of ${uploaded.length} images were added because of the ${limit} image limit.`);
    }catch(uploadError){setError(uploadError instanceof Error?uploadError.message:"The image could not be added.");}
    finally{setUploading(false);if(input.current)input.current.value="";}
  }

  const count=selected.length;
  return <div className={b.mediaPicker} aria-label={`${label} picker`}>
    <header className={b.mediaPickerHeader}>
      <span><ImagesIcon size={18} aria-hidden="true"/><strong>{label}</strong></span>
      <div className={b.mediaPickerTools}>
        <AdminBadge tone={count?"accent":"neutral"}>{count} selected</AdminBadge>
        <AdminButton variant="ghost" icon={XIcon} onClick={onCancel} aria-label={`Close ${label} picker`}/>
      </div>
    </header>
    <div className={b.mediaPickerControls}>
      <label className={b.mediaSearch}><MagnifyingGlassIcon size={16} aria-hidden="true"/><input type="search" aria-label={`Search ${label}`} value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search by description or file name…"/></label>
      <div className={b.mediaFilters}>
        <AdminSelect label="Source" value={source} onChange={value=>setSource(value as typeof source)} options={[{value:"all",label:"All images"},{value:"uploads",label:"Uploads & media"},{value:"bundled",label:"Bundled artwork"}]}/>
        <AdminSelect label="Sort" value={sort} onChange={value=>setSort(value as typeof sort)} options={[{value:"name",label:"Name A-Z"},{value:"largest",label:"Largest first"}]}/>
      </div>
      <AdminButton variant="ghost" icon={ArrowClockwiseIcon} aria-label="Refresh media library" onClick={library.reload}>Refresh</AdminButton>
      <AdminButton variant="secondary" icon={UploadSimpleIcon} disabled={uploading} aria-busy={uploading} onClick={()=>input.current?.click()}>{uploading?"Reading images…":"Upload images"}</AdminButton>
      <input hidden multiple ref={input} type="file" accept={articleImageAccept} aria-label={`Upload ${label}`} onChange={event=>void upload(event.target.files)}/>
    </div>
    <p className={b.hint}>{library.items.length} images in the shared library · {matches.length} shown{source!=="all"?" · filtered":""}.</p>
    {library.status==="error"&&<p className={b.hint} role="status">Media library unavailable ({library.error}). You can still upload new images.</p>}
    {library.status==="loading"&&<p className={b.hint} role="status">Loading the media library…</p>}
    {!matches.length&&library.status!=="loading"?<p className={b.hint}>No images match this search. Upload an image to add it.</p>:<div className={b.pickerGrid}>{matches.map(item=><button type="button" key={item.src} className={b.pickerItem} aria-pressed={selected.some(row=>row.src===item.src)} aria-label={`${selected.some(row=>row.src===item.src)?"Remove":"Add"} ${editorImageLabel(item)}`} onClick={()=>toggle(item)}><span className={b.pickerThumb}><img src={item.src} alt="" loading="lazy" decoding="async"/>{selected.some(row=>row.src===item.src)&&<span className={b.pickerCheck}><CheckIcon size={15} weight="bold" aria-hidden="true"/></span>}</span><span className={b.pickerMeta}><strong>{editorImageLabel(item)}</strong><small>{item.width&&item.height?`${item.width} × ${item.height}px · `:""}{item.src.startsWith("data:")?"Uploaded file":item.src.split("/").pop()}</small></span></button>)}</div>}
    {error&&<p className={b.error} role="alert">{error}</p>}
    <footer className={b.mediaPickerFooter}>
      <span className={b.hint}>{limit===undefined?"Select any number of images.":`Choose up to ${limit} image${limit===1?"":"s"}; ${count} selected.`}</span>
      <div className={b.inlineActions}>
        <AdminButton variant="ghost" onClick={onCancel}>Cancel</AdminButton>
        <AdminButton icon={CheckCircleIcon} disabled={!count} onClick={()=>onSelect(selected)}>{count?`Add ${count} image${count===1?"":"s"}`:"Add images"}</AdminButton>
      </div>
    </footer>
  </div>;
}

/** Small inline “add images” trigger used by the gallery and slideshow block editors. */
export function AddMediaButton({children,onClick,disabled=false}:{children?:string;onClick:()=>void;disabled?:boolean}){
  return <AdminButton variant="secondary" icon={ImagesIcon} disabled={disabled} onClick={onClick}>{children??"Add images"}</AdminButton>;
}
