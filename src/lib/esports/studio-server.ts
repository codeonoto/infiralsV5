import "server-only";
import { createClient } from "@/lib/supabase/server";
import { StudioRepository, StudioError } from "./studio-repository.mjs";
import type { StudioDocument, StudioRecord } from "./studio-model";
import { projectStudioEvent, studioFeed, studioScheduled } from "./studio-model";
import type { CompletedEsportsEvent,ScheduledEsportsEvent,GameId } from "./types";
import type { NewsroomDocument } from "./newsroom";
import { cache } from "react";
import { readFileSync } from "node:fs";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { isLocalEsportsReadOnly, localEsportsPreviewDatabase } from "./local-preview";

export function studioRepository():StudioRepository|null {
  const previewDatabase=localEsportsPreviewDatabase();
  if(previewDatabase)return new StudioRepository(previewDatabase);
  if(isLocalEsportsReadOnly()&&process.env.INFIRALS_LOCAL_ESPORTS_WRITABLE_PREVIEW==="true")return null;
  if(process.env.ESPORTS_STUDIO_ENABLED!=="true"||!process.env.ESPORTS_STUDIO_DATABASE_URL)return null;
  const ca=process.env.ESPORTS_STUDIO_DATABASE_CA_PEM?.replaceAll("\\n","\n")??(process.env.ESPORTS_STUDIO_DATABASE_CA_FILE?readFileSync(process.env.ESPORTS_STUDIO_DATABASE_CA_FILE,"utf8"):undefined);
  return new StudioRepository(process.env.ESPORTS_STUDIO_DATABASE_URL,ca);
}
export async function studioInitialTime(){return Date.now();}
export async function studioActor(request?:Request){
  if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)return null;
  const bearer=request?.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  const {data,error}=await (await createClient()).auth.getUser(bearer);
  return !error?data.user?.id??null:null;
}
export type StudioDeletedEvent={id:string;name:string;game?:string;revision:number;at:string;shared?:boolean};
export type StudioAccess={state:"ready"|"setup"|"sign-in"|"forbidden"|"unavailable";role?:"owner"|"coowner"|"admin"|"game_editor"|"article_editor"|"editor";records:StudioRecord[];gameIds?:string[];eventIds:string[];members:{id:string;role:string;eventIds:string[];gameIds?:string[];label?:string}[];deleted?:StudioDeletedEvent[];deletedIds?:string[]};
function accountAdmin(){
  if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.SUPABASE_SECRET_KEY)return null;
  return createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(12000)})}});
}
export async function studioMemberLabels<T extends {id:string}>(members:T[]):Promise<(T&{label?:string})[]>{
  if(!members.length)return members;
  const admin=accountAdmin();if(!admin)return members;
  const {data}=await admin.from("account_profiles").select("user_id,username").in("user_id",members.map(m=>m.id));
  return members.map(m=>({...m,label:data?.find(p=>p.user_id===m.id)?.username??m.id}));
}
/** Called only after studio owner authorization. Results never expose Auth records. */
export async function studioResolveAccount(identity:string){
  const admin=accountAdmin();if(!admin)return null;
  const value=identity.trim().toLowerCase();if(!value||value.length>254)return null;
  if(/^[\da-f-]{36}$/.test(value)){const {data}=await admin.auth.admin.getUserById(value);return data.user?.id??null;}
  if(!value.includes("@")){const {data}=await admin.from("account_profiles").select("user_id").eq("username",value).maybeSingle();return data?.user_id??null;}
  for(let page=1;page<=10;page++){const {data,error}=await admin.auth.admin.listUsers({page,perPage:1000});if(error)return null;const user=data.users.find(u=>u.email?.toLowerCase()===value);if(user)return user.id;if(data.users.length<1000)break;}
  return null;
}
export async function studioAccess():Promise<StudioAccess>{
  const empty={records:[],eventIds:[],members:[]};
  const repo=studioRepository();if(!repo)return {state:"setup",...empty};
  const actor=await studioActor();if(!actor)return {state:"sign-in",...empty};
  try{const result=await repo.read(actor);return {state:"ready",...result,members:await studioMemberLabels(result.members)} as StudioAccess;}
  catch(e){return {state:e instanceof StudioError&&e.code==="FORBIDDEN"?"forbidden":"unavailable",...empty};}
}
type PublicSnapshot={rankings:import("./rankings").RankingBoard[];catalog:(CompletedEsportsEvent&{scheduled?:ScheduledEsportsEvent})[];published:{id:string;published:StudioDocument;publishedAt:string}[];newsroom:NewsroomDocument|null;deleted:string[]};
/** Request deduplication plus a five-second published-only repository cache; writes invalidate it. */
export const publicStudioSnapshot=cache(async(listing=false):Promise<PublicSnapshot>=>{
 if(process.env.NODE_ENV!=="development"&&process.env.ESPORTS_STUDIO_ENABLED!=="true")return {rankings:[],catalog:[],published:[],newsroom:null,deleted:[]};
 const repo=studioRepository();if(!repo)throw Error("ESPORTS_DATABASE_UNAVAILABLE");
 return repo.publicSnapshot(listing);
});
export const publicStudioRankingNavigation = cache(async (): Promise<PublicSnapshot["rankings"]> => {
  if (process.env.NODE_ENV !== "development" && process.env.ESPORTS_STUDIO_ENABLED !== "true") return [];
  const repo = studioRepository();
  if (!repo) throw Error("ESPORTS_DATABASE_UNAVAILABLE");
  return repo.publicRankingNavigation();
});
export const publicStudioEvent = cache(async (id: string): Promise<{
  catalog: PublicSnapshot["catalog"][number] | null;
  published: PublicSnapshot["published"][number] | null;
  deleted: boolean;
}> => {
  if (process.env.NODE_ENV !== "development" && process.env.ESPORTS_STUDIO_ENABLED !== "true") return {catalog:null,published:null,deleted:false};
  const repo = studioRepository();
  if (!repo) throw Error("ESPORTS_DATABASE_UNAVAILABLE");
  const record = await repo.publicEvent(id);
  return record.deleted ? {catalog:null,published:null,deleted:true} : record;
});
export const publishedStudioRecords=cache(async(listing=false):Promise<{id:string;document:StudioDocument;at:string}[]>=>{
 const snapshot=await publicStudioSnapshot(listing);
 return snapshot.published.map(row=>({id:row.id,document:row.published,at:new Date(row.publishedAt).toISOString()}));
});
export const studioPublicState=cache(async(listing=false)=>{
 const records=await publishedStudioRecords(listing);
 return records.map(r=>({...r,event:projectStudioEvent(r.document,r.at),scheduled:studioScheduled(r.document,r.at),feed:studioFeed(r.document,r.at)}));
});

/** Polling needs this game's publications, never the historical event catalog. */
export const studioLiveState=cache(async(game:GameId)=>{
 if(process.env.NODE_ENV!=="development"&&process.env.ESPORTS_STUDIO_ENABLED!=="true")return [];
 const repo=studioRepository();if(!repo)throw Error("ESPORTS_DATABASE_UNAVAILABLE");
 const records=await repo.publicLiveSnapshot(game) as {id:string;published:StudioDocument;publishedAt:string}[];
 return records.map(row=>{
  const at=new Date(row.publishedAt).toISOString(),document=row.published;
  return {id:row.id,document,at,event:projectStudioEvent(document,at),scheduled:studioScheduled(document,at),feed:studioFeed(document,at)};
 });
});
