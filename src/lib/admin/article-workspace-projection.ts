import type {RoomArticle} from "./article-room";
import type {PublishedArticle} from "./article-workspace";
import {sameEditorArticle,sectionBlocks,type EditorArticle,type EditorTopic} from "./article-editor-model";
const sectionBody=(editor:EditorArticle)=>editor.sections.flatMap(section=>sectionBlocks(section).flatMap(block=>block.type==="text"?[block.text]:block.type==="callout"?[`${block.title}\n\n${block.text}`]:block.type==="quote"?[block.text]:[])).join("\n\n");

export function projectArticleWorkspace(base:RoomArticle[],catalog:EditorTopic[],saved:{articles:EditorArticle[];topics:EditorTopic[];published?:PublishedArticle[]}){
  const topics=Array.from(new Map([...catalog,...saved.topics].map(row=>[`${row.kind}:${row.id}`,row])).values());
  const edits=saved.articles.map(editor=>{
    const publication=saved.published?.find(row=>row.article.id===editor.id);
    const before=base.find(row=>row.id===editor.id),stamp=Date.parse(`${editor.publishedAt}+05:30`);
    const row:RoomArticle={id:editor.id,title:editor.title,summary:editor.summary,kind:editor.kind,topic:editor.topic,author:editor.author||"Unassigned",state:publication?"published":before?.state??"draft",pendingChanges:publication?!sameEditorArticle(publication.article,editor):!!before&&(!before.editor||!sameEditorArticle(before.editor,editor)),path:publication?.path??before?.path??null,date:Number.isFinite(stamp)?new Date(stamp).toISOString():null,body:sectionBody(editor),editor,publishedEditor:publication?.article??(before?.path?before.editor:undefined)};
    return row;
  });
  const records=[...edits,...base.filter(row=>!edits.some(edit=>edit.id===row.id))].map(row=>{
    const topic=topics.find(topic=>topic.kind===row.kind&&topic.id===row.topic.toLowerCase());
    const publishedEditor=row.publishedEditor??(row.path&&!row.pendingChanges?row.editor:undefined);
    return {...row,publishedEditor:publishedEditor&&!publishedEditor.customAccent&&topic?{...publishedEditor,accent:topic.accent}:publishedEditor,...(row.editor&&!row.editor.customAccent&&topic?{editor:{...row.editor,accent:topic.accent}}:{})};
  });
  records.sort((a,b)=>Date.parse(b.date??"")-Date.parse(a.date??"")||a.id.localeCompare(b.id));
  return {records,topics};
}
