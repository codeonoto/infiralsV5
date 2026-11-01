"use client";

import {useState} from "react";
import {CardsIcon,XIcon} from "@phosphor-icons/react";
import {blockLimits} from "@/lib/admin/article-editor-model";
import type {RoomArticle} from "@/lib/admin/article-room";
import {AdminBadge,AdminField} from "../../admin-ui";
import type {RelatedBlock} from "./block-types";
import b from "./blocks.module.css";

/** In-body related cards only resolve published articles, so unpublished drafts are not offered. */
export function RelatedBlockEditor({block,onChange,articles,articleId}:{block:RelatedBlock;onChange:(block:RelatedBlock)=>void;articles:RoomArticle[];articleId:string}){
  const [query,setQuery]=useState("");
  const choices=articles.filter(row=>!!row.path&&row.id!==articleId);
  const matches=choices.filter(row=>!query.trim()||`${row.title} ${row.topic} ${row.kind}`.toLowerCase().includes(query.trim().toLowerCase()));
  const atLimit=block.ids.length>=blockLimits.relatedIds;
  function toggle(id:string){
    onChange({...block,ids:block.ids.includes(id)?block.ids.filter(value=>value!==id):atLimit?block.ids:[...block.ids,id]});
  }
  return <div className={b.blockFields}>
    <AdminField label="Related block title (optional)"><input value={block.title} maxLength={200} placeholder="Read next" onChange={event=>onChange({...block,title:event.target.value})}/></AdminField>
    <div className={b.repeatableHeader}><strong>Choose published articles</strong><AdminBadge tone={atLimit?"warning":"neutral"}>{block.ids.length}/{blockLimits.relatedIds}</AdminBadge></div>
    <AdminField label="Search published articles"><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Find an article…"/></AdminField>
    {!choices.length?<p className={b.hint}>No published articles are available yet. Publish an article first, then add it here.</p>:<div className={b.relatedChoices}>{matches.map(row=><label key={row.id} className={b.relatedChoice} data-selected={block.ids.includes(row.id)}><input type="checkbox" checked={block.ids.includes(row.id)} disabled={!block.ids.includes(row.id)&&atLimit} onChange={()=>toggle(row.id)}/><span><strong>{row.title}</strong><small>{row.kind} · {row.topic}{row.path?` · ${row.path}`:""}</small></span></label>)}</div>}
    {block.ids.length?<ul className={b.selectedList}>{block.ids.map(id=>{const row=articles.find(item=>item.id===id);return <li key={id}><CardsIcon size={15} aria-hidden="true"/><span>{row?.title??id}</span><button type="button" aria-label={`Remove ${row?.title??"related article"}`} onClick={()=>toggle(id)}><XIcon size={13} aria-hidden="true"/></button></li>;})}</ul>:<p className={b.hint}>Choose up to {blockLimits.relatedIds} published articles to show as in-body cards.</p>}
  </div>;
}
