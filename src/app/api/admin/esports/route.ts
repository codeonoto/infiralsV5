import {canOpenEsports,studioRoles,studioGameIds} from "@/lib/esports/studio-permissions.mjs";
import { studioActor, studioRepository,studioMemberLabels,studioResolveAccount } from "@/lib/esports/studio-server";
import { StudioError } from "@/lib/esports/studio-repository.mjs";
import { liveLeaseMs, projectStudioEvent, validateStudioDocument, type StudioDocument } from "@/lib/esports/studio-model";
import { studioOriginAllowed } from "@/lib/esports/studio-origin";
import { normalizeStudioLiveFeed } from "@/lib/esports/studio-live-feed";
import { localPilotRepository } from "@/lib/esports/staged-event-server";
import { EventPublicationError } from "@/lib/esports/event-publication-repository.mjs";

const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow"};
const maxBodyBytes=16*1024*1024;
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers});
const verifiedSessions=new Set<string>();
export async function GET(request:Request){
  const repo=studioRepository();if(!repo)return reply({error:"Studio publishing is not configured."},503);
  const actor=await studioActor(request);if(!actor)return reply({error:"Sign in to open the studio."},401);
  try{
    const query=request?new URL(request.url).searchParams:null;
    if(query?.has("access")){
      if(query.has("event")){
        const id=query.get("event")??"", game=query.get("game")??"";
        if(!/^[a-z0-9-]{3,100}$/.test(id)||!studioGameIds.includes(game))return reply({allowed:false},400);
        const registered=await localPilotRepository()?.registeredEvent(id);
        if(registered && (registered.deleted_at || registered.game!==game))return reply({allowed:false});
        const {role}=await repo.authorization(actor,id,game);
        return reply({allowed:canOpenEsports(role)});
      }
      const {role}=await repo.versions(actor);
      return reply({allowed:canOpenEsports(role)});
    }
    if(query?.has("versions")){
      const result=await repo.versions(actor);
      if(process.env.NODE_ENV==="development"&&!verifiedSessions.has(actor)){verifiedSessions.add(actor);console.info("Esports Studio session verified",{role:result.role,eventCount:result.versions.length});}
      return reply(result);
    }
    if(query?.has("revision")){
      const id=query.get("event")??"",revision=Number(query.get("revision"));
      if(!/^[a-z0-9-]{3,96}$/.test(id)||!Number.isInteger(revision)||revision<1)return reply({error:"Invalid revision."},400);
      const document=await repo.revision(actor,id,revision);return document?reply({document}):reply({error:"Revision not found."},404);
    }
    if(query?.has("event")){
      const id=query.get("event")??"";if(!/^[a-z0-9-]{3,96}$/.test(id))return reply({error:"Invalid event ID."},400);
      const record=await repo.record(actor,id);return record?reply({record}):reply({error:"Event not found."},404);
    }
    const result=await repo.read(actor);return reply({...result,members:await studioMemberLabels(result.members)});
  }catch(e){return failure(e);}
}
export async function POST(request:Request){
  // Cookie-authenticated writes must originate from the configured application.
  if(!studioOriginAllowed(request,process.env.ESPORTS_STUDIO_ORIGIN,process.env.NODE_ENV==="development"))return reply({error:"This request origin is not allowed."},403);
  if(!request.headers.get("content-type")?.startsWith("application/json"))return reply({error:"Send JSON event data."},415);
  if(Number(request.headers.get("content-length")??0)>maxBodyBytes)return reply({error:"Event data is too large."},413);
  const repo=studioRepository();if(!repo)return reply({error:"Studio publishing is not configured."},503);
  const actor=await studioActor(request);if(!actor)return reply({error:"Sign in to continue."},401);
  try{
    const raw=await boundedBody(request);
    const body=JSON.parse(raw);
    const eventId=body.id??body.document?.event?.id;
    const pilot=localPilotRepository();
    const shared=body.action!=="access"&&typeof eventId==="string"&&await pilot?.registeredEvent(eventId);
    if(body.action==="delete-event"||body.action==="restore-event"||body.action==="force-delete-event"){
      if(process.env.NODE_ENV!=="development"&&process.env.ESPORTS_STUDIO_ENABLED!=="true")return reply({error:"Not available."},404);
      if(typeof body.id!=="string"||!/^[a-z0-9-]{3,96}$/.test(body.id)||!Number.isSafeInteger(body.revision)||body.revision<1)return reply({error:"Choose a saved event."},400);
      if(pilot&&shared){
        const authorize=async (client:Parameters<typeof repo.access>[0])=>{
          const member=await repo.access(client,actor,{lockMembership:true});
          if(member.role!=="owner")throw new StudioError("FORBIDDEN");
        };
        if(body.action==="force-delete-event"){
          return reply(await pilot.purgeEvent({id:body.id,expectedRevision:body.revision,authorize}));
        }
        const restore=body.action==="restore-event";
        if(!restore&&body.publishedRevision!==null&&(!Number.isSafeInteger(body.publishedRevision)||body.publishedRevision<1)){
          return reply({error:"Reload the event before moving it to Deleted events."},400);
        }
        return reply(await pilot.trashEvent({id:body.id,expectedRevision:body.revision,expectedPublishedRevision:body.publishedRevision,
          restore,actor,authorize}));
      }
      if(body.action==="force-delete-event")return reply(await repo.forceDeleteEvent(actor,body.id,body.revision));
      return reply(await repo.trashEvent(actor,body.id,body.revision,body.action==="restore-event"));
    }
    if(shared)return reply({error:"Open this event from the Events list to edit its shared publication."},409);
    if(body.action==="access"){
      const access=await repo.authorization(actor);if(access.role!=="owner")throw new StudioError("FORBIDDEN");
      const account=body.account??body.userId;
      if(typeof account!=="string"||account.length>254||![...studioRoles.filter(role=>role!=="owner"),"revoke"].includes(body.role)||!Array.isArray(body.gameIds)||body.gameIds.length>studioGameIds.length||body.gameIds.some((id:unknown)=>typeof id!=="string"||!studioGameIds.includes(id)))return reply({error:"Enter a valid account, role and game assignments."},400);
      const expected=body.expected;
      if(expected!==undefined&&(!expected||![...studioRoles,"editor","member"].includes(expected.role)||
        !Array.isArray(expected.gameIds)||expected.gameIds.length>studioGameIds.length||
        expected.gameIds.some((id:unknown)=>typeof id!=="string"||!studioGameIds.includes(id))||
        !Array.isArray(expected.eventIds)||expected.eventIds.length>1000||
        expected.eventIds.some((id:unknown)=>typeof id!=="string"||id.length>128)))return reply({error:"Reload the directory before changing access."},400);
      const userId=await studioResolveAccount(account);if(!userId)return reply({error:"That account could not be found."},400);
      await repo.grant(actor,userId,body.role,body.gameIds,expected);return reply({ok:true});
    }
    if(!["save","publish","start","break","confirm-live","finalize"].includes(body.action)||!Number.isInteger(body.revision)||body.revision<0)return reply({error:"Invalid studio action."},400);
    const d=body.document as StudioDocument;
    normalizeStudioLiveFeed(d);
    let errors:string[];
    try{errors=validateStudioDocument(d,body.action!=="save");}catch{return reply({error:"The event data is incomplete or invalid."},400);}
    if(errors.length)return reply({error:errors.join(" "),errors},400);
    const current=await repo.record(actor,d.event.id,d.event.game);
    const previous=current?.published as StudioDocument|undefined;
    if(previous&&body.action!=="save"&&previous.matches.some(old=>old.status==="completed"&&JSON.stringify(old.results)!==JSON.stringify(d.matches.find(m=>m.id===old.id)?.results))&&!d.note.trim())return reply({error:"Add a correction note before changing published results."},400);
    // Clients cannot forge or extend a LIVE lease by changing a JSON timestamp.
    d.liveUntil=previous?.liveUntil??null;
    if(body.action==="start"||body.action==="confirm-live"){
      if(d.status!=="ongoing"||d.matches.filter(m=>m.status==="live").length!==1)return reply({error:"Select one live match in an ongoing event."},400);
      const live=d.matches.find(m=>m.status==="live")!;
      if(body.action==="start"&&previous?.matches.some(m=>m.id===live.id&&m.status==="completed"))return reply({error:"A completed match cannot be restarted. Add the next match instead."},400);
      d.liveUntil=new Date(Date.now()+liveLeaseMs).toISOString();
    }else if(body.action==="break"){
      d.matches=d.matches.map(m=>m.status==="live"?{...m,status:"upcoming"}:m);d.liveUntil=null;
    }else if(body.action!=="save"){
      const live=d.matches.find(m=>m.status==="live"),old=previous?.matches.find(m=>m.status==="live");
      if(live&&live.id!==old?.id)return reply({error:"Use Start match to make a new match live."},400);
      if(!live)d.liveUntil=null;
    }
    if(body.action==="finalize"&&d.status!=="completed")return reply({error:"Set the event to Completed before finalizing."},400);
    // Revalidate after transitions; saving a draft never changes public data.
    errors=validateStudioDocument(d,body.action!=="save");if(errors.length)return reply({error:errors.join(" "),errors},400);
    if(body.action!=="save")try{projectStudioEvent(d,new Date().toISOString());}catch{return reply({error:"The event is missing required publication fields."},400);}
    const result=await repo.write(actor,d.event.id,body.revision,d,body.action);
    return reply({...result,ok:true});
  }catch(e){return failure(e);}
}
function failure(e:unknown){
  if(e instanceof RangeError)return reply({error:"Event data is too large."},413);
  if(e instanceof SyntaxError)return reply({error:"Invalid JSON event data."},400);
  if(e instanceof EventPublicationError&&e.message==="REVISION_CONFLICT"){
    return reply({error:"This event changed. Reload the page and try again."},409);
  }
  if(e instanceof StudioError){
    if(e.code==="CONFLICT")return reply({error:"Another editor saved this event. Reload the saved version before continuing."},409);
    if(e.code==="STALE_ACCESS")return reply({error:"This account’s access changed. Reload the directory and review it again.",code:"STALE_ACCESS"},409);
    if(e.code==="EXPIRED")return reply({error:"The 28-day restore period has ended. This event can no longer be restored."},410);
    if(e.code==="PROTECTED_OWNER")return reply({error:"Owner access is reserved for the two designated accounts."},403);
    if(e.code==="INVALID_ROLE")return reply({error:"Choose a role and assign at least one game for a Game Editor."},400);
    if(e.code==="SELF_ACCESS")return reply({error:"You cannot change your own studio access."},400);
    return reply({error:"You do not have access to this action or event."},403);
  }
  if(e instanceof Error&&e.message==="AUTHOR_CONFLICT")return reply({error:"An author with this account name already exists. Link the account to that author in Creator Room."},409);
  if(e instanceof Error&&e.message==="WORKSPACE_FULL")return reply({error:"The author list is full. Review existing authors in Creator Room."},409);
  if(e instanceof Error&&e.message==="ROLE_CONFLICT")return reply({error:"Remove the existing workspace role before assigning Article Contributor access."},409);
  if(e instanceof Error&&e.message==="ACCOUNT_NOT_CONFIRMED")return reply({error:"This account needs a verified email before it can receive Article Room access."},400);
  return reply({error:"The studio could not save this update. Your edits are still open."},503);
}
async function boundedBody(request:Request){
  const reader=request.body?.getReader();if(!reader)return "";
  const decoder=new TextDecoder();let length=0,result="";
  while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>maxBodyBytes){await reader.cancel();throw new RangeError("BODY_LIMIT");}result+=decoder.decode(value,{stream:true});}
  return result+decoder.decode();
}
