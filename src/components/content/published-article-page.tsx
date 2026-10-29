import {publicationDates} from "@/lib/content/published-metadata";
import {topicLabels,type ContentTopic} from "@/lib/content/types";
import type {ArticleWorkspace,PublishedArticle} from "@/lib/admin/article-workspace";
import {publicAuthorProfiles,findSavedAuthor} from "@/lib/content/author-profile";
import {authorLabel} from "@/lib/admin/article-editor-model";
import {workspaceCards,workspaceBlogs} from "@/lib/content/published-workspace";
import {PublicArticlePreview} from "../admin/article-editor/public-preview";
import {articleSchema,breadcrumbSchema,serializeSchema} from "@/lib/seo";

export function PublishedArticlePage({row,saved}:{row:PublishedArticle;saved:ArticleWorkspace}){
  const a=row.article,author=findSavedAuthor(a.author,saved.authors??[]),topic=saved.topics.find(t=>t.kind===a.kind&&t.id===a.topic);
  const draft={...a,author:author?authorLabel(author):a.author,accent:a.customAccent?a.accent:topic?.accent??a.accent};
  const cards=[...workspaceCards(saved,"news"),...workspaceCards(saved,"guide"),...workspaceBlogs(saved).map(post=>({id:saved.published?.find(r=>r.path===`/blog/${post.slug}`)?.article.id??`blog:${post.slug}`,title:post.title,summary:post.excerpt,path:`/blog/${post.slug}`,kind:"blog",label:"Blog",topic:post.topic,hero:{id:post.slug,src:post.image,alt:post.imageAlt,caption:"",credit:"",mobileSrc:null,width:1600,height:900}}))];
  const related=a.relatedIds.flatMap(id=>{const card=cards.find(c=>c.id===id);return card?[card]:[];});
  const dates=publicationDates(row),root=a.kind==="blog"?"/blog":a.kind==="guide"?"/guides":"/news";
  const breadcrumbs=[{label:"Home",href:"/"},{label:a.kind==="blog"?"Blog":a.kind==="guide"?"Guides":"News",href:root},...(a.kind==="blog"?[]:[{label:topic?.label??topicLabels[a.topic as ContentTopic]??a.topic,href:`${root}/${row.path.split("/")[2]}`}]),{label:a.title,href:row.path}];
  const schema=articleSchema({type:a.kind==="blog"?"BlogPosting":a.kind==="news"?"NewsArticle":"Article",path:row.path,title:a.title,description:a.summary,publishedAt:dates.publishedAt,updatedAt:dates.updatedAt,image:a.banner?.src,authors:[{name:author?.name??draft.author.replace(/\s*\([^)]*\)\s*$/,"")}]});
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeSchema([schema,breadcrumbSchema(breadcrumbs)])}}/><PublicArticlePreview draft={draft} topicLabel={topic?.label} authorProfiles={publicAuthorProfiles([a.author],saved.authors??[])} publishedPath={row.path} publicBreadcrumbs={breadcrumbs} native={row.native} relatedCards={related}/></>;
}
