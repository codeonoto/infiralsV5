import "server-only";
import type {Metadata} from "next";
import type {ArticleWorkspace,PublishedArticle} from "../admin/article-workspace";
import {articlePublicId} from "../admin/article-editor-model";
import {findSavedAuthor} from "./author-profile";
import {contentMetadata} from "./metadata";
import {siteUrl} from "../metadata";

export function publicationDates(row:PublishedArticle){
  const unchanged=row.native?.editor.publishedAt===row.article.publishedAt;
  return {publishedAt:unchanged?(row.native?.content?.publishedAt??row.native?.blog?.published??new Date(row.article.publishedAt+"+05:30").toISOString()):new Date(row.article.publishedAt+"+05:30").toISOString(),updatedAt:row.updatedAt};
}
export function publishedMetadata(row:PublishedArticle,saved:ArticleWorkspace):Metadata{
  const a=row.article,dates=publicationDates(row),author=findSavedAuthor(a.author,saved.authors??[]),name=author?.name??a.author.replace(/\s*\([^)]*\)\s*$/,""),image=`${siteUrl}/share/article/${encodeURIComponent(articlePublicId(a.id))}`;
  const base=contentMetadata(row.path,a.title,a.summary);
  return {...base,authors:[{name}],openGraph:{...base.openGraph,type:"article",siteName:"INFIRALS",url:`${siteUrl}${row.path}`,publishedTime:dates.publishedAt,modifiedTime:dates.updatedAt,authors:[name],images:[{url:image,width:1200,height:630,alt:a.title}]},twitter:{card:"summary_large_image",title:a.title,description:a.summary,images:[image]}};
}
