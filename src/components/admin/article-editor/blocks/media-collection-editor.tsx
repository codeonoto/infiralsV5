"use client";

import {useState} from "react";
import {ImagesIcon} from "@phosphor-icons/react";
import type {EditorImage} from "@/lib/admin/article-editor-model";
import {AdminEmpty} from "../../admin-ui";
import {AddMediaButton,MediaPicker} from "./media-picker";
import {ImageDetails} from "./image-details";
import b from "./blocks.module.css";

/** Shared ordered image list used by the gallery and slideshow blocks. */
export function MediaCollectionEditor({images,onChange,min,max,label,media}:{images:EditorImage[];onChange:(images:EditorImage[])=>void;min:number;max:number;label:string;media:EditorImage[]}){
  const [picking,setPicking]=useState(false);
  const [message,setMessage]=useState("");
  const atMax=images.length>=max;
  function patch(index:number,image:EditorImage){onChange(images.map((row,rowIndex)=>rowIndex===index?image:row));}
  function move(index:number,direction:number){
    const next=index+direction;
    if(next<0||next>=images.length)return;
    const result=[...images];
    [result[index],result[next]]=[result[next],result[index]];
    onChange(result);
    setMessage(`${label} moved ${direction<0?"up":"down"}.`);
  }
  function remove(index:number){onChange(images.filter((_,rowIndex)=>rowIndex!==index));setMessage(`${label} removed.`);}
  return <div className={b.collection}>
    <span className={b.sr} role="status">{message}</span>
    <div className={b.collectionToolbar}>
      <span className={b.collectionCount}><ImagesIcon size={17} aria-hidden="true"/>{images.length} of {max} {label.toLowerCase()} images<small>Minimum {min} before publishing</small></span>
      {!picking&&<AddMediaButton disabled={atMax} onClick={()=>setPicking(true)}>{atMax?`${max} image limit reached`:"Add images"}</AddMediaButton>}
    </div>
    {picking&&<MediaPicker label={label} media={media} limit={max-images.length} existingSrcs={images.map(image=>image.src)} onSelect={selected=>{onChange([...images,...selected]);setPicking(false);setMessage(selected.length===1?`${label} image added.`:`${selected.length} ${label.toLowerCase()} images added.`);}} onCancel={()=>setPicking(false)}/>}
    {images.length?<div className={b.collectionList}>{images.map((image,index)=><ImageDetails key={`${image.src.slice(-32)}-${index}`} image={image} index={index} label={label} onChange={next=>patch(index,next)} onMove={direction=>move(index,direction)} canMoveUp={index>0} canMoveDown={index<images.length-1} onRemove={()=>remove(index)} required/>)}</div>:<AdminEmpty title={`No ${label.toLowerCase()} images yet`} detail={`Add at least ${min} images with alt text for every image.`} icon={ImagesIcon}/>}
    {images.length>0&&images.length<min&&<p className={b.error} role="status">Add at least {min} images — this block has {images.length}.</p>}
    <p className={b.hint}>Every image needs alt text before the article can be published. Captions and credits appear under each image.</p>
  </div>;
}
