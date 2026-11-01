"use client";

import {blockLimits} from "@/lib/admin/article-editor-model";
import {AdminField} from "../../admin-ui";
import type {QuoteBlock} from "./block-types";
import b from "./blocks.module.css";

export function QuoteBlockEditor({block,onChange}:{block:QuoteBlock;onChange:(block:QuoteBlock)=>void}){
  return <div className={b.blockFields}>
    <AdminField label="Quote"><textarea rows={4} value={block.text} maxLength={blockLimits.quoteText} placeholder="The exact words being quoted" onChange={event=>onChange({...block,text:event.target.value})}/></AdminField>
    <div className={b.twoColumns}>
      <AdminField label="Attribution (optional)"><input value={block.attribution} maxLength={blockLimits.quoteAttribution} placeholder="Person or publication" onChange={event=>onChange({...block,attribution:event.target.value})}/></AdminField>
      <AdminField label="Role (optional)"><input value={block.role} maxLength={blockLimits.quoteAttribution} placeholder="Role or context" onChange={event=>onChange({...block,role:event.target.value})}/></AdminField>
    </div>
    <AdminField label="Source link (optional)"><input type="url" value={block.sourceUrl} maxLength={3000} placeholder="https://…" onChange={event=>onChange({...block,sourceUrl:event.target.value})}/></AdminField>
    <p className={b.hint}>The quote renders as an editorial pull quote and never adds a heading to the table of contents.</p>
  </div>;
}
