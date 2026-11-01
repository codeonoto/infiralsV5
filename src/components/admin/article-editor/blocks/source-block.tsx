"use client";

import {LinkIcon} from "@phosphor-icons/react";
import type {EditorSource} from "@/lib/admin/article-editor-model";
import {validSource} from "@/lib/admin/article-editor-model";
import {AdminButton} from "../../admin-ui";
import {AdminSelect} from "../../admin-controls";
import type {SourceBlock} from "./block-types";
import b from "./blocks.module.css";

export function SourceBlockEditor({block,onChange,sources}:{block:SourceBlock;onChange:(block:SourceBlock)=>void;sources:EditorSource[]}){
  const selected=sources.find(source=>source.id===block.sourceId);
  return <div className={b.blockFields}>
    {sources.length?<>
      <AdminSelect label="Saved source" value={block.sourceId||undefined} placeholder="Choose a saved source" options={sources.map((source,index)=>({value:source.id,label:`${source.title||`Source ${index+1}`}${source.publisher?` · ${source.publisher}`:""}`}))} onChange={sourceId=>onChange({...block,sourceId})}/>
      {block.sourceId&&<div className={b.sourcePreview} data-invalid={selected&&!validSource(selected)?"true":undefined}>
        <LinkIcon size={17} aria-hidden="true"/>
        <span><strong>{selected?.title||"Unknown source"}</strong><small>{selected?.url||""}</small>{selected?.publisher&&<small>{selected.publisher}</small>}</span>
        <AdminButton variant="ghost" onClick={()=>onChange({...block,sourceId:""})} aria-label="Clear the selected source">Clear</AdminButton>
      </div>}
      {selected&&!validSource(selected)&&<p className={b.error} role="status">This source is incomplete. Fix its title and http(s) URL on the Review &amp; links tab.</p>}
    </>:<p className={b.hint}>No saved sources yet. Add a source on the Review &amp; links tab, then choose it here.</p>}
    <p className={b.hint}>Readers see the source title and publisher inline where the citation belongs.</p>
  </div>;
}
