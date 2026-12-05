"use client";

import type { ReactNode } from "react";
import { BookmarkSimpleIcon, BuildingsIcon, CalendarBlankIcon, CrownIcon, FlagCheckeredIcon, GameControllerIcon, ListBulletsIcon, MapPinIcon, UsersThreeIcon } from "@phosphor-icons/react";
import type { Competition } from "@/lib/esports/competition";
import { competitionPrizeLabel } from "@/lib/esports/competition-listing";
import { competitionInrQuote, convertedCompetitionPrize, readCompetitionPrize } from "@/lib/esports/competition-prizes";
import { competitionSchedule } from "@/lib/esports/competition-schedule";
import { formatEsportsDate } from "@/lib/esports/date-time";
import type { EventBadge } from "@/lib/esports/event-badge";
import { esportsGames, type CompletedEsportsEvent, type ScheduledEsportsEvent } from "@/lib/esports/types";
import { CompetitionChampionArtwork } from "./competition-champion-artwork";
import { competitionDates } from "./competition-presentation";
import { EventLogo } from "./event-logo";
import { EventArtworkCredit } from "./esports-image-credit";
import { EventStatusBadge } from "./event-status-badge";
import { EventCustomTags } from "./event-custom-tags";
import { TrophyImage } from "./trophy-image";
import { PrizeCurrencyToggle, usePrizeCurrency } from "./prize-currency";
import { EsportsShareLink } from "./esports-share-link";
import { EsportsTooltip } from "./esports-tooltip";
import { useEsportsPreference } from "./use-esports-preference";
import card from "./completed-event-list.module.css";
import actions from "./esports-report-actions.module.css";
import styles from "./competition-event-layout.module.css";

const factIcons = {
  Game: GameControllerIcon,
  Dates: CalendarBlankIcon,
  Venue: MapPinIcon,
  Teams: UsersThreeIcon,
  Stages: ListBulletsIcon,
  Matches: FlagCheckeredIcon,
  Scorecards: FlagCheckeredIcon,
  Series: FlagCheckeredIcon,
};
type Fact = [label: keyof typeof factIcons, value: string | number | null | undefined];
type MastheadProps = {
  name: string; status: string; id: string; tier?: string; customTags?: EventBadge[];
  tags?: {kind: "series" | "tier"; label: string}[]; organizer?: string | null;
  facts: Fact[]; metrics: Fact[]; description?: string; shareHref?: string; saveToCalendar?: boolean;
  prize?: {value: string; currency?: string; control?: ReactNode};
  artwork?: {src?: string; variants?: {light: string; dark: string}; contain?: boolean; position?: string; credit?: string; source?: string; custom?: ReactNode};
  studio?: boolean;
};

function CalendarBookmark({ id }: { id: string }) {
  const [saved, setSaved] = useEsportsPreference("saved-events");
  const ids = saved.split("|").filter(Boolean);
  const active = ids.includes(id);
  return <EsportsTooltip content="Find saved events in the Match Calendar on this browser.">
    <button type="button" className={actions.action} aria-pressed={active}
      onClick={() => setSaved((active ? ids.filter(item => item !== id) : [...ids,id]).join("|"))}>
      <BookmarkSimpleIcon size={17} weight={active ? "fill" : "bold"} aria-hidden="true"/>
      {active ? "Saved to calendar" : "Save to calendar"}
    </button>
  </EsportsTooltip>;
}

function FactGroup({ facts, prize }: { facts: Fact[]; prize?: MastheadProps["prize"] }) {
  const present = facts.filter(([,value]) => value != null && value !== "");
  if (!present.length && !prize) return null;
  return <dl className={styles.facts}>
    {present.map(([label,value]) => {
      const Icon = factIcons[label];
      return <div className={styles.fact} key={label} data-number={typeof value === "number" || undefined}>
        <dt><Icon size={18} weight="duotone" aria-hidden="true"/>{label}</dt>
        <dd>{typeof value === "number" ? value.toLocaleString("en-IN")
          : label === "Dates" ? value?.replace(/(?<=[0-9])-(?=[0-9])/g, "‑") : value}</dd>
      </div>;
    })}
    {prize && <div className={styles.prize}>
      <dt><TrophyImage size={19}/>Prize pool {(prize.control || prize.currency) &&
        <span className={styles.currency}>{prize.control || <span>{prize.currency}</span>}</span>}</dt>
      <dd aria-live="polite">{prize.value}</dd>
    </div>}
  </dl>;
}

