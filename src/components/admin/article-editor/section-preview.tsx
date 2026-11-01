"use client";

import {ArticleSectionContent,type ArticleBlockContext} from "@/components/content/article-blocks";
import type {ArticleKind,EditorSection,EditorSource} from "@/lib/admin/article-editor-model";
import type {RoomArticle} from "@/lib/admin/article-room";
import s from "./section-preview.module.css";

export type {ArticleBlockContext} from "@/components/content/article-blocks";

/** Fallback so the admin preview keeps working before a draft has sources or related cards. */
export const emptyBlockContext:ArticleBlockContext={sources:[],related:[],kind:"news"};

/** Related-card payload built from the Article Room list for in-body "related" blocks. */
export function buildBlockContext(articles:RoomArticle[],sources:EditorSource[],kind:ArticleKind):ArticleBlockContext{
  return {
    sources,
    kind,
    related:articles.flatMap(row=>{
      if(!row.path)return [];
      const banner=row.publishedEditor?.banner??row.editor?.banner??null;
      return [{
        id:row.id,
        path:row.path,
        title:row.title,
        summary:row.summary,
        topic:row.topic,
        kind:row.kind,
        hero:banner?{src:banner.src,alt:banner.alt,caption:banner.caption,credit:banner.credit,...(banner.width?{width:banner.width}:{}),...(banner.height?{height:banner.height}:{})}:null,
      }];
    }),
  };
}

/**
 * Editor/preview bridge to the shared public block renderer.
 * The article page and the editor render the exact same component tree.
 */
export function SectionPreview({section,context=emptyBlockContext}:{section:EditorSection;context?:ArticleBlockContext}){
  return <div className={s.section} data-blocks={section.blocks?.length??0}>
    <ArticleSectionContent section={section} context={context}/>
  </div>;
}
