import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { ChartBarIcon, MedalIcon, ShieldIcon, UsersThreeIcon } from "@phosphor-icons/react";
import type { BmsdTeam, CompletedEsportsEvent } from "@/lib/esports/types";
import { TrophyImage } from "./trophy-image";
import s from "./completed-event-results.module.css";
import { formatPrize } from "@/lib/esports/prize-currency";
import { PrizeCurrencyToggle, usePrizeCurrency } from "./prize-currency";
import { isMvpAward } from "@/lib/esports/competition-roster";
import { TeamNationalityFlag } from "./team-nationality-flag";
import { EsportsReportTrigger } from "./esports-report-trigger";
import { EventOverviewHeading } from "./event-overview-section";

export { formatPrize };
export function individualAwardSummary(event: CompletedEsportsEvent, formatter = formatPrize) {
  const items = new Map<string,number>();
  for (const award of event.awards) if (award.rewardLabel && award.rewardLabel !== "No cash prize reported") items.set(award.rewardLabel,(items.get(award.rewardLabel)??0)+1);
  if (!event.awardPrizePoolInr && !items.size && event.awards.some(award=>award.rewardLabel === "No cash prize reported")) return "Cash prizes not reported";
  return [event.awardPrizePoolInr>0 || !items.size ? formatter(event.awardPrizePoolInr,event.prizeCurrency) : "",...Array.from(items,([label,count])=>`${count} × ${label}`)].filter(Boolean).join(" + ");
}

type ResultTeam = Pick<BmsdTeam, "id" | "team" | "logoBackground" | "countryCode"> & { logoSrc?: string };

export function EventPodium<Team extends ResultTeam & { points?: number }>({ event, onTeamClick, showFlags }: {
  event: Pick<CompletedEsportsEvent, "status" | "podium" | "prizeCurrency"> & {
    checkpoint: Pick<CompletedEsportsEvent["checkpoint"], "stage" | "stageMatchCount"> & { teams: Team[] };
  };
  onTeamClick: (team: Team) => void;
  showFlags?: boolean;
}) {
  const {formatPrize}=usePrizeCurrency();
  if (event.status === "Ongoing") return <section className={s.results}><EventOverviewHeading title="The podium" detail="Event in progress"/><p className={s.pendingResult}>The podium will be confirmed after the event ends.</p></section>;
  const context = [event.checkpoint.stage, event.checkpoint.stageMatchCount > 0 ? `${event.checkpoint.stageMatchCount} matches` : undefined].filter(Boolean).join(" · ");
  return <section className={s.results} aria-labelledby="event-podium-title"><EventOverviewHeading title="The podium" id="event-podium-title" detail={context}/>
    <div className={s.podiumGrid}>{[...event.podium].sort((a,b)=>a.rank-b.rank).map(place => {
    const team = event.checkpoint.teams.find(item=>item.id===place.teamId);
    if (!team) return null;
    const label = place.rank === 1 ? "Champions" : place.rank === 2 ? "1st runner-up" : "2nd runner-up";
    return <article key={place.id} className={s.podiumCard} data-rank={place.rank}>
      {(place.photoSrc || !!place.playerPhotos?.length) && <div className={s.podiumPhoto}
        style={{"--logo-background":team.logoBackground,background:place.photoComposed||place.photoKind==="logo"?place.photoBackground:undefined} as CSSProperties}
        data-composed={place.photoComposed||undefined} data-image-kind={place.photoKind} data-roster={!!place.playerPhotos?.length || undefined}>
        {place.photoSrc ? <Image src={place.photoSrc} alt={place.photoAlt ?? team.team} style={{objectPosition:place.photoPosition}} width={900} height={506} unoptimized/>
          : place.playerPhotos?.map(player=><Image key={player.name} src={player.src} alt={`${player.name} · ${team.team}`} width={450} height={600} unoptimized/>)}
        {place.playerPhotos?.length ? <span>{place.playerPhotos.map(player=>player.name).join(" · ")}</span> : null}
      </div>}
      <div className={s.podiumCopy}>
        <span className={s.placeLabel}>{place.rank === 1 ? <TrophyImage size={19}/> : <MedalIcon size={18} weight="duotone" aria-hidden="true"/>}{label}</span>
        <button type="button" className={s.teamIdentity} onClick={()=>onTeamClick(team)} aria-haspopup="dialog">
          <TeamNationalityFlag countryCode={team.countryCode} visible={showFlags}/>
          <span className={s.teamLogo} style={team.logoSrc && team.logoBackground ? {background:team.logoBackground} : undefined}>
            {team.logoSrc ? <Image src={team.logoSrc} alt="" width={42} height={42} unoptimized/> : <ShieldIcon size={20} aria-hidden="true"/>}
          </span><span className={s.teamName}>{team.team}</span>
        </button>
        <dl>
          {team.points !== undefined && <div><dt><ChartBarIcon size={15} aria-hidden="true"/>Total points</dt><dd>{team.points.toLocaleString("en-IN")}</dd></div>}
          {place.prizeInr > 0 && <div><dt><TrophyImage size={15}/>Prize money</dt><dd>{formatPrize(place.prizeInr,event.prizeCurrency)}</dd></div>}
        </dl>
      </div>
      <div className={s.medalFill}><strong>{String(place.rank).padStart(2,"0")}</strong><span>{place.rank === 1 ? "Gold" : place.rank === 2 ? "Silver" : "Bronze"}</span></div>
    </article>;
  })}</div></section>;
}

