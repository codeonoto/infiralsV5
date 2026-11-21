"use client";

import {findSavedAuthor} from "@/lib/content/author-profile";

import {useEffect,useRef,useState} from "react";
import type {RoomArticle} from "@/lib/admin/article-room";
import type {EditorArticle,EditorTopic,EditorAuthor} from "@/lib/admin/article-editor-model";
import type {ArticleWorkspace,WorkspaceCommand} from "@/lib/admin/article-workspace";
import {projectArticleWorkspace} from "@/lib/admin/article-workspace-projection";
import {authorLabel,seedAuthor} from "@/lib/admin/article-editor-model";
import {notify} from "@/components/ui/site-toaster";

type Command=WorkspaceCommand extends infer C?C extends WorkspaceCommand?Omit<C,"revision">:never:never;
export type WorkspaceIssue={message:string;tab?:string;sectionId?:string};
async function responseWorkspace(response:Response):Promise<ArticleWorkspace>{
  const body=await response.json();
  if(!response.ok){
    const error=Error(body.error||"The article could not be saved.") as Error&{issues?:WorkspaceIssue[]};
    if(Array.isArray(body.errors))error.issues=body.errors.filter((issue:unknown):issue is WorkspaceIssue=>!!issue&&typeof issue==="object"&&typeof (issue as WorkspaceIssue).message==="string");
    throw error;
  }
  if(body.version!==1||!Number.isSafeInteger(body.revision)||!Array.isArray(body.articles)||!Array.isArray(body.topics))throw Error("Invalid saved workspace.");
  return body;
}
export function useArticleWorkspace(articles:RoomArticle[],catalog:EditorTopic[],initialWorkspace:ArticleWorkspace){
  const [workspace,setWorkspace]=useState(initialWorkspace);
  const [ready,setReady]=useState(initialWorkspace.revision>0),[saving,setSaving]=useState(false),[error,setError]=useState("");
  const revision=useRef(initialWorkspace.revision),busy=useRef(false);
  useEffect(()=>{
    if(initialWorkspace.revision>0)return;
    const controller=new AbortController();
    async function load(){
      try{
        let saved=await responseWorkspace(await fetch("/api/admin/articles/workspace",{cache:"no-store",signal:controller.signal}));
        // Preserve drafts from the earlier browser-only editor once, without overwriting server work.
        if(saved.revision===0){
          let legacy=null;try{legacy=JSON.parse(localStorage.getItem("infirals:article-workspace:v1")??"null");}catch{/* Browser storage may be unavailable. */}
          if(legacy?.version===1&&Array.isArray(legacy.records)&&Array.isArray(legacy.topics)){
            saved=await responseWorkspace(await fetch("/api/admin/articles/workspace",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({revision:0,action:"import",articles:legacy.records.flatMap((row:RoomArticle)=>row.editor?[row.editor]:[]),topics:legacy.topics}),signal:controller.signal}));
            try{localStorage.removeItem("infirals:article-workspace:v1");}catch{/* The server copy is already durable. */}
          }
        }
        if(!controller.signal.aborted){revision.current=saved.revision;setWorkspace(saved);setReady(true);}
      }catch(error){if(!controller.signal.aborted)setError(error instanceof Error?error.message:"Saved articles could not be loaded.");}
    }
    void load();return()=>controller.abort();
  },[initialWorkspace.revision]);
  async function write(command:Command,silent=false){
    if(!ready||busy.current)throw Error("Wait for the current save to finish.");
    busy.current=true;setSaving(true);
    try{
      const saved=await responseWorkspace(await fetch("/api/admin/articles/workspace",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...command,revision:revision.current})}));
      revision.current=saved.revision;setWorkspace(saved);setError("");if(!silent)notify.success(command.action==="publish"?"Published.":command.action==="delete"?"Article deleted.":"Saved.");
    }catch(error){const message=error instanceof Error?error.message:"The article could not be saved.";setError(message);if(!silent)notify.error(message);throw error;}
    finally{busy.current=false;setSaving(false);}
  }
  const seeded=Array.from(new Set(articles.map(row=>row.author).filter(name=>name!=="Unassigned"))).map(seedAuthor);
  const baseAuthors=seeded.filter(row=>row.gamertag||!seeded.some(other=>other.gamertag&&other.name===row.name)).map(row=>({...row,aliases:row.gamertag&&seeded.some(other=>!other.gamertag&&other.name===row.name)?[row.name]:[]}));
  const authors=Array.from(new Map([...baseAuthors.filter(author=>!findSavedAuthor(author.sourceName,workspace.authors??[])),...workspace.authors??[]].map(row=>[row.id,row])).values());
  const projected=projectArticleWorkspace(articles,catalog,workspace);
  const records=projected.records.map(row=>{const author=findSavedAuthor(row.author,workspace.authors??[]);return author?{...row,publishedEditor:row.publishedEditor?{...row.publishedEditor,author:authorLabel(findSavedAuthor(row.publishedEditor.author,workspace.authors??[])??seedAuthor(row.publishedEditor.author))}:undefined,author:authorLabel(author),editor:row.editor?{...row.editor,author:authorLabel(author)}:row.editor}:row;});
  return {...projected,records,authors,ready,saving,error,saveAuthor:(author:EditorAuthor,accountLink?:Extract<WorkspaceCommand,{action:"author"}>["accountLink"])=>write({action:"author",author,...(accountLink?{accountLink}:{})}),saveArticle:(article:EditorArticle,silent=false)=>write({action:"article",article},silent),publishArticle:(article:EditorArticle,force=false)=>write({action:"publish",article,path:"",force}),saveTopic:(topic:EditorTopic)=>write({action:"topic",topic}),deleteArticle:(id:string)=>write({action:"delete",id}),discard:(id:string)=>write({action:"discard",id})};
}

