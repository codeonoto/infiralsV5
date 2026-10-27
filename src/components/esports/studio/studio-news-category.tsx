"use client";
import { useRef,useState } from "react";
import type { NewsCategory } from "@/lib/esports/newsroom";
import { notify } from "@/components/ui/site-toaster";
import { StudioDialog } from "./studio-dialog";
import s from "./studio.module.css";

export function StudioNewsCategory({category,existing,busy,container,onClose,onSave}:{category:NewsCategory;existing:boolean;busy:boolean;container:HTMLElement|null;onClose:()=>void;onSave:(category:NewsCategory)=>Promise<void>}){
  const [name,setName]=useState(category.name);
  const colorRef=useRef<HTMLInputElement>(null),hexRef=useRef<HTMLInputElement>(null);
  return <StudioDialog title={existing?"Edit category":"New category"} bodyClassName={s.newsForm} container={container} onClose={onClose} applyLabel="Save category" disabled={busy} onApply={async()=>{
    const color=colorRef.current?.value??category.color;
    if(!name.trim()){notify.error("Enter a category name.");return;}
    if(hexRef.current&&!/^#[a-f0-9]{6}$/i.test(hexRef.current.value)){notify.error("Enter a six-digit hex colour.");return;}
    await onSave({...category,name:name.trim(),color});
  }}><div className={s.fields}><label>Name<input maxLength={60} value={name} onChange={event=>setName(event.target.value)}/></label><div className={s.categoryColor}><label>Colour<input ref={colorRef} type="color" aria-label="Category colour" defaultValue={category.color} onInput={event=>{if(hexRef.current)hexRef.current.value=event.currentTarget.value;}}/></label><label>Hex colour<input ref={hexRef} defaultValue={category.color} maxLength={7} onChange={event=>{if(/^#[a-f0-9]{6}$/i.test(event.target.value)&&colorRef.current)colorRef.current.value=event.target.value;}}/></label></div></div><p>Reuse this category across stories. Its colour follows every story assigned to it.</p></StudioDialog>;
}
