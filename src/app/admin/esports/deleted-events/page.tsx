import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminPageAccess } from "@/lib/esports/admin-page-access";
import { studioInitialTime } from "@/lib/esports/studio-server";
import { esportsInitialAccount } from "@/lib/esports/initial-session";
import { EsportsInitialSession } from "@/components/esports/esports-initial-session";
import { EsportsStudio } from "@/components/esports/studio/esports-studio";
export const metadata:Metadata={title:"Deleted events · Esports Studio",robots:{index:false,follow:false}};
export default async function DeletedEventsPage(){
 const access=await requireAdminPageAccess();if(access.role!=="owner")notFound();
 const [initialNow,account]=await Promise.all([studioInitialTime(),esportsInitialAccount()]);
 return <EsportsInitialSession initial={{account,studioAllowed:true}}><EsportsStudio access={access} seeds={[]} initialNow={initialNow} initialWorkspace="deleted"/></EsportsInitialSession>;
}
