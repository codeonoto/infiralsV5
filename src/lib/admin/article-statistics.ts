import {articlePublicId} from "./article-editor-model";
import "server-only";
import {readFile} from "node:fs/promises";
import {homedir} from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {requireAdminIdentity} from "@/lib/esports/admin-page-access";
import {canEditArticles} from "@/lib/esports/studio-permissions.mjs";
import type {RoomArticle} from "./article-room";

export type ArticleStatistic={yes:number|null;no:number|null;views:number|null};
export type ArticleStatistics={byArticle:Record<string,ArticleStatistic>;from:string|null;to:string|null;partial:boolean;feedbackAvailable:boolean;viewsAvailable:boolean};
type Snapshot={version:number;checkedAt:string;feedback:Record<string,{yes:number;no:number}>|null;views:{available:boolean;paths:Record<string,number>;from:string;to:string;partial:boolean}};
let retained:{at:number;value:Snapshot|null}|null=null;
let pending:Promise<Snapshot|null>|null=null;

async function readSnapshot():Promise<Snapshot|null>{
  if(process.env.INFIRALS_ADMIN_ARTICLE_STATS_FILE){return JSON.parse(await readFile(process.env.INFIRALS_ADMIN_ARTICLE_STATS_FILE,"utf8"));}
  if(process.env.NODE_ENV!=="development"||process.env.INFIRALS_LOCAL_PROFILE_API!=="production")return null;
  // Reuse the owner's existing trusted, private development connection. No remote files or services are changed.
  const script=await readFile(path.join(process.cwd(),"scripts/hosting/oracle-article-stats.py"),"utf8");
  return new Promise(resolve=>{
    const ssh=process.platform==="win32"?path.join(process.env.WINDIR??"C:/Windows","System32/OpenSSH/ssh.exe"):"ssh";
    const child=spawn(ssh,["-i",process.env.INFIRALS_ORACLE_SSH_KEY??path.join(homedir(),".ssh/infirals-oracle-20261025-secure"),"-o","IdentitiesOnly=yes","-o","BatchMode=yes","-o","StrictHostKeyChecking=yes","-o","ConnectTimeout=8",process.env.INFIRALS_ORACLE_SSH_HOST??"ubuntu@92.4.89.121","sudo -n python3 -"],{windowsHide:true,stdio:["pipe","pipe","ignore"]});
    let text="";const timeout=setTimeout(()=>{child.kill();resolve(null);},12000);
    child.stdout.on("data",chunk=>{text+=chunk;if(text.length>512000){child.kill();resolve(null);}});
    child.on("error",()=>{clearTimeout(timeout);resolve(null);});
    child.stdin.on("error",()=>{});child.stdin.end(script);
    child.on("close",code=>{clearTimeout(timeout);try{resolve(code===0?JSON.parse(text):null);}catch{resolve(null);}});
  });
}

export async function articleStatistics(articles:RoomArticle[]):Promise<ArticleStatistics>{
  const identity=await requireAdminIdentity();
  if(!canEditArticles(identity.role))throw Error("FORBIDDEN");
  if(!retained||Date.now()-retained.at>30000){
    pending??=readSnapshot().catch(()=>null).then(value=>{retained={at:Date.now(),value};pending=null;return value;});
    await pending;
  }
  const raw=retained?.value,valid=raw?.version===1&&Number.isFinite(Date.parse(raw.checkedAt))&&Date.now()-Date.parse(raw.checkedAt)<5*60000;
  const feedback=valid?raw.feedback:null,views=valid&&raw.views?.available?raw.views:null;
  const number=(value:unknown)=>typeof value==="number"&&Number.isSafeInteger(value)&&value>=0?value:null;
  return {feedbackAvailable:!!feedback,viewsAvailable:!!views,from:views?.from??null,to:views?.to??null,partial:views?.partial??true,byArticle:Object.fromEntries(articles.map(row=>{
    const feedbackId=articlePublicId(row.id);
    return [row.id,{yes:feedback?number(feedback[feedbackId]?.yes??0):null,no:feedback?number(feedback[feedbackId]?.no??0):null,views:views&&row.path?number(views.paths[row.path]??0):null}];
  }))};
}
