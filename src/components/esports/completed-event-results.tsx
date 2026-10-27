import Image from "next/image";
import type { CSSProperties } from "react";
import { MedalIcon } from "@phosphor-icons/react";
import type { BmsdTeam, CompletedEsportsEvent } from "@/lib/esports/types";
import { TrophyImage } from "./trophy-image";
import s from "./completed-event-results.module.css";
import { formatPrize } from "@/lib/esports/prize-currency";
import { usePrizeCurrency } from "./prize-currency";

export { formatPrize };
export function individualAwardSummary(event: CompletedEsportsEvent, formatter = formatPrize) {
  const items = new Map<string,number>();
  for (const award of event.awards) if (award.rewardLabel && award.rewardLabel !== "No cash prize reported") items.set(award.rewardLabel,(items.get(award.rewardLabel)??0)+1);
  if (!event.awardPrizePoolInr && !items.size && event.awards.some(award=>award.rewardLabel === "No cash prize reported")) return "Cash prizes not reported";
  return [event.awardPrizePoolInr>0 || !items.size ? formatter(event.awardPrizePoolInr,event.prizeCurrency) : "",...Array.from(items,([label,count])=>`${count} × ${label}`)].filter(Boolean).join(" + ");
}

export function EventPodium({ event, onTeamClick }: { event: CompletedEsportsEvent; onTeamClick: (team: BmsdTeam) => void }) {
  const {formatPrize}=usePrizeCurrency();
  if(event.status==="Ongoing")return <section className={s.results}><header className={s.sectionHeader}><h2>The podium</h2><span>Event in progress</span></header><p className={s.pendingResult}>The podium will be confirmed after the event ends.</p></section>;
  return <section className={s.results} aria-labelledby="event-podium-title"><header className={s.sectionHeader}><h2 id="event-podium-title">The podium</h2><span>{event.checkpoint.stage} · {event.checkpoint.stageMatchCount} matches</span></header><div className={s.podiumGrid}>{[...event.podium].sort((a,b)=>a.rank-b.rank).map(place => {
    const team = event.checkpoint.teams.find(item=>item.id===place.teamId);
    if (!team) return null;
    const label = place.rank === 1 ? "Champions" : place.rank === 2 ? "1st runner-up" : "2nd runner-up";
    return <article key={place.id} className={s.podiumCard} data-rank={place.rank}>
      <div className={s.podiumPhoto} style={{"--logo-background":team.logoBackground,background:place.photoComposed||place.photoKind==="logo"?place.photoBackground:undefined} as CSSProperties} data-composed={place.photoComposed||undefined} data-image-kind={place.photoKind} data-roster={!!place.playerPhotos?.length || undefined}>{place.photoSrc ? <Image src={place.photoSrc} alt={place.photoAlt ?? team.team} style={{objectPosition:place.photoPosition}} width={900} height={506} unoptimized /> : place.playerPhotos?.map(player=><Image key={player.name} src={player.src} alt={`${player.name} · ${team.team}`} width={450} height={600} unoptimized />)}{place.playerPhotos?.length ? <span>{place.playerPhotos.map(player=>player.name).join(" · ")}</span> : null}</div>
      <div className={s.podiumCopy}><span className={s.placeLabel}>{place.rank === 1 ? <TrophyImage size={26} /> : <MedalIcon size={22} aria-hidden="true" />}{label}</span><button type="button" className={s.teamIdentity} onClick={()=>onTeamClick(team)}><span className={s.teamLogo} style={{background:team.logoBackground}}><Image src={team.logoSrc} alt="" width={36} height={36} unoptimized /></span><span className={s.teamName}>{team.team}</span></button><dl><div><dt>Total points</dt><dd>{team.points}</dd></div><div><dt>Prize money</dt><dd>{formatPrize(place.prizeInr,event.prizeCurrency)}</dd></div></dl></div>
      <div className={s.medalFill}><strong>{String(place.rank).padStart(2,"0")}</strong><span>{place.rank === 1 ? "Gold" : place.rank === 2 ? "Silver" : "Bronze"}</span></div>
    </article>;
  })}</div></section>;
}

export function EventAwards({ event }: { event: CompletedEsportsEvent }) {
  const {formatPrize}=usePrizeCurrency();
  if(event.status==="Ongoing")return <section className={s.results}><header className={s.sectionHeader}><h2>MVPs & awards</h2><span>Event in progress</span></header><p className={s.pendingResult}>MVPs and individual awards will be confirmed after the event ends.</p></section>;
  if (!event.awards.length) return null;
  return <section className={s.results} id="event-awards" aria-labelledby="event-awards-title"><header className={s.sectionHeader}><h2 id="event-awards-title">MVPs & awards</h2><span>{event.awards.some(award=>award.rewardLabel && award.rewardLabel !== "No cash prize reported") ? "Cash & item awards" : event.awardPrizePoolInr ? `${formatPrize(event.awardPrizePoolInr,event.prizeCurrency)} in individual prizes` : "Individual awards"}</span></header><div className={s.awardGrid}>{event.awards.map(award=>{
    const team=event.checkpoint.teams.find(item=>item.id===award.teamId);
    return <article className={s.awardCard} key={award.id} data-award-id={award.id}><div className={s.awardPhoto} style={{"--logo-background":team?.logoBackground,background:award.photoSrc&&(award.photoComposed||award.photoKind==="logo")?award.photoBackground:undefined} as CSSProperties} data-composed={award.photoSrc&&award.photoComposed||undefined} data-image-kind={award.photoSrc?award.photoKind??"portrait":"logo"}>{award.photoSrc ? <Image src={award.photoSrc} alt={award.playerName} style={{objectPosition:award.photoPosition}} width={600} height={600} unoptimized /> : team ? <Image src={team.logoSrc} alt={`${team.team} logo`} width={600} height={600} unoptimized /> : null}<span data-scope={award.scope}>{award.scope}</span></div><div className={s.awardCopy}><h3>{award.title}</h3><strong className={s.playerName}>{award.playerName}</strong>{team && <div className={s.awardTeam}><span className={s.teamLogo} style={{background:team.logoBackground}}><Image src={team.logoSrc} alt="" width={28} height={28} unoptimized /></span><span>{team.team}</span></div>}<p>{award.description}</p><div className={s.awardPrize}><span>{award.rewardLabel ? "Award" : "Prize money"}</span><strong>{award.rewardLabel ?? formatPrize(award.prizeInr,event.prizeCurrency)}</strong></div></div></article>;
  })}</div>{event.teamAwards?.map(award=><div className={s.honoraryAward} key={award.id}><MedalIcon size={24} aria-hidden="true" /><strong>{award.title}</strong><span>{(event.archive?.teams.find(team=>team.id===award.teamId)?.name??event.checkpoint.teams.find(team=>team.id===award.teamId)?.team)}</span><small>{formatPrize(award.prizeInr,event.prizeCurrency)}</small></div>)}{event.honoraryAwards?.map(award=><div className={s.honoraryAward} key={award.id}><MedalIcon size={24} aria-hidden="true" /><strong>{award.title}</strong><span>{award.playerName} · {event.checkpoint.teams.find(team=>team.id===award.teamId)?.team}</span><small>{award.description}</small></div>)}</section>;
}