type LegacyAward = CompletedEsportsEvent["awards"][number];
export type EventAwardView = Pick<LegacyAward, "id" | "title" | "playerName"> & Partial<Omit<LegacyAward, "id" | "title" | "playerName">>;

type AwardEvent = Pick<CompletedEsportsEvent, "status" | "awardPrizePoolInr" | "prizeCurrency" | "teamAwards" | "honoraryAwards" | "archive"> & {
  awards: EventAwardView[];
  checkpoint: { teams: ResultTeam[] };
};

export function EventAwards({ event, showFlags, renderRecipient, onInspectTeam, formatCash, convertibleCurrency }: {
  event: AwardEvent; showFlags?: boolean; renderRecipient?: (award: EventAwardView) => ReactNode;
  onInspectTeam?: (id: string) => void; formatCash?: (amount: number) => string; convertibleCurrency?: string | null;
}) {
  const {formatPrize} = usePrizeCurrency();
  if (event.status === "Ongoing") return <section className={s.results}>
    <EventOverviewHeading title="MVPs & awards" detail="Event in progress"/>
    <p className={s.pendingResult}>MVPs and individual awards will be confirmed after the event ends.</p>
  </section>;
  if (!event.awards.length && !event.teamAwards?.length && !event.honoraryAwards?.length) return null;

  const mvp = event.awards.find(award => award.scope === "Tournament" && isMvpAward(award.title))
    ?? event.awards.find(award => isMvpAward(award.title));
  const prizes = event.awardPrizePoolInr > 0 || event.awards.some(award => (award.prizeInr ?? 0) > 0)
    || event.teamAwards?.some(award => award.prizeInr > 0);
  const currencyToggle = convertibleCurrency === undefined ? event.prizeCurrency : convertibleCurrency;
  const canConvert = prizes && currencyToggle && currencyToggle !== "INR";
  const awards = mvp ? [mvp, ...event.awards.filter(award => award !== mvp)] : event.awards;
  const teams = new Map<string,ResultTeam>(event.archive?.teams.map(team => [team.id,{ ...team, team:team.name }]));
  for (const team of event.checkpoint.teams) {
    const archiveTeam = teams.get(team.id);
    teams.set(team.id, { ...archiveTeam, ...team, logoSrc:team.logoSrc || archiveTeam?.logoSrc });
  }
  const hasArtwork = awards.some(award => award.photoSrc || award.teamId && teams.get(award.teamId)?.logoSrc);

  function renderAward(award: EventAwardView) {
      const team = award.teamId ? teams.get(award.teamId) : undefined;
      const image = award.photoSrc ?? team?.logoSrc;
      const cash = award.prizeInr ?? 0;
      const featured = award === mvp;
      const amount = cash > 0 ? formatCash?.(cash) ?? formatPrize(cash,event.prizeCurrency) : award.rewardLabel;
      const scopeInTitle = award.scope === "Tournament" ? /\btournament\b/i.test(award.title) : /\bfinals\b/i.test(award.title);
      return <article className={s.awardCard} key={award.id} data-award-id={award.id} data-featured={featured || undefined} data-scope={award.scope}>
        {hasArtwork && <div className={s.awardPhoto}
          style={{"--logo-background":team?.logoBackground,background:award.photoSrc&&(award.photoComposed||award.photoKind==="logo")?award.photoBackground:undefined} as CSSProperties}
          data-composed={Boolean(award.photoSrc && award.photoComposed) || undefined} data-image-kind={award.photoSrc ? award.photoKind ?? "portrait" : "logo"}>
          {image ? <Image src={image} alt={award.photoSrc ? award.playerName : ""} style={{objectPosition:award.photoPosition}}
            width={600} height={600} sizes="(max-width: 680px) 78vw, 27vw" unoptimized/> : <MedalIcon size={48} weight="duotone" aria-hidden="true"/>}
        </div>}
        <div className={s.awardCopy}>
          <div className={s.awardHeading}>
            <h3 className={s.awardTitle} title={award.title}>
              {featured ? <TrophyImage size={17}/> : <MedalIcon size={15} weight="duotone" aria-hidden="true"/>}
              <span className={s.awardTitleText}>{award.title}</span>
            </h3>
            {award.scope && !scopeInTitle && <span className={s.awardScope}>{award.scope}</span>}
          </div>
          <strong className={s.playerName} title={award.playerName}>{renderRecipient?.(award) ?? award.playerName}</strong>
          {award.description && <p>{award.description}</p>}
          <dl className={s.awardFacts}>
            <div className={s.awardTeam}>
              <dt><UsersThreeIcon size={15} weight="duotone" aria-hidden="true"/>Team</dt>
              {team ? <dd><TeamNationalityFlag countryCode={team.countryCode} visible={showFlags}/>
                {team.logoSrc && <span className={s.teamLogo} style={team.logoBackground ? {background:team.logoBackground} : undefined}>
                  <Image src={team.logoSrc} alt="" width={32} height={32} unoptimized/>
                </span>}
                <span>{onInspectTeam ? <EsportsReportTrigger onClick={() => onInspectTeam(team.id)}>{team.team}</EsportsReportTrigger> : team.team}</span>
              </dd> : <dd className={s.awardMissing}>Team not recorded</dd>}
            </div>
            <div className={s.awardPrize}>
              <dt><TrophyImage size={15}/>{cash === 0 && award.rewardLabel ? "Award" : "Prize money"}</dt>
              {amount ? <dd>{amount}</dd> : <dd className={s.awardMissing}>Amount not reported</dd>}
              {cash > 0 && award.rewardLabel && <dd className={s.awardReward}>{award.rewardLabel}</dd>}
            </div>
          </dl>
        </div>
      </article>;
  }

  return <section className={s.results} id="event-awards" aria-labelledby="event-awards-title">
    <EventOverviewHeading title="MVPs & awards" id="event-awards-title"
      detail={event.awardPrizePoolInr > 0 ? `${formatPrize(event.awardPrizePoolInr,event.prizeCurrency)} in individual prizes` : undefined}
      action={canConvert && <PrizeCurrencyToggle compactCurrency={currencyToggle}/>}/>
    {awards.length > 0 && <div className={s.awardBody} role="region" aria-label="Individual awards" tabIndex={0}>
      {awards.map(renderAward)}
    </div>}
    {event.teamAwards?.map(award => <div className={s.honoraryAward} key={award.id}>
      <MedalIcon size={24} weight="duotone" aria-hidden="true"/><strong>{award.title}</strong>
      <span>{event.archive?.teams.find(team => team.id === award.teamId)?.name ?? event.checkpoint.teams.find(team => team.id === award.teamId)?.team}</span>
      {award.prizeInr > 0 && <small>{formatPrize(award.prizeInr,event.prizeCurrency)}</small>}
    </div>)}
    {event.honoraryAwards?.map(award => <div className={s.honoraryAward} key={award.id}>
      <MedalIcon size={24} weight="duotone" aria-hidden="true"/><strong>{award.title}</strong>
      <span>{[award.playerName,event.checkpoint.teams.find(team => team.id === award.teamId)?.team].filter(Boolean).join(" · ")}</span>
      {award.description && <small>{award.description}</small>}
    </div>)}
  </section>;
}
