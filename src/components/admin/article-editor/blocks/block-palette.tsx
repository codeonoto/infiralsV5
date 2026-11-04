"use client";

import {blockLimits,type EditorBlockType} from "@/lib/admin/article-editor-model";
import {blockPalette} from "./block-meta";
import b from "./blocks.module.css";

/** Add any supported article block. */
export function BlockPalette({onAdd,count,disabled=false}:{onAdd:(type:EditorBlockType)=>void;count:number;disabled?:boolean}){
  const atLimit=count>=blockLimits.blocksPerSection;
  return <section className={b.palette} aria-label="Add a content block">
    <header className={b.paletteHeader}><strong>Add a block</strong><span className={b.hint}>{count} of {blockLimits.blocksPerSection} blocks in this section</span></header>
    <div className={b.paletteGrid}>{blockPalette.map(item=><button key={item.type} type="button" disabled={disabled||atLimit} onClick={()=>onAdd(item.type)} aria-label={`Add ${item.label} block`} title={item.description}><item.icon size={19} weight="duotone" aria-hidden="true"/><span><strong>{item.label}</strong><small>{item.description}</small></span></button>)}</div>
    {atLimit&&<p className={b.error} role="status">This section has the maximum of {blockLimits.blocksPerSection} blocks. Split it into another section to keep building.</p>}
  </section>;
}
