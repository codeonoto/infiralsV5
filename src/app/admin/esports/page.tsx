import {notFound} from "next/navigation";
import {canOpenEsports,canManageCollection,managesAllGames} from "@/lib/esports/studio-permissions.mjs";
import { statisticsSource } from "@/lib/esports/studio-statistics";
import type { Metadata } from "next";
import { EsportsStudio } from "@/components/esports/studio/esports-studio";
import { studioInitialTime } from "@/lib/esports/studio-server";
import { requireAdminPageAccess } from "@/lib/esports/admin-page-access";
import { seedStudioDocument } from "@/lib/esports/studio-model";
import { completedCatalogEvents } from "@/lib/esports/catalog-server";
import { EsportsInitialSession } from "@/components/esports/esports-initial-session";
import { esportsInitialAccount } from "@/lib/esports/initial-session";
import { isLocalEsportsReadOnly } from "@/lib/esports/local-preview";
import { localPilotRepository } from "@/lib/esports/staged-event-server";
import { studioCompetitionDirectory, studioDirectoryPageData } from "@/lib/esports/studio-directory-server";
import { studioEventPage } from "@/lib/esports/studio-events-directory";
import { esportsGames } from "@/lib/esports/types";
export const metadata:Metadata={title:"Esports Studio · INFIRALS",robots:{index:false,follow:false}};

export default async function StudioPage({searchParams}:{searchParams:Promise<{event?:string;game?:string;area?:string}>}){
  const sharedCreation=Boolean(localPilotRepository());
  const access=await requireAdminPageAccess(sharedCreation);
  if(!canOpenEsports(access.role))notFound();
  const [query,initialNow,account,catalog,competition]=await Promise.all([searchParams,studioInitialTime(),esportsInitialAccount(),
    completedCatalogEvents(),studioCompetitionDirectory(access)]);
  const { directory, partial } = await studioDirectoryPageData(access, access.records.map(record => ({ ...record, ...record.draft })), competition);
  const initialEntry = query.event ? directory.find(query.event) : undefined;
  const initialGame = esportsGames.find(game => game.id === query.game && (managesAllGames(access.role) || access.gameIds?.includes(game.id) || directory.entries.some(entry => entry.game === game.id)))?.id;
  const area = query.area;
  const initialWorkspace = !initialEntry && canManageCollection({ role: access.role }) &&
    (area === "news" || area === "rankings" || area === "settings" && sharedCreation) ? area : "events";
  const directoryPage = { ...studioEventPage(directory.entries, { game: initialEntry?.game ?? initialGame }), partial };
  const shared = new Set(competition.summaries.filter(row => row.shared).map(row => row.id));
  const completed=catalog.filter(event=>managesAllGames(access.role)||access.gameIds?.includes(event.game)||access.eventIds.includes(event.id));
  const nativeCatalog=completed.filter(event=>!shared.has(event.id)&&!competition.removed.has(event.id));
  const existing=access.records.map(record=>record.draft.event);
  const teamEvents=[...new Map([...completed,...existing].map(event=>[event.id,event])).values()];
  const seeds=nativeCatalog.filter(event=>!access.records.some(record=>record.id===event.id)).map(seedStudioDocument);
  const nativeEventData=existing.length>0||seeds.length>0;
  return <EsportsInitialSession initial={{account,studioAllowed:access.state==="ready"}}><EsportsStudio access={access} seeds={seeds}
    initialEventId={query.event} initialNow={initialNow} initialGame={initialGame} initialWorkspace={initialWorkspace} readOnly={isLocalEsportsReadOnly()}
    initialEntry={initialEntry} initialDirectory={directoryPage} directoryGames={[...new Set(directory.entries.map(entry => entry.game))]}
    directoryPartial={partial} sharedCreation={sharedCreation}
    archiveStandings={Object.fromEntries(nativeCatalog.map(event=>[event.id,event.checkpoint]))}
    teamSources={nativeEventData?teamEvents.filter(e=>e.game==="bgmi"||e.game==="pubgm").filter(e=>e.archive).map(statisticsSource):[]}/></EsportsInitialSession>;
}
