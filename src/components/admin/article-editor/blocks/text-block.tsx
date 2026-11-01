"use client";

import {RichText} from "../rich-text";
import type {TextBlock} from "./block-types";
import b from "./blocks.module.css";

export function TextBlockEditor({block,onChange}:{block:TextBlock;onChange:(block:TextBlock)=>void}){
  return <div className={b.blockFields}>
    <RichText label="Text block" value={block.text} onChange={text=>onChange({...block,text})}/>
    <p className={b.hint}>Markdown is supported: paragraphs, lists, links, inline code and tables.</p>
  </div>;
}
