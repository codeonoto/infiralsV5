import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminIdentity } from "@/lib/esports/admin-page-access";
import { studioInitialTime, studioRepository, type StudioAccess, type StudioDeletedEvent } from "@/lib/esports/studio-server";
import { esportsInitialAccount } from "@/lib/esports/initial-session";
import { EsportsInitialSession } from "@/components/esports/esports-initial-session";
import { EsportsStudio } from "@/components/esports/studio/esports-studio";
import { isLocalEsportsReadOnly } from "@/lib/esports/local-preview";
import { localPilotRepository } from "@/lib/esports/staged-event-server";
export const metadata:Metadata={title:"Deleted events · Esports Studio",robots:{index:false,follow:false}};
export default async function DeletedEventsPage(){
 const identity=await requireAdminIdentity(),repo=studioRepository();
 if(identity.role!=="owner"||!repo)notFound();
 const sharedCreation=Boolean(localPilotRepository());
 const [initialNow,account,rows]=await Promise.all([studioInitialTime(),esportsInitialAccount(),repo.deletedEvents(identity.actor,sharedCreation)]);
 const deleted=rows.map(({at,...row}:Omit<StudioDeletedEvent,"at">&{at:Date})=>({...row,at:at.toISOString()}));
 const access:StudioAccess={state:"ready",role:identity.role,gameIds:identity.gameIds,records:[],eventIds:[],members:[],deleted};
 return <EsportsInitialSession initial={{account,studioAllowed:true}}><EsportsStudio access={access} seeds={[]} initialNow={initialNow} initialWorkspace="deleted" sharedCreation={sharedCreation} readOnly={isLocalEsportsReadOnly()}/></EsportsInitialSession>;
}
