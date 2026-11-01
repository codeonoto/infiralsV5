"use client";

import type {EditorImage} from "@/lib/admin/article-editor-model";
import {blockLimits} from "@/lib/admin/article-editor-model";
import {AdminField} from "../../admin-ui";
import {ImageField} from "../image-field";
import type {CompareBlock} from "./block-types";
import b from "./blocks.module.css";

/** Before/after slider block. Both images need alt text; the shared image field enforces it. */
export function CompareBlockEditor({block,onChange,media}:{block:CompareBlock;onChange:(block:CompareBlock)=>void;media:EditorImage[]}){
  return <div className={b.blockFields}>
    <AdminField label="Comparison title (optional)"><input value={block.title} maxLength={200} placeholder="Before and after" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
    <div className={b.twoColumns}>
      <fieldset className={b.repeatableCard}>
        <legend>Before</legend>
        <ImageField label="Before image" value={block.before} onChange={before=>onChange({...block,before})} media={media}/>
        <AdminField label="Before label"><input value={block.beforeLabel} maxLength={blockLimits.compareLabel} placeholder="Before" onChange={event=>onChange({...block,beforeLabel:event.target.value})}/></AdminField>
      </fieldset>
      <fieldset className={b.repeatableCard}>
        <legend>After</legend>
        <ImageField label="After image" value={block.after} onChange={after=>onChange({...block,after})} media={media}/>
        <AdminField label="After label"><input value={block.afterLabel} maxLength={blockLimits.compareLabel} placeholder="After" onChange={event=>onChange({...block,afterLabel:event.target.value})}/></AdminField>
      </fieldset>
    </div>
    <AdminField label="Comparison caption (optional)"><input value={block.caption} maxLength={blockLimits.imageCaption} placeholder="Explain what changed between the images" onChange={event=>onChange({...block,caption:event.target.value})}/></AdminField>
    <p className={b.hint}>Readers drag a slider to reveal the after image. Both images need alt text and every image is covered by the article&apos;s alt-text review before publishing.</p>
  </div>;
}