function EventMasthead({ name, status, id, tier, tags, customTags, organizer, facts, metrics, prize, artwork, description, shareHref, saveToCalendar, studio }: MastheadProps) {
  const Heading = studio ? "h4" : "h1";
  return <header className={styles.overview} data-event-heading data-stacked data-studio-overview={studio || undefined}>
    {artwork && (artwork.custom || artwork.src) && <div className={styles.artwork} data-contain={artwork.contain || undefined} data-custom={Boolean(artwork.custom) || undefined}>
      {artwork.custom ?? (artwork.src && <EventLogo src={artwork.src} variants={artwork.variants} alt="" width={1600} height={900}
        style={artwork.position ? {objectPosition:artwork.position} : undefined} sizes="100vw" eager/>)}
      {artwork.credit && <EventArtworkCredit credit={artwork.credit} source={artwork.source}/>}
    </div>}
    <div className={styles.copy}>
      <Heading className={styles.title}>{name}</Heading>
      <div className={styles.identity}>
        <div className={card.cardTags}><EventStatusBadge status={status} live={status === "Live now"}/>
          {tier && <span className={card.eventStatus} data-tag="tier"><CrownIcon size={13} aria-hidden="true"/>{tier}</span>}
          {tags?.map(({kind,label}) => <span className={card.eventStatus} key={`${kind}:${label}`} data-tag={kind}>{label}</span>)}
          <EventCustomTags tags={customTags}/>
        </div>
        {(shareHref || saveToCalendar) && <div className={styles.mastheadActions}>
          {saveToCalendar && <CalendarBookmark id={id}/>}
          {shareHref && <EsportsShareLink label="Share event view" href={shareHref}/>}
        </div>}
      </div>
      {organizer && <div className={styles.organizer}><BuildingsIcon weight="duotone" size={23} aria-hidden="true"/>
        <div><span>Organised by</span><strong>{organizer}</strong></div></div>}
      {description?.trim() && <p className={styles.description}>{description}</p>}
      <FactGroup facts={facts}/>
      <FactGroup facts={metrics} prize={prize}/>
    </div>
  </header>;
}

export function CompetitionEventMasthead({ event, status, gameLabel, showPrizeControl, shareHref, saveToCalendar, studio }: {
  event: Competition; status: string; gameLabel?: string | null; showPrizeControl?: boolean; shareHref?: string; saveToCalendar?: boolean;
  studio?: boolean;
}) {
  const { showInr } = usePrizeCurrency();
  const quote = competitionInrQuote(event);
  const converted = convertedCompetitionPrize(event.prizePool, quote);
  const currency = readCompetitionPrize(event.prizePool,event.prizeBreakdown?.currency)?.currency ?? event.prizeBreakdown?.currency;
  const prize = event.prizePool ? {
    value: showInr && converted ? converted : competitionPrizeLabel(event.prizePool),
    currency: showInr && converted ? "INR" : currency,
    control: converted && quote && showPrizeControl ? <PrizeCurrencyToggle compactCurrency={quote.currency}
      note={`ECB reference · ${formatEsportsDate(quote.date)}`}/> : undefined,
  } : undefined;
  const artwork = competitionSchedule(event);
  const cards = event.recordedScorecardCount ?? event.brMatches.length + event.series.length + (event.matchStandings?.length ?? 0);
  return <EventMasthead id={event.id} name={event.name} status={status} description={event.overview} studio={studio}
    tier={event.tier} organizer={event.organizer} shareHref={shareHref} saveToCalendar={saveToCalendar}
    facts={[["Game",gameLabel || esportsGames.find(game => game.id === event.game)?.label],
      ["Dates",event.startsOn ? competitionDates(event) : null], ["Venue",event.venue]]}
    metrics={[["Teams",event.teams.length || null], ["Stages",event.stages.length || null],
      [event.format === "battle-royale" ? "Scorecards" : "Series",cards]]} prize={prize}
    artwork={studio ? undefined : { src:artwork.bannerSrc ?? artwork.logoSrc, variants:artwork.bannerSrc ? undefined : artwork.logoVariants,
      contain:artwork.bannerFit === "contain" || !artwork.bannerSrc, credit:artwork.bannerSrc ? artwork.bannerCredit : undefined,
      source:artwork.bannerSource, custom:artwork.championArtwork && <CompetitionChampionArtwork eventName={event.name} result={artwork.championArtwork} detail/> }}/>;
}

