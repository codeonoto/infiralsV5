/* eslint-disable @next/next/no-img-element -- Shared upload preview supports staged article media. */
"use client";

import {useContext,useRef,useState,type PointerEvent} from "react";
import {Dialog} from "radix-ui";
import {XIcon,ArrowCounterClockwiseIcon} from "@phosphor-icons/react";
import {framingStyle,imageFraming,resourceLogoStyle,setImageFraming,type EditorImage} from "@/lib/admin/article-editor-model";
import {AdminAppearanceContext} from "../use-admin-appearance";
import {AdminButton} from "../admin-ui";
import {adminSans,adminMono} from "../admin-fonts";
import {FramingControls} from "./framing-controls";
import controls from "../admin-controls.module.css";
import s from "./image-placement.module.css";

type Placement="portrait"|"logo";
export function ImagePlacement({image,kind,label,onApply,onClose}:{image:EditorImage;kind:Placement;label:string;onApply:(image:EditorImage)=>void;onClose:()=>void}){
  const appearance=useContext(AdminAppearanceContext);
  const [draft,setDraft]=useState(image);
  const drag=useRef<{x:number;y:number;frame:ReturnType<typeof imageFraming>;width:number;height:number}|null>(null);
  const crop=imageFraming(draft,"card");
  const style=kind==="logo"?resourceLogoStyle(draft):framingStyle(draft,"card");
  function start(event:PointerEvent<HTMLDivElement>){
    if(event.button!==0)return;
    const element=event.currentTarget,img=element.querySelector("img");
    if(!img?.naturalWidth)return;
    const size=element.clientWidth,cover=Math.max(size/img.naturalWidth,size/img.naturalHeight)*crop.zoom;
    drag.current={x:event.clientX,y:event.clientY,frame:crop,width:kind==="logo"?size:Math.max(0,img.naturalWidth*cover-size),height:kind==="logo"?size:Math.max(0,img.naturalHeight*cover-size)};
    element.setPointerCapture(event.pointerId);element.focus();
  }
  function move(event:PointerEvent<HTMLDivElement>){
    const origin=drag.current;if(!origin)return;
    setDraft(current=>setImageFraming(current,"card",{...origin.frame,x:origin.width>1?origin.frame.x-(event.clientX-origin.x)/origin.width*100:origin.frame.x,y:origin.height>1?origin.frame.y-(event.clientY-origin.y)/origin.height*100:origin.frame.y}));
  }
  return <Dialog.Root open onOpenChange={open=>{if(!open)onClose();}}><Dialog.Portal><Dialog.Overlay className={`${controls.overlay} ${s.overlay}`}/><Dialog.Content className={`${adminSans.variable} ${adminMono.variable} ${controls.dialog} ${s.dialog}`} data-mode={appearance.mode} style={{...appearance.style,colorScheme:appearance.mode}} onPointerDownOutside={event=>event.preventDefault()}>
    <Dialog.Title className={controls.dialogTitle}>Adjust {kind==="portrait"?"profile photo":"logo"}</Dialog.Title><Dialog.Description className={s.description}>Drag the image to position it. Use zoom or the arrow controls for smaller adjustments.</Dialog.Description><Dialog.Close className={controls.close} aria-label="Close image placement"><XIcon size={18} aria-hidden="true"/></Dialog.Close>
    <div className={s.layout}><div><div className={s.stage} data-kind={kind} tabIndex={0} role="group" aria-label={`${label} placement. Drag or use arrow keys to move.`} onPointerDown={start} onPointerMove={move} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}} onKeyDown={event=>{const delta:Record<string,[number,number]>={ArrowLeft:[5,0],ArrowRight:[-5,0],ArrowUp:[0,5],ArrowDown:[0,-5]};const step=delta[event.key];if(step){event.preventDefault();setDraft(setImageFraming(draft,"card",{...crop,x:crop.x+step[0],y:crop.y+step[1]}));}}}><img src={draft.src} alt={draft.alt||label} style={style} draggable={false}/>{kind==="portrait"&&<span className={s.circleGuide} aria-hidden="true"/>}</div><p className={s.help}>{kind==="portrait"?"The circle shows the visible profile photo. Zoom in to move a square image.":"The square shows the logo area in the public card."}</p></div>
    <div className={s.settings}><div className={s.framing}><FramingControls label={label} value={crop} disabled={false} onChange={frame=>setDraft(setImageFraming(draft,"card",frame))}/></div><AdminButton variant="ghost" icon={ArrowCounterClockwiseIcon} onClick={()=>setDraft(setImageFraming(draft,"card",{x:50,y:50,zoom:1}))}>Reset placement</AdminButton><strong className={s.previewTitle}>Card preview</strong><div className={s.card} data-kind={kind}><span className={s.previewImage}><img src={draft.src} alt="" style={style}/></span><span>{kind==="portrait"?<><small>By</small><strong>{label}</strong></>:<><strong>{label}</strong><small>App or website</small></>}</span></div></div></div>
    <footer className={s.actions}><AdminButton variant="secondary" onClick={onClose}>Cancel</AdminButton><AdminButton onClick={()=>onApply(draft)}>Apply placement</AdminButton></footer>
  </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
