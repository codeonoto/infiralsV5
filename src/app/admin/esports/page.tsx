import {notFound} from "next/navigation";
import {canOpenEsports,managesAllGames} from "@/lib/esports/studio-permissions.mjs";
import { statisticsSource } from "@/lib/esports/studio-statistics";
import type { Metadata } from "next";
import { EsportsStudio } from "@/components/esports/studio/esports-studio";
import { studioInitialTime } from "@/lib/esports/studio-server";
import { requireAdminPageAccess } from "@/lib/esports/admin-page-access";
import { seedStudioDocument } from "@/lib/esports/studio-model";
import { completedCatalogEvents } from "@/lib/esports/catalog-server";
import { EsportsInitialSession } from "@/components/esports/esports-initial-session";
import { esportsInitialAccount } from "@/lib/esports/initial-session";
export const metadata:Metadata={title:"Esports Studio Room · INFIRALS",robots:{index:false,follow:false}};
export default async function StudioPage({searchParams}:{searchParams:Promise<{event?:string}>}){
  const access=await requireAdminPageAccess();
  if(!canOpenEsports(access.role))notFound();
  const completed=(access.state==="ready"?await completedCatalogEvents():[]).filter(event=>managesAllGames(access.role)||access.gameIds?.includes(event.game)||access.eventIds.includes(event.id));
  const existing=access.records.map(record=>record.draft.event);
  const teamEvents=[...new Map([...completed,...existing].map(event=>[event.id,event])).values()];
  const [query,initialNow,account]=await Promise.all([searchParams,studioInitialTime(),esportsInitialAccount()]);
  const seeds=[...existing,...completed].filter(event=>!access.records.some(record=>record.id===event.id)&&!access.deletedIds?.includes(event.id)).map(seedStudioDocument);
  return <EsportsInitialSession initial={{account,studioAllowed:access.state==="ready"}}><EsportsStudio access={access} seeds={access.state==="ready"&&canOpenEsports(access.role)?seeds:[]} initialEventId={query.event} initialNow={initialNow} archiveStandings={Object.fromEntries(completed.map(event=>[event.id,event.checkpoint]))} teamSources={access.state==="ready"?teamEvents.filter(e=>e.game==="bgmi"||e.game==="pubgm").filter(e=>e.archive).map(statisticsSource):[]}/></EsportsInitialSession>;
}
