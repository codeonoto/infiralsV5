"use client";

import {blockLimits,type EditorImage} from "@/lib/admin/article-editor-model";
import {AdminSelect,AdminSwitch} from "../../admin-controls";
import {MediaCollectionEditor} from "./media-collection-editor";
import type {SlideshowBlock} from "./block-types";
import b from "./blocks.module.css";

const intervals=Array.from({length:14},(_,index)=>String(Math.max(blockLimits.slideshowInterval.min,2000+index*1000)));

export function SlideshowBlockEditor({block,onChange,media}:{block:SlideshowBlock;onChange:(block:SlideshowBlock)=>void;media:EditorImage[]}){
  const intervalOptions=(intervals.includes(String(block.interval))?intervals:[...intervals,String(block.interval)].sort((left,right)=>Number(left)-Number(right))).map(value=>({value,label:`${Number(value)/1000} seconds per slide`}));
  return <div className={b.blockFields}>
    <div className={b.switchRow}>
      <AdminSwitch label="Autoplay slides" checked={block.autoplay} onChange={autoplay=>onChange({...block,autoplay})}/>
      <AdminSwitch label="Show captions" checked={block.showCaptions} onChange={showCaptions=>onChange({...block,showCaptions})}/>
    </div>
    <AdminSelect label="Autoplay interval" value={String(block.interval)} options={intervalOptions} onChange={value=>onChange({...block,interval:Number(value)})} disabled={!block.autoplay}/>
    <MediaCollectionEditor images={block.images} onChange={images=>onChange({...block,images})} min={blockLimits.slideshowImages.min} max={blockLimits.slideshowImages.max} label="Slideshow" media={media}/>
    <p className={b.hint}>Autoplay is on by default. The reader page always shows pause, previous, next and slide dots, and pauses when the reader hovers, focuses, scrolls away or leaves the tab.</p>
  </div>;
}
