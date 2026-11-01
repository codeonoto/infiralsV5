"use client";

import {ImageIcon} from "@phosphor-icons/react";
import {imagePresentations,type EditorImage,type ImageFraming} from "@/lib/admin/article-editor-model";
import {ImageField} from "../image-field";
import {FramingControls} from "../framing-controls";
import s from "../editor.module.css";
import type {ImageBlock} from "./block-types";
import b from "./blocks.module.css";

const placements=[["left","Image left"],["right","Image right"],["above","Image above"],["below","Image below"]] as const;
const defaultFraming:ImageFraming={x:50,y:50,zoom:1};

export function ImageBlockEditor({block,onChange,media}:{block:ImageBlock;onChange:(block:ImageBlock)=>void;media:EditorImage[]}){
  const presentation=block.presentation??"standard";
  return <div className={b.blockFields}>
    <ImageField label="Image" value={block.image} onChange={image=>onChange({...block,image})} media={media}/>
    {block.image?<>
      <fieldset className={s.placementPicker}><legend>Presentation</legend>{(Object.entries(imagePresentations) as [keyof typeof imagePresentations,string][]).map(([value,label])=><button key={value} type="button" aria-pressed={presentation===value} onClick={()=>onChange({...block,presentation:value})}>{label}</button>)}</fieldset>
      {presentation==="poster"?<p className={b.hint}>Poster keeps the full image uncropped at article width - best for match posters, key art and tall graphics.</p>:<>
        <fieldset className={s.placementPicker}><legend>Image placement</legend>{placements.map(([value,label])=><button key={value} type="button" aria-pressed={block.placement===value} onClick={()=>onChange({...block,placement:value})}><span className={s.layoutGlyph} data-layout={value} aria-hidden="true"><i/><i/></span>{label}</button>)}</fieldset>
        <label className={s.imageWidthControl}><span><ImageIcon size={15} aria-hidden="true"/> Image width <output>{block.width??100}%</output></span><input type="range" aria-label="Image block width" min="25" max="100" step="5" value={block.width??100} onChange={event=>onChange({...block,width:Number(event.target.value)})}/></label>
        <FramingControls value={block.framing??defaultFraming} label="inline image" disabled={false} onChange={framing=>onChange({...block,framing})}/>
        {block.framing&&<button type="button" className={s.resetFrame} onClick={()=>onChange({...block,framing:undefined})}>Reset inline framing</button>}
      </>}
    </>:<p className={b.hint}>Add an image, then choose its presentation, placement and width.</p>}
  </div>;
}

