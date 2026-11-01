/* eslint-disable @next/next/no-img-element -- Selected media includes data URLs and local uploads. */
"use client";

import {useId} from "react";
import {ArrowDownIcon,ArrowUpIcon,XIcon} from "@phosphor-icons/react";
import {type EditorImage} from "@/lib/admin/article-editor-model";
import {blockLimits} from "@/lib/admin/article-editor-model";
import {AdminField} from "../../admin-ui";
import b from "./blocks.module.css";

export function imageSizeLabel(image:EditorImage){
  return image.width&&image.height?`${image.width} × ${image.height}px`:"Dimensions unavailable";
}

/** Prominent, always-visible alt field plus the optional caption and credit. */
export function ImageAltField({label,value,onChange,required=true,compact=false}:{label:string;value:EditorImage;onChange:(value:EditorImage)=>void;required?:boolean;compact?:boolean}){
  const hintId=useId();
  return <div className={b.altField}>
    <AdminField label={`${label} alt text${required?" (required)":""}`}>
      <input aria-invalid={required&&!value.alt.trim()?"true":undefined} aria-describedby={required&&!value.alt.trim()?hintId:undefined} value={value.alt} maxLength={blockLimits.imageAlt} placeholder="Describe what the image shows" onChange={event=>onChange({...value,alt:event.target.value})}/>
      {required&&!value.alt.trim()&&<small id={hintId} className={b.requiredHint}>Alt text is required before publishing.</small>}
    </AdminField>
    {!compact&&<div className={b.imageMetaRow}>
      <AdminField label="Caption (optional)"><input value={value.caption} maxLength={blockLimits.imageCaption} placeholder="Optional caption shown under the image" onChange={event=>onChange({...value,caption:event.target.value})}/></AdminField>
      <AdminField label="Credit (optional)"><input value={value.credit} maxLength={blockLimits.imageCredit} placeholder="Photographer or source credit" onChange={event=>onChange({...value,credit:event.target.value})}/></AdminField>
    </div>}
  </div>;
}

/** One image inside a gallery/slideshow/image block: thumbnail, order actions, alt/caption/credit. */
export function ImageDetails({image,index,label,onChange,onMove,onRemove,canMoveUp,canMoveDown,required=true}:{image:EditorImage;index:number;label:string;onChange:(image:EditorImage)=>void;onMove?:(direction:number)=>void;onRemove?:()=>void;canMoveUp?:boolean;canMoveDown?:boolean;required?:boolean}){
  return <div className={b.imageCard}>
    <header className={b.imageCardHeader}>
      <span className={b.imageCardThumb}><img src={image.src} alt="" loading="lazy" decoding="async"/></span>
      <span className={b.imageCardTitle}><strong>{label} {index+1}</strong><small>{imageSizeLabel(image)}</small></span>
      <span className={b.inlineActions}>
        {onMove&&<>
          <button type="button" className={b.iconButton} aria-label={`Move ${label.toLowerCase()} ${index+1} up`} disabled={!canMoveUp} onClick={()=>onMove(-1)}><ArrowUpIcon size={13} aria-hidden="true"/></button>
          <button type="button" className={b.iconButton} aria-label={`Move ${label.toLowerCase()} ${index+1} down`} disabled={!canMoveDown} onClick={()=>onMove(1)}><ArrowDownIcon size={13} aria-hidden="true"/></button>
        </>}
        {onRemove&&<button type="button" className={b.iconButton} aria-label={`Remove ${label.toLowerCase()} ${index+1}`} onClick={onRemove}><XIcon size={13} aria-hidden="true"/></button>}
      </span>
    </header>
    <ImageAltField label={`${label} ${index+1}`} value={image} onChange={onChange} required={required}/>
  </div>;
}
