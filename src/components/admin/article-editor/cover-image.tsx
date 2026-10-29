/* eslint-disable @next/next/no-img-element -- Supports local data URLs and independently framed session previews. */
"use client";

import {ImageIcon} from "@phosphor-icons/react";
import {framingStyle,type CoverFrame,type EditorImage} from "@/lib/admin/article-editor-model";
import s from "./editor.module.css";

export function CoverImage({image,frame="card",className="",alt}:{image:EditorImage|null;frame?:CoverFrame;className?:string;alt?:string}){
  return <div className={`${s.coverFrame} ${className}`} data-frame={frame}>
    {image?<img src={image.src} alt={alt??image.alt} style={framingStyle(image,frame)} draggable={false}/>:<span className={s.coverPlaceholder}><ImageIcon size={30} weight="duotone" aria-hidden="true"/><span>No cover image</span></span>}
  </div>;
}
