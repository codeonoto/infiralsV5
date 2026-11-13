import {articleBylineDate,formatContentDate} from "@/lib/content/format";
import type {PublicAuthorProfile} from "@/lib/content/author-profile";
import {AuthorByline} from "./author-byline";
import {PreferredSource} from "./preferred-source";
import g from "../dev/content-c1/guide-article.module.css";
import c from "./content.module.css";

/** Shared metadata cards for News, Blogs and Guides, including editor previews. */
export function ArticleMetadata({kind,publishedAt,coverageDate,showPublishedTime=false,names,profiles,readingMinutes,updatedAt}:{kind:"news"|"blog"|"guide";publishedAt:string;coverageDate?:string;showPublishedTime?:boolean;names:string[];profiles?:PublicAuthorProfile[];readingMinutes:number;updatedAt?:string|null}){
  const date=articleBylineDate({kind,publishedAt,coverageDate,showPublishedTime});
  const showUpdated=!!updatedAt&&Number.isFinite(Date.parse(updatedAt))&&Date.parse(updatedAt)>Date.parse(publishedAt)+60000;
  return <><dl className={`${g.meta} ${c.byline} ${c.metaCards}`}>
    <AuthorByline className={c.metaCard} names={names} profiles={profiles}/>
    {date.value&&<div className={c.metaCard}><dt>{date.label}</dt><dd><time dateTime={date.value}>{date.text}</time></dd></div>}
    <div className={c.metaCard}><dt>Read time</dt><dd>{readingMinutes} min</dd></div>
    {showUpdated&&<div className={c.metaCard} data-updated="true"><dt>Last updated</dt><dd><time dateTime={updatedAt!}>{formatContentDate(updatedAt!)}</time></dd></div>}
  </dl><PreferredSource /></>;
}
