"use client";
import Image from "next/image";
import { useEffect,useRef,useState,type PointerEvent,type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { UploadSimpleIcon,ImageIcon,XIcon,ArrowsOutCardinalIcon,ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { notify } from "@/components/ui/site-toaster";
import { studioImageViews,studioImageDefaults,studioImagePlacement,studioImageBackgrounds,type StudioImageKind,type StudioArtwork,type StudioImageSettings,type StudioImageView } from "@/lib/esports/studio-artwork";
import s from "./studio.module.css";

async function editableFile(blob:Blob){
  if(!blob.type.includes("svg"))return new File([blob],"original.webp",{type:blob.type});
  const src=URL.createObjectURL(blob);
  try{const image=new window.Image();image.src=src;await image.decode();const scale=Math.min(1,2000/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));const context=canvas.getContext("2d");if(!context)throw Error("The image editor is unavailable.");context.drawImage(image,0,0,canvas.width,canvas.height);const raster=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error("Upload this image again to adjust it.")),"image/png"));return new File([raster],"original.png",{type:"image/png"});}finally{URL.revokeObjectURL(src);}
}

function ImageCanvas({src,dimensions,view,settings,children}:{src:string;dimensions:{width:number;height:number};view:StudioImageView;settings:StudioImageSettings;children?:ReactNode}){
  const p=studioImagePlacement(dimensions,view,settings);
  return <div className={s.imageCanvas} style={{aspectRatio:`${view.width}/${view.height}`,background:studioImageBackgrounds[settings.background]}}><Image src={src} alt="" draggable={false} width={dimensions.width} height={dimensions.height} unoptimized style={{width:`${p.width/view.width*100}%`,height:`${p.height/view.height*100}%`,left:`${p.left/view.width*100}%`,top:`${p.top/view.height*100}%`}}/>{children}</div>;
}

