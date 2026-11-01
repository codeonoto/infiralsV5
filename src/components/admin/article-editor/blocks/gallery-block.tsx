"use client";

import {galleryLayouts,type GalleryLayout} from "@/lib/admin/article-editor-model";
import {AdminSelect} from "../../admin-controls";
import {MediaCollectionEditor} from "./media-collection-editor";
import type {GalleryBlock} from "./block-types";
import b from "./blocks.module.css";

export function GalleryBlockEditor({block,onChange,media}:{block:GalleryBlock;onChange:(block:GalleryBlock)=>void;media:import("@/lib/admin/article-editor-model").EditorImage[]}){
  return <div className={b.blockFields}>
    <AdminSelect label="Gallery layout" value={block.layout} options={Object.entries(galleryLayouts).map(([value,label])=>({value,label}))} onChange={value=>onChange({...block,layout:value as GalleryLayout})}/>
    <MediaCollectionEditor images={block.images} onChange={images=>onChange({...block,images})} min={2} max={10} label="Gallery" media={media}/>
  </div>;
}
