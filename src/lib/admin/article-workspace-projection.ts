import type {RoomArticle} from "./article-room";
import type {PublishedArticle} from "./article-workspace";
import type {EditorArticle,EditorTopic} from "./article-editor-model";

export function projectArticleWorkspace(base:RoomArticle[],catalog:EditorTopic[],saved:{articles:EditorArticle[];topics:EditorTopic[];published?:PublishedArticle[]}){
  const topics=Array.from(new Map([...catalog,...saved.topics].map(row=>[`${row.kind}:${row.id}`,row])).values());
  const edits=saved.articles.map(editor=>{
    const publication=saved.published?.find(row=>row.article.id===editor.id);
    const before=base.find(row=>row.id===editor.id),stamp=Date.parse(`${editor.publishedAt}+05:30`);
    const row:RoomArticle={id:editor.id,title:editor.title,summary:editor.summary,kind:editor.kind,topic:editor.topic,author:editor.author||"Unassigned",state:publication?"published":before?.state??"draft",pendingChanges:publication?JSON.stringify(publication.article)!==JSON.stringify(editor):!!before&&JSON.stringify(before.editor)!==JSON.stringify(editor),path:publication?.path??before?.path??null,date:Number.isFinite(stamp)?new Date(stamp).toISOString():null,body:editor.sections.map(section=>section.text).join("\n\n"),editor};
    return row;
  });
  const records=[...edits,...base.filter(row=>!edits.some(edit=>edit.id===row.id))].map(row=>{
    const topic=topics.find(topic=>topic.kind===row.kind&&topic.id===row.topic.toLowerCase());
    return row.editor&&!row.editor.customAccent&&topic?{...row,editor:{...row.editor,accent:topic.accent}}:row;
  });
  records.sort((a,b)=>Date.parse(b.date??"")-Date.parse(a.date??"")||a.id.localeCompare(b.id));
  return {records,topics};
}
