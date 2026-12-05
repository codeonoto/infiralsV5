"use client";

import type { CompletedEsportsEvent, PubgmOfficialFeed, ScheduledEsportsEvent } from "@/lib/esports/types";
import { scheduledEventSections } from "@/lib/esports/event-sections";

import { useOfficialMatchState } from "./use-official-match-state";
import { BgmiShowdown } from "./bgmi-showdown";
import { CatalogEventMasthead } from "./competition-event-masthead";
import { EventOverviewPanel, EventSources } from "./event-overview-section";
import { EsportsEmptyState } from "./esports-empty-state";
import {officialGameWebsite} from "@/lib/esports/official-sites";
import { UpcomingEventOverview } from "./upcoming-event-overview";
import { EsportsEventNavigation } from "./esports-event-navigation";
import { PrizeCurrencyToggle, usePrizeCurrency } from "./prize-currency";
import live from "./bgmi-live-feed.module.css";
import layout from "./competition-event-layout.module.css";

export function ScheduledEventDetail({event,record,tab,initialFeed}:{event:ScheduledEsportsEvent;record?:CompletedEsportsEvent;tab:string;initialFeed?:PubgmOfficialFeed}) {
  const {liveEventIds}=useOfficialMatchState(event.game,initialFeed);
  const mode = event.status === "Upcoming" ? "upcoming" : "ongoing";
  const liveNow = liveEventIds.includes(event.id);
  const status = liveNow ? "Live now" : event.status;
  const sections = scheduledEventSections(event, record);
  const {showInr,formatPrize} = usePrizeCurrency();
  const canConvert = Boolean(event.prizeCurrency && event.prizeCurrency !== "INR" && event.prizeAmount !== undefined);
  const prize = showInr && canConvert ? formatPrize(event.prizeAmount!,event.prizeCurrency) : event.prizePool;
  const masthead = <CatalogEventMasthead event={record ?? event} status={status}/>;
  if(record && (tab !== "prizes" || record.archive)) {
    return <BgmiShowdown key={record.id} data={record.checkpoint} view="event" completed eventTab={tab} eventRecord={record}
      eventStatus={mode} liveBadge={liveNow} masthead={masthead} sections={sections}/>;
  }
  return <div className={live.page} data-detail="true" data-event-detail-root data-shared-event-layout>
    <EsportsEventNavigation event={{game:event.game,slug:event.id}} activeTab={tab} mode={mode} sections={sections}
      identity={{game:event.game,name:event.name,status,logo:event.logoSrc,logoVariants:event.logoVariants,primaryHeading:tab!=="overview"}}/>
    {tab==="teams" && <div className={layout.framedSections}><EventOverviewPanel title="Teams & rosters">
      <EsportsEmptyState title="Teams pending" description="Participants have not been announced."/>
    </EventOverviewPanel></div>}
    {tab==="prizes" && <div className={layout.framedSections}><EventOverviewPanel title="Prize pool"
      action={canConvert && <PrizeCurrencyToggle compactCurrency={event.prizeCurrency}/>}>
      {prize ? <dl className={layout.prizeCards}><div data-total><dt>Total prize pool</dt><dd>{prize}</dd></div></dl>
        : <EsportsEmptyState title="Prize pool pending"/>}
    </EventOverviewPanel></div>}
    {tab==="overview" && <div className={layout.framedSections}>{masthead}<UpcomingEventOverview event={event}/>
      <EventSources sources={event.sources.length ? event.sources : [{label:"Official game website",url:officialGameWebsite[event.game]}]}
        facts={[["Event dates",event.dates],["Event status",status]]}/></div>}
  </div>;
}