export function StudioImageField({label,eventId,value,onChange,background,kind="logo",artwork}:{label:string;eventId:string;value?:string;background?:string;kind?:StudioImageKind;artwork?:StudioArtwork;onChange:(src:string,artwork?:StudioArtwork,variants?:Record<string,string>)=>void}){
  const input=useRef<HTMLInputElement>(null),field=useRef<HTMLDivElement>(null),drag=useRef<{x:number;y:number;clientX:number;clientY:number;width:number;height:number}|null>(null);
  const [candidate,setCandidate]=useState<{file:File;src:string}|null>(null),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[container,setContainer]=useState<HTMLElement|null>(null),[dimensions,setDimensions]=useState({width:1,height:1}),[ready,setReady]=useState(false);
  const views=studioImageViews[kind],[active,setActive]=useState(views[0].id),[settings,setSettings]=useState<Record<string,StudioImageSettings>>({}),view=views.find(v=>v.id===active)??views[0],current=settings[view.id]??studioImageDefaults(kind);
  useEffect(()=>()=>{if(candidate)URL.revokeObjectURL(candidate.src);},[candidate]);
  function open(file:File,existing=false){
    if(file.size>8*1024*1024){notify.error("Choose an image under 8 MB.");return;}
    if(!["image/png","image/jpeg","image/webp"].includes(file.type)){notify.error("Choose a still PNG, JPG or WebP image.");return;}
    setContainer(field.current?.closest<HTMLElement>('[data-studio-body]')??null);setActive(views[0].id);setReady(false);setDimensions({width:1,height:1});
    setSettings(Object.fromEntries(views.map(v=>[v.id,existing&&artwork?.views[v.id]?{...artwork.views[v.id]}:{...studioImageDefaults(kind),background:existing&&background&&background!=="transparent"?(background.includes("fff")||background.includes("f4f0")?"light":"dark"):"none"}])));
    setCandidate({file,src:URL.createObjectURL(file)});
  }
  async function adjust(){
    const source=artwork?.source??value;if(!source)return;setLoading(true);
    try{if(!source.startsWith("/")||source.startsWith("//"))throw Error("Upload this image again to adjust it.");const response=await fetch(source,{signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error("The image could not be loaded. Upload it again.");open(await editableFile(await response.blob()),true);}catch(e){notify.error(e instanceof Error?e.message:"The image could not be loaded.");}finally{setLoading(false);}
  }
  const update=(change:Partial<StudioImageSettings>)=>setSettings(old=>({...old,[view.id]:{...(old[view.id]??studioImageDefaults(kind)),...change}}));
  function startDrag(e:PointerEvent<HTMLDivElement>){if(!ready)return;const rect=e.currentTarget.getBoundingClientRect();drag.current={x:current.x,y:current.y,clientX:e.clientX,clientY:e.clientY,width:rect.width,height:rect.height};e.currentTarget.setPointerCapture(e.pointerId);}
  function moveDrag(e:PointerEvent<HTMLDivElement>){const start=drag.current;if(!start)return;update({x:Math.max(-100,Math.min(100,start.x+(e.clientX-start.clientX)/start.width*100)),y:Math.max(-100,Math.min(100,start.y+(e.clientY-start.clientY)/start.height*100))});}
  async function save(){
    if(!candidate||!ready)return;setBusy(true);
    try{const form=new FormData();form.set("image",candidate.file);form.set("adjustments",JSON.stringify({kind,views:settings}));const response=await fetch(`/api/admin/esports/media?event=${encodeURIComponent(eventId)}`,{method:"POST",body:form,signal:AbortSignal.timeout(60000)}),result=await response.json();if(!response.ok)throw Error(result.error);onChange(result.src,{source:result.source,views:structuredClone(settings)},result.variants);setCandidate(null);notify.success(`${label} added to the draft.`);}catch(e){notify.error(e instanceof Error?e.message:"The image could not be saved.");}finally{setBusy(false);}
  }
  return <div className={s.imageField} data-image-kind={kind} ref={field}><span>{label}</span><div className={s.imagePicker}>{value?<Image src={value} style={{background:background??"transparent"}} alt={label} width={88} height={64} unoptimized/>:<span className={s.imageEmpty}><ImageIcon size={24} aria-hidden="true"/></span>}<div><input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden aria-label={`Upload ${label}`} onChange={e=>{const file=e.target.files?.[0];if(file)open(file);e.target.value="";}}/><button type="button" disabled={busy||loading} onClick={()=>input.current?.click()}><UploadSimpleIcon size={16} aria-hidden="true"/>Upload image</button>{value&&<><button type="button" disabled={busy||loading} onClick={()=>void adjust()}><ArrowsOutCardinalIcon size={16} aria-hidden="true"/>{loading?"Loading…":"Adjust image"}</button><button type="button" aria-label={`Remove ${label}`} onClick={()=>onChange("")}><XIcon size={15} aria-hidden="true"/></button></>}</div></div>
    <Dialog.Root open={Boolean(candidate)} onOpenChange={open=>{if(!open&&!busy)setCandidate(null);}}><Dialog.Portal container={container}><Dialog.Overlay className={s.newOverlay}/><Dialog.Content className={s.imageDialog} aria-describedby={undefined} onEscapeKeyDown={e=>{if(busy)e.preventDefault();}}>
      <header className={s.creationHeader}><Dialog.Title>{label}</Dialog.Title><Dialog.Close asChild><button type="button" className={s.iconButton} disabled={busy} aria-label="Close image editor"><XIcon size={20} aria-hidden="true"/></button></Dialog.Close></header>
      {candidate&&<div className={s.imageEditorBody}><div className={s.imageEditorPreviews}><div className={s.imageDragArea} style={{width:`min(100%,${Math.round(420*view.width/view.height)}px)`,alignSelf:"center"}} role="group" aria-label="Image position: drag or use arrow keys" tabIndex={0} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}} onKeyDown={e=>{const step=e.shiftKey?5:1;if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();update({x:Math.max(-100,Math.min(100,current.x+(e.key==="ArrowLeft"?-step:e.key==="ArrowRight"?step:0))),y:Math.max(-100,Math.min(100,current.y+(e.key==="ArrowUp"?-step:e.key==="ArrowDown"?step:0)))});}}}>
        <ImageCanvas src={candidate.src} dimensions={dimensions} view={view} settings={current}/>
        <Image className={s.imageProbe} src={candidate.src} alt="" width={1} height={1} unoptimized onLoad={e=>{setDimensions({width:e.currentTarget.naturalWidth,height:e.currentTarget.naturalHeight});setReady(true);}} onError={()=>{setReady(false);notify.error("This image could not be opened. Choose another file.");}}/>
      </div><div className={s.imageViewTabs}>{views.map(v=><button type="button" key={v.id} aria-pressed={active===v.id} onClick={()=>setActive(v.id)}><ImageCanvas src={candidate.src} dimensions={dimensions} view={v} settings={settings[v.id]??studioImageDefaults(kind)}/><strong>{v.label}</strong></button>)}</div></div>
      <div className={s.imageEditorControls}><h3>{view.label}</h3><div className={s.feedToggle} role="group" aria-label="Image fit"><button type="button" aria-pressed={current.fit==="contain"} onClick={()=>update({fit:"contain",zoom:1,x:0,y:0})}>Fit</button><button type="button" aria-pressed={current.fit==="cover"} onClick={()=>update({fit:"cover",zoom:1,x:0,y:0})}>Fill</button></div>
        {([['zoom','Zoom',.25,4,.01],['x','Horizontal position',-100,100,1],['y','Vertical position',-100,100,1]] as const).map(([key,name,min,max,step])=><label className={s.imageRange} key={key}><span>{name}<output>{key==="zoom"?Math.round(current[key]*100)+"%":Math.round(current[key])}</output></span><input type="range" aria-label={name} min={min} max={max} step={step} value={current[key]} onChange={e=>update({[key]:Number(e.target.value)})}/></label>)}
        <div><h3>Background</h3><div className={s.feedToggle} role="group" aria-label="Image background"><button type="button" aria-pressed={current.background!=="none"} onClick={()=>update({background:current.background==="none"?"light":current.background})}>Yes</button><button type="button" aria-pressed={current.background==="none"} onClick={()=>update({background:"none"})}>No</button></div></div>
        {current.background!=="none"&&<><p>Background fills the frame. Use a transparent logo to show it behind the mark.</p><div className={s.imageBackgrounds} role="group" aria-label="Background color">{(['light','dark'] as const).map(tone=><button type="button" key={tone} aria-pressed={current.background===tone} onClick={()=>update({background:tone})}><span style={{background:studioImageBackgrounds[tone]}}/>{tone==="light"?"Light":"Dark"}</button>)}</div></>}
        <button type="button" onClick={()=>update(studioImageDefaults(kind))}><ArrowCounterClockwiseIcon size={16} aria-hidden="true"/>Reset {view.label.toLowerCase()}</button>
      </div></div>}
      <footer className={s.creationFooter}><Dialog.Close asChild><button type="button" disabled={busy}>Cancel</button></Dialog.Close><button type="button" className={s.primary} disabled={busy||!ready} onClick={()=>void save()}>{busy?"Saving…":"Save image"}</button></footer>
    </Dialog.Content></Dialog.Portal></Dialog.Root>
  </div>;
}