export function CatalogEventMasthead({ event, status }: { event: CompletedEsportsEvent | ScheduledEsportsEvent; status: string }) {
  const { formatPrize, showInr } = usePrizeCurrency();
  const gameLabel = esportsGames.find(game => game.id === event.game)?.label;
  const saveToCalendar = status === "Upcoming" || status === "Ongoing" || status === "Live now";
  if ("checkpoint" in event) {
    const canConvert = Boolean(event.prizeCurrency && event.prizeCurrency !== "INR");
    return <EventMasthead id={event.id} name={event.name} status={status} saveToCalendar={saveToCalendar}
      description={event.coverageNote} organizer={(event.archive?.organizers ?? event.organizers)?.join(" · ")}
      tags={event.listingTags?.flatMap(({kind,label}) => kind === "game" ? [] : [{kind,label}])} customTags={event.customTags}
      facts={[["Game",gameLabel], ["Dates",event.datesLabel ?? `${formatEsportsDate(event.startsOn)} – ${formatEsportsDate(event.endsOn)}`], ["Venue",event.checkpoint.venue]]}
      metrics={[["Teams",event.plannedCounts?.teams ?? event.archive?.teams.length ?? event.checkpoint.teams.length],
        ["Stages",event.plannedCounts?.stages ?? event.archive?.stages.length], ["Matches",event.plannedCounts?.matches ?? event.archive?.matches.length ?? event.checkpoint.completedMatches]]}
      prize={event.prizePoolInr > 0 ? {value:formatPrize(event.prizePoolInr,event.prizeCurrency),
        currency:showInr && canConvert ? "INR" : event.prizeCurrency ?? "INR", control:canConvert && <PrizeCurrencyToggle compactCurrency={event.prizeCurrency}/>} : event.prizePool ? {value:event.prizePool} : undefined}
      artwork={{ src:event.cardBannerSrc || event.bannerSrc || event.logoSrc, variants:event.bannerSrc || event.cardBannerSrc ? undefined : event.logoVariants,
        contain:Boolean(event.cardBannerSrc || !event.bannerSrc || event.bannerKind === "logo"), position:event.bannerPosition, credit:event.bannerCredit }}/>;
  }
  const canConvert = event.prizeCurrency !== undefined && event.prizeCurrency !== "INR" && event.prizeAmount !== undefined;
  return <EventMasthead id={event.id} name={event.name} status={status} saveToCalendar={saveToCalendar}
    description={event.overview} organizer={event.organizers?.join(" · ")} tier={event.tier} customTags={event.customTags}
    facts={[["Game",gameLabel], ["Dates",event.dates], ["Venue",event.venue]]} metrics={[["Teams",event.teamCount]]}
    prize={event.prizePool ? {value:showInr && canConvert ? formatPrize(event.prizeAmount!,event.prizeCurrency) : event.prizePool,
      currency:showInr && canConvert ? "INR" : event.prizeCurrency, control:canConvert && <PrizeCurrencyToggle compactCurrency={event.prizeCurrency}/>} : undefined}
    artwork={{ src:event.bannerSrc || event.logoSrc, variants:event.bannerSrc ? undefined : event.logoVariants,
      contain:!event.bannerSrc || event.bannerFit === "contain" || event.bannerKind === "logo", credit:event.bannerCredit, source:event.bannerSource }}/>;
}
