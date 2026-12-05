import {publicationDates} from "@/lib/content/published-metadata";
import {topicLabels,type ContentTopic} from "@/lib/content/types";
import type {ArticleWorkspace,PublishedArticle} from "@/lib/admin/article-workspace";
import {publicAuthorProfiles,findSavedAuthor} from "@/lib/content/author-profile";
import {authorLabel,relatedBlockIds} from "@/lib/admin/article-editor-model";
import {relatedCardsFor} from "@/lib/content/published-workspace";
import {PublicArticlePreview} from "../admin/article-editor/public-preview";
import {articleSchema,breadcrumbSchema,serializeSchema} from "@/lib/seo";
import Link from "next/link";
import {localPilotRepository} from "@/lib/esports/staged-event-server";
import s from "./published-article-coverage.module.css";

export async function PublishedArticlePage({row,saved}:{row:PublishedArticle;saved:ArticleWorkspace}){
  const a=row.article,author=findSavedAuthor(a.author,saved.authors??[]),topic=saved.topics.find(t=>t.kind===a.kind&&t.id===a.topic);
  const draft={...a,author:author?authorLabel(author):a.author,accent:a.customAccent?a.accent:topic?.accent??a.accent};
  const related=relatedCardsFor(a.relatedIds,saved);
  const relatedBlocks=relatedCardsFor(relatedBlockIds(a.sections),saved);
  const dates=publicationDates(row),root=a.kind==="blog"?"/blog":a.kind==="guide"?"/guides":"/news";
  const breadcrumbs=[{label:"Home",href:"/"},{label:a.kind==="blog"?"Blog":a.kind==="guide"?"Guides":"News",href:root},...(a.kind==="blog"?[]:[{label:topic?.label??topicLabels[a.topic as ContentTopic]??a.topic,href:`${root}/${row.path.split("/")[2]}`}]),{label:a.title,href:row.path}];
  const schema=articleSchema({type:a.kind==="blog"?"BlogPosting":a.kind==="news"?"NewsArticle":"Article",path:row.path,title:a.title,description:a.summary,...dates,image:a.banner?.src,authors:[{name:author?.name??draft.author.replace(/\s*\([^)]*\)\s*$/,"")}]});
  const events = await localPilotRepository()?.eventsForArticle(a.id);
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeSchema([schema,breadcrumbSchema(breadcrumbs)])}}/><PublicArticlePreview draft={draft} dates={dates} topicLabel={topic?.label} authorProfiles={publicAuthorProfiles([a.author],saved.authors??[])} publishedPath={row.path} publicBreadcrumbs={breadcrumbs} native={row.native} relatedCards={related} relatedBlocks={relatedBlocks}/>{!!events?.length&&<section className={s.coverage} aria-label="Related esports events"><h2>Related esports events</h2>
    <ul>{events.map(event=><li key={event.id}><Link href={event.path}>{event.name}</Link></li>)}</ul>
  </section>}</>;
}
