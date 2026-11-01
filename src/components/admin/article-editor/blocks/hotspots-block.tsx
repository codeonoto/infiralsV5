"use client";

import {PlusIcon,TrashIcon} from "@phosphor-icons/react";
import type {EditorImage} from "@/lib/admin/article-editor-model";
import {blockLimits} from "@/lib/admin/article-editor-model";
import {AdminButton,AdminField} from "../../admin-ui";
import {ImageField} from "../image-field";
import type {HotspotsBlock} from "./block-types";
import b from "./blocks.module.css";

export function HotspotsBlockEditor({block,onChange,media}:{block:HotspotsBlock;onChange:(block:HotspotsBlock)=>void;media:EditorImage[]}){
  function patch(index:number,fields:Partial<HotspotsBlock["points"][number]>){onChange({...block,points:block.points.map((point,itemIndex)=>itemIndex===index?{...point,...fields}:point)});}
  return <div className={b.blockFields}>
    <AdminField label="Heading (optional)"><input value={block.title} maxLength={blockLimits.hotspotsTitle} placeholder="Annotated image" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
    <ImageField label="Image" value={block.image} onChange={image=>onChange({...block,image})} media={media}/>
    <div className={b.repeatableHeader}><strong>Points <span className={b.hint}>{block.points.length}/{blockLimits.hotspots}</span></strong><AdminButton variant="secondary" icon={PlusIcon} disabled={!block.image||block.points.length>=blockLimits.hotspots} onClick={()=>onChange({...block,points:[...block.points,{id:crypto.randomUUID(),x:50,y:50,label:"",text:"",href:""}]})}>Add point</AdminButton></div>
    {!block.points.length&&<p className={b.hint}>Add the image first, then place numbered points. X/Y are percentages from the top-left of the image.</p>}
    <div className={b.repeatableList}>{block.points.map((point,index)=><fieldset key={point.id} className={b.repeatableCard}>
      <legend>Point {index+1}</legend>
      <div className={b.repeatableActions}><AdminButton variant="ghost" icon={TrashIcon} aria-label={`Remove hotspot point ${index+1}`} onClick={()=>onChange({...block,points:block.points.filter((_,itemIndex)=>itemIndex!==index)})}/></div>
      <label className={b.sliderField}><span>Horizontal position <output>{Math.round(point.x)}%</output></span><input type="range" min="0" max="100" step="1" value={point.x} onChange={event=>patch(index,{x:Number(event.target.value)})}/></label>
      <label className={b.sliderField}><span>Vertical position <output>{Math.round(point.y)}%</output></span><input type="range" min="0" max="100" step="1" value={point.y} onChange={event=>patch(index,{y:Number(event.target.value)})}/></label>
      <AdminField label="Label"><input value={point.label} maxLength={blockLimits.hotspotLabel} placeholder="Stage 2 - Erangel" onChange={event=>patch(index,{label:event.target.value})}/></AdminField>
      <AdminField label="Details (optional)"><textarea rows={2} value={point.text} maxLength={blockLimits.hotspotText} placeholder="What happened here?" onChange={event=>patch(index,{text:event.target.value})}/></AdminField>
      <AdminField label="Link (optional)"><input type="url" value={point.href} placeholder="https://example.com" onChange={event=>patch(index,{href:event.target.value})}/></AdminField>
    </fieldset>)}</div>
  </div>;
}

