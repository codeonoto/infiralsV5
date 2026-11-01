"use client";

import {useRef,useState,type PointerEvent} from "react";
import {ArrowsOutCardinalIcon,ArrowCounterClockwiseIcon,CropIcon,ImageIcon} from "@phosphor-icons/react";
import {coverFrames,imageFraming,setImageFraming,type CoverFrame,type EditorImage} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminPanel} from "../admin-ui";
import {CoverImage} from "./cover-image";
import {ImageField} from "./image-field";
import {FramingControls} from "./framing-controls";
import b from "./blocks/blocks.module.css";
import s from "./editor.module.css";

export function BannerEditor({image,onChange,media,title}:{image:EditorImage|null;onChange:(image:EditorImage|null)=>void;media:EditorImage[];title:string}){
  const [frame,setFrame]=useState<CoverFrame>("banner");
  const drag=useRef<{x:number;y:number;startX:number;startY:number;overflowX:number;overflowY:number}|null>(null);
  const crop=imageFraming(image,frame);
  function start(event:PointerEvent<HTMLDivElement>){
    if(!image)return;
    event.preventDefault();
    const bounds=event.currentTarget.getBoundingClientRect(),img=event.currentTarget.querySelector("img");
    if(!img?.naturalWidth)return;
    const scale=Math.max(bounds.width/img.naturalWidth,bounds.height/img.naturalHeight)*crop.zoom;
    drag.current={x:crop.x,y:crop.y,startX:event.clientX,startY:event.clientY,overflowX:img.naturalWidth*scale-bounds.width,overflowY:img.naturalHeight*scale-bounds.height};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event:PointerEvent<HTMLDivElement>){
    const origin=drag.current;if(!origin||!image)return;
    event.preventDefault();
    onChange(setImageFraming(image,frame,{...crop,x:origin.overflowX>1?origin.x-(event.clientX-origin.startX)/origin.overflowX*100:crop.x,y:origin.overflowY>1?origin.y-(event.clientY-origin.startY)/origin.overflowY*100:crop.y}));
  }
  return <div className={s.bannerWorkspace}>
    <div className={s.framingPanel}>
      <div className={s.workspaceHeading}><div><h2>Compose the cover</h2><p>One image. A separate crop for every placement.</p></div><CropIcon size={24} weight="duotone" aria-hidden="true"/></div>
      <div className={s.frameTabs} role="group" aria-label="Cover frame">{(Object.keys(coverFrames) as CoverFrame[]).map(id=><button type="button" key={id} aria-pressed={frame===id} onClick={()=>setFrame(id)}>{coverFrames[id].label}<small>{id==="banner"?"Fixed height":id==="card"?"16:9":"2.6:1"}</small></button>)}</div>
      <div className={s.cropStage}>
        <div className={s.cropCanvas} data-frame={frame} onDragStart={event=>event.preventDefault()} onPointerDown={start} onPointerMove={move} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}} aria-label={`${coverFrames[frame].label} crop preview`}>
          <CoverImage image={image} frame={frame}/>
          {image&&<><div className={s.cropGuides} aria-hidden="true"/><span className={s.dragHint}><ArrowsOutCardinalIcon size={14} aria-hidden="true"/>Drag to position</span></>}
        </div>
        <div className={s.frameCaption}><span>{coverFrames[frame].note}</span><AdminButton variant="ghost" icon={ArrowCounterClockwiseIcon} disabled={!image} onClick={()=>image&&onChange(setImageFraming(image,frame,{x:50,y:50,zoom:1}))}>Reset frame</AdminButton></div>
      </div>
      <FramingControls value={crop} disabled={!image} label={coverFrames[frame].label.toLowerCase()} onChange={next=>image&&onChange(setImageFraming(image,frame,next))}/>
      <div className={s.frameThumbnails}>{(Object.keys(coverFrames) as CoverFrame[]).map(id=><button key={id} type="button" aria-label={`Edit ${coverFrames[id].label.toLowerCase()} frame`} aria-pressed={id===frame} onClick={()=>setFrame(id)}><CoverImage image={image} frame={id}/><span>{coverFrames[id].label}</span></button>)}</div>
      <p className={s.help}>Framing changes the preview, keeping your original image intact. Each placement keeps its own position and zoom.</p>
    </div>
    <div className={s.stack}><AdminPanel title="Cover image" icon={ImageIcon}><ImageField label="Banner image" value={image} onChange={onChange} media={media} compact/>{image&&!image.alt.trim()&&<p className={b.requiredHint} role="status">Cover image alt text is required before publishing. It starts from the file name — edit it to describe the image.</p>}{image&&image.alt.trim()&&<p className={s.help}>Alt text is filled from the file name and kept editable. It describes the cover for screen readers and search.</p>}</AdminPanel><div className={s.cardMock}><CoverImage image={image}/><div><small>Listing card preview</small><h3>{title||"Your article title"}</h3><p>The listing card uses its own crop.</p></div></div></div>
  </div>;
}
