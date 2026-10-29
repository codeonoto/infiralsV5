/* eslint-disable @next/next/no-img-element -- Local images retain their natural aspect ratio, including tall images. */
"use client";

import {RichPreview} from "./rich-text";
import {Nunito_Sans} from "next/font/google";
import {ImageCredit} from "@/components/content/image-credit";
import {CodeBlock} from "@/components/content/code-block";
import content from "@/components/content/content.module.css";
import type {EditorSection} from "@/lib/admin/article-editor-model";
import s from "./section-preview.module.css";
const readingFont=Nunito_Sans({subsets:["latin"],variable:"--font-guide",display:"swap"});

export function SectionPreview({section}:{section:EditorSection}){
  return <div className={`${readingFont.variable} ${s.section}`}><div className={s.layout} data-placement={section.placement}>
    {section.image&&<figure style={{width:`${section.imageWidth??100}%`}}><div className={s.image}><img src={section.image.src} alt={section.image.alt}/><ImageCredit credit={section.image.credit}/></div>{section.image.caption&&<figcaption>{section.image.caption}</figcaption>}</figure>}
    <div className={s.text}><RichPreview value={section.text}/></div>
  </div>{!!section.codeBlocks?.length&&<div className={`${content.content} ${s.codePreview}`}><div className={content.readingBody}>{section.codeBlocks.map(block=><CodeBlock key={block.id} caption={block.caption} language={block.language||"text"} text={block.text}/>)}</div></div>}</div>;
}
