"use client";

import type { ReactNode } from "react";
import { CalendarBlankIcon, CrownIcon, CrosshairIcon, FlagCheckeredIcon, MapPinIcon, TreeStructureIcon, TrophyIcon, UsersThreeIcon, type Icon } from "@phosphor-icons/react";
import { formatEsportsDate } from "@/lib/esports/date-time";
import { eventPlan } from "@/lib/esports/studio-event-plan";
import type { StudioDocument } from "@/lib/esports/studio-model";
import { EventCustomTags } from "../event-custom-tags";
import { EventStatusBadge } from "../event-status-badge";
import card from "../completed-event-list.module.css";
import s from "./studio.module.css";

function EventSummary({ dates, venue, metrics, prizes, tags, organizer }: {
  dates?: string | null;
  venue?: string | null;
  metrics: { label: string; value: number | null; icon: Icon }[];
  prizes: { total: string; team?: string; individual?: string };
  tags: ReactNode;
  organizer?: string | null;
}) {
  return <div className={s.eventSummary} aria-label="Event overview">
    <div className={`${card.eventMeta} ${s.pinnedMeta}`}>
      <div className={card.eventMetaGrid}>
        <div className={card.metaInformation}>
          <dl className={card.eventFacts}>
            <div><dt><CalendarBlankIcon size={15} aria-hidden="true"/>Event dates</dt><dd>{dates || "—"}</dd></div>
            <div><dt><MapPinIcon size={15} aria-hidden="true"/>Venue</dt><dd>{venue || "—"}</dd></div>
          </dl>
          <dl className={card.tournamentSummary} data-count={metrics.length}>
            {metrics.map(({ label, value, icon: MetricIcon }) =>
              <div key={label}><dt><MetricIcon size={14} aria-hidden="true"/>{label}</dt><dd>{value ?? "—"}</dd></div>)}
          </dl>
        </div>
        <section className={card.prizeMeta} aria-label="Prize pool summary">
          <p className={card.prizeLabel}><TrophyIcon size={18} aria-hidden="true"/>Total prize pool</p>
          <strong className={card.prizeValue}>{prizes.total}</strong>
          {(prizes.team || prizes.individual) && <dl className={card.prizeSplit}>
            {prizes.team && <div><dt>Teams</dt><dd>{prizes.team}</dd></div>}
            {prizes.individual && <div><dt>Individual awards</dt><dd>{prizes.individual}</dd></div>}
          </dl>}
        </section>
      </div>
      <div className={`${card.tags} ${card.centeredTags}`}>
        {tags}
        {organizer && <><i className={card.tagsDivider} aria-hidden="true"/><div className={card.organizerBox}><span>Organised by</span><strong>{organizer}</strong></div></>}
      </div>
    </div>
  </div>;
}

export function StudioEventSummary({ document: d }: { document: StudioDocument }) {
  const plan = eventPlan(d);
  const money = (value: number) => new Intl.NumberFormat(d.event.prizeCurrency === "INR" || !d.event.prizeCurrency ? "en-IN" : "en-US", {
    style: "currency", currency: d.event.prizeCurrency ?? "INR", maximumFractionDigits: 2,
  }).format(value);
  return <EventSummary dates={d.event.datesLabel ?? `${formatEsportsDate(d.event.startsOn)} – ${formatEsportsDate(d.event.endsOn)}`}
    venue={d.event.checkpoint.venue} organizer={d.event.archive?.organizers.join(" · ")}
    metrics={[
      { label: "Participating teams", value: plan.teams, icon: UsersThreeIcon },
      { label: "Finalists", value: plan.finalists, icon: FlagCheckeredIcon },
      { label: "Stages", value: plan.stages, icon: TreeStructureIcon },
      { label: "Matches", value: plan.matches, icon: CrosshairIcon },
    ]}
    prizes={{ total: d.event.prizePool || money(d.event.prizePoolInr), team: money(d.event.teamPrizePoolInr), individual: money(d.event.awardPrizePoolInr) }}
    tags={<><EventStatusBadge status={d.status} badge={d.event.statusBadge}/>
      {d.event.listingTags?.map(tag => <span key={tag.kind} data-tag={tag.kind}>{tag.kind === "tier" && <CrownIcon size={12} aria-hidden="true"/>}{tag.label}</span>)}
      <EventCustomTags tags={d.event.customTags}/></>}/>;
}
