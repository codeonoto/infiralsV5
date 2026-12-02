import "server-only";
import type {Metadata} from "next";
import type {ArticleWorkspace,PublishedArticle} from "../admin/article-workspace";
import {articlePublicId} from "../admin/article-editor-model";
import {findSavedAuthor} from "./author-profile";
import {contentMetadata,publicArticleRobots} from "./metadata";
import {editorialUpdateDate} from "./format";
import {siteUrl} from "../metadata";

export function publicationDates(row:PublishedArticle){
  const unchanged=row.native?.editor.publishedAt===row.article.publishedAt;
  const nativeDate=unchanged?(row.native?.content?.publishedAt??row.native?.blog?.published):undefined;
  const publishedAt=nativeDate??new Date(row.article.publishedAt+"+05:30").toISOString();
  const updatedAt=editorialUpdateDate(row.article.updatedAt)??row.updatedAt;
  return {publishedAt,updatedAt:Date.parse(updatedAt)>Date.parse(publishedAt)?updatedAt:null};
}
export function publishedMetadata(row:PublishedArticle,saved:ArticleWorkspace):Metadata{
  const a=row.article,dates=publicationDates(row),author=findSavedAuthor(a.author,saved.authors??[]),name=author?.name??a.author.replace(/\s*\([^)]*\)\s*$/,""),image=`${siteUrl}/share/article/${encodeURIComponent(articlePublicId(a.id))}`;
  const base=contentMetadata(row.path,a.title,a.summary);
  return {...base,robots:publicArticleRobots,authors:[{name}],openGraph:{...base.openGraph,type:"article",siteName:"INFIRALS",locale:"en_IN",url:`${siteUrl}${row.path}`,publishedTime:dates.publishedAt,modifiedTime:dates.updatedAt??undefined,authors:[name],images:[{url:image,width:1200,height:630,alt:a.title}]},twitter:{card:"summary_large_image",title:a.title,description:base.description??a.summary,images:[image]}};
}
