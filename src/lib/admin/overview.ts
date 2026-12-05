import "server-only";
import {creationTrend,type AdminTrend} from "./trends";
import {readFile,readdir,lstat,statfs} from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import {createClient} from "@supabase/supabase-js";
import {requireAdminIdentity} from "@/lib/esports/admin-page-access";
import {studioRepository} from "@/lib/esports/studio-server";
import type {StudioRepository} from "@/lib/esports/studio-repository.mjs";
import {studioDirectoryForActor} from "@/lib/esports/studio-directory-server";
import {studioEventOverview} from "@/lib/esports/studio-events-directory";
import {notFound} from "next/navigation";
import {managesAllGames,canOpenDashboard} from "@/lib/esports/studio-permissions.mjs";
import {esportsInitialAccount} from "@/lib/esports/initial-session";
import {publicWorkspace,workspaceBlogs,workspaceCards} from "@/lib/content/published-workspace";
import {adminOperations,type OperationsSnapshot} from "./operations";

export type AdminTab="overview"|"data"|"deployments"|"server"|"analytics"|"alerts"|"components"|"access";
export type AdminDestination={
  service?:string;focus?:"logs"|"services"|"backups"|"resources"|"responses";
  period?:import("./traffic-period").TrafficPeriod;
};
export type AdminNavigate=(tab:AdminTab,destination?:AdminDestination)=>void;
export type AdminOverview={
  checkedAt:string;role:string;gameIds:string[];privileged:boolean;
  account:{name:string;avatar:string|null;level:number;xpFill:number};members:number|null;
  articles:{total:number;news:number;guides:number;blogs:number}|null;
  trends:{members:AdminTrend|null;articles:AdminTrend|null;events:AdminTrend|null};
  studio:{counts:{total:number;upcoming:number;ongoing:number;completed:number;published:number};recent:{id:string;game:string;name:string;status:string;updatedAt:string}[];staff:number|null}|null;
  media:{files:number;bytes:number}|null;
  server:{memoryTotal:number;memoryUsed:number;diskTotal:number|null;diskFree:number|null;uptime:number;load:number|null;cores:number}|null;
  deployment:{sha:string|null;createdAt:string|null;environment:"Production"|"Local preview"};
  operations:OperationsSnapshot|null;
};

async function memberCount(){
  if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.SUPABASE_SECRET_KEY)return null;
  const client=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,count,error}=await client.from("account_profiles").select("created_at",{count:"exact"}).limit(10000).abortSignal(AbortSignal.timeout(8000));
  return error?null:{count,dates:count!==null&&(data??[]).length===count?(data??[]).map(row=>row.created_at as string):null};
}

async function mediaUsage(){
  const root=process.env.MEMBER_PROFILE_MEDIA_ROOT;
  if(process.env.MEMBER_PROFILE_STORAGE_BACKEND!=="disk"||!root||!path.isAbsolute(root))return null;
  const info=await lstat(root);if(!info.isDirectory()||info.isSymbolicLink())return null;
  let files=0,bytes=0;
  const owner=/^[a-f0-9-]{36}$/,asset=/^[a-f0-9-]{36}\.webp$/;
  const entries=await readdir(root,{withFileTypes:true});
  if(entries.length>5000)return null;
  for(const entry of entries){
    if(!entry.isDirectory()||entry.isSymbolicLink()||!owner.test(entry.name))continue;
    const directory=path.join(root,entry.name),children=await readdir(directory,{withFileTypes:true});
    for(const child of children){
      if(!child.isFile()||child.isSymbolicLink()||!asset.test(child.name))continue;
      if(++files>10000)return null;
      const file=await lstat(path.join(directory,child.name));
      if(!file.isFile()||file.isSymbolicLink())return null;
      bytes+=file.size;
    }
  }
  return {files,bytes};
}

async function serverVitals(){
  const total=os.totalmem();let available=os.freemem();
  if(process.platform==="linux"){
    const text=await readFile("/proc/meminfo","utf8").catch(()=>"");
    const value=/^MemAvailable:\s+(\d+) kB/m.exec(text);if(value)available=Number(value[1])*1024;
  }
  const disk=await statfs(process.cwd()).catch(()=>null);
  return {memoryTotal:total,memoryUsed:Math.max(0,total-available),diskTotal:disk?disk.blocks*disk.bsize:null,diskFree:disk?disk.bavail*disk.bsize:null,uptime:os.uptime(),load:process.platform==="linux"?os.loadavg()[0]:null,cores:os.cpus().length};
}

async function deployment(){
  let sha:string|null=null,createdAt:string|null=null;
  const filename=path.join(process.cwd(),"release.json");
  const info=await lstat(filename).catch(()=>null);
  if(info?.isFile()&&!info.isSymbolicLink()&&info.size<4096){
    const value=JSON.parse(await readFile(filename,"utf8"));
    if(/^[a-f0-9]{40}$/.test(value.sha))sha=value.sha;
    if(typeof value.createdAt==="string"&&Number.isFinite(Date.parse(value.createdAt)))createdAt=value.createdAt;
  }
  return {sha,createdAt,environment:process.env.NODE_ENV==="production"?"Production" as const:"Local preview" as const};
}

async function publishedArticles(){
  const saved=await publicWorkspace();
  const news=workspaceCards(saved,"news");
  const guides=workspaceCards(saved,"guide");
  const blogs=workspaceBlogs(saved);
  const dates=[...news.map(row=>row.publishedAt),...guides.map(row=>row.publishedAt),...blogs.map(row=>row.published)];
  return {
    counts:{total:dates.length,news:news.length,guides:guides.length,blogs:blogs.length},
    trend:creationTrend(dates,Date.now()),
  };
}

async function esportsOverview(repo: StudioRepository, actor: string) {
  const [{ directory, partial }, staff] = await Promise.all([studioDirectoryForActor(repo, actor), repo.staffCount(actor)]);
  return partial ? null : { ...studioEventOverview(directory.entries), staff };
}

export async function adminOverview(articleRoom=false):Promise<AdminOverview>{
  const identity=await requireAdminIdentity(),privileged=managesAllGames(identity.role),repo=studioRepository();
  if(!articleRoom&&!canOpenDashboard(identity.role))notFound();
  const [account,studio,members,media,server,release,operations,articles]=await Promise.all([
    esportsInitialAccount(),privileged&&repo?esportsOverview(repo,identity.actor).catch(()=>null):null,
    privileged?memberCount().catch(()=>null):null,privileged?mediaUsage().catch(()=>null):null,
    privileged&&process.env.NODE_ENV==="production"?serverVitals().catch(()=>null):null,privileged?deployment().catch(()=>({sha:null,createdAt:null,environment:process.env.NODE_ENV==="production"?"Production" as const:"Local preview" as const})):Promise.resolve({sha:null,createdAt:null,environment:"Local preview" as const}),privileged?adminOperations():null,
    articleRoom?null:publishedArticles().catch(()=>null),
  ]);
  return {checkedAt:new Date().toISOString(),role:identity.role,gameIds:identity.gameIds,privileged,
    account:{name:account?.displayName||"Your account",avatar:account?.avatar||null,level:account?.level??0,xpFill:account?.xpFill??0},members:members?.count??null,
    trends:{members:members?.dates?creationTrend(members.dates,Date.now()):null,articles:articles?.trend??null,events:studio?.created?creationTrend(studio.created,Date.now()):null},
    articles:articles?.counts??null,studio,media:operations?.media??media,server:operations?.host??server,deployment:operations?{sha:operations.deployment.sha,createdAt:operations.deployment.changedAt,environment:"Production"}:release,operations};
}
