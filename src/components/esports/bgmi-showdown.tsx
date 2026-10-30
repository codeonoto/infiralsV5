"use client";
import {StandingsDownload} from "./standings-download";

import { formatEsportsDate,formatEsportsDateTime } from "@/lib/esports/date-time";
import Image from "next/image";
import { TeamNationalityFlag } from "./team-nationality-flag";
import { showTeamFlags } from "@/lib/esports/team-nationality";
import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowRightIcon, ArrowUpRightIcon, BroadcastIcon, CalendarBlankIcon, CaretDownIcon, CrosshairIcon, FlagCheckeredIcon, MapPinIcon, ShieldCheckIcon, UsersThreeIcon, XIcon } from "@phosphor-icons/react";
import type { BmsdCheckpoint, BmsdMatch, BmsdTeam, CompletedEsportsEvent, EventArchiveTeam, EsportsView } from "@/lib/esports/types";
import { TrophyImage as TrophyIcon } from "./trophy-image";
import { EventArchivePanel, EventArchiveOverview, EventArchiveProgression, EventRoster, EarlierQualificationStages } from "./event-archive";
import { EventPodium, EventAwards } from "./completed-event-results";
import { getPreviousBgmiDays, projectBgmiPastDay } from "@/lib/esports/bgmi-feed";
import s from "./bgmi-showdown.module.css";
import live from "./bgmi-live-feed.module.css";
import medal from "./esports-finishes.module.css";
import listing from "./completed-event-list.module.css";
import { EventNews } from "./event-news";

import { UpcomingEventOverview } from "./upcoming-event-overview";
import {officialGameWebsite} from "@/lib/esports/official-sites";
import { EsportsEventNavigation } from "./esports-event-navigation";

const formatDay = (value: string) => formatEsportsDate(new Date(`${value}T00:00:00Z`));

function TeamCode({ team }: { team: Pick<BmsdTeam,"logoSrc"|"logoBackground"> }) {
  return <span className={`${s.teamCode} ${live.teamLogo}`} style={{background:team.logoBackground}} data-team-logo title="" aria-hidden="true">{team.logoSrc?<Image src={team.logoSrc} alt="" width={48} height={48} unoptimized />:<UsersThreeIcon size={24} aria-hidden="true"/>}</span>;
}

function ChickenDinner() {
  return <span className={live.chicken} aria-hidden="true"><Image src="/dev/esports-artwork/chicken?v=oracle-20261027" alt="" width={32} height={32} unoptimized /></span>;
}
function WinMark({data}:{data:Pick<BmsdCheckpoint,"winLabel">}) {
  return data.winLabel==="Booyah"?<Image src="/assets/esports/booyah.png" alt="" width={26} height={26} unoptimized aria-hidden="true"/>:<ChickenDinner />;
}

function ChampionRush({event}:{event:CompletedEsportsEvent}) {
  if(!event.championRush)return null;
  return <section className={live.printSection} aria-labelledby="champion-rush-title"><header className={live.printHeader}><h2 id="champion-rush-title">Champion Rush</h2><span>{event.championRush.threshold?`${event.championRush.threshold} points to become eligible`:"Match point format"}</span></header><div className={live.smashContent}><ol><li><strong>Build your points</strong><p>Teams earn placement and elimination points.{event.championRush.headstart&&" Point Rush head-start points carry into Champion Rush."}</p></li><li><strong>Reach eligibility</strong><p>{event.championRush.threshold?`A team becomes eligible for the title after reaching ${event.championRush.threshold} points.`:"Teams become eligible after reaching the event’s Champion Rush threshold."}</p></li><li><strong>Win a later match</strong><p>The first eligible team to earn a Booyah in a later match wins the title. The champion can finish with fewer points than another team.</p></li></ol></div></section>;
}

function MatchPoints({ match }: { match: BmsdMatch }) {
  return <span className={live.scoreBreakdown} role="group" aria-label={match.status === "Completed" ? "Winner match points" : "Match points pending"}>
    <span><small>{match.status==="Completed"&&match.bonusPoints?`Total (+${match.bonusPoints} bonus)`:"Total points"}</small><strong>{match.status === "Completed" ? match.points : "N/A"}</strong></span>
    <span><small>Finish points</small><strong>{match.status === "Completed" ? match.finishPoints : "N/A"}</strong></span>
    <span><small>Position points</small><strong>{match.status === "Completed" ? match.positionPoints : "N/A"}</strong></span>
  </span>;
}

export function dismissTeamDialogOnBackdrop(event: PointerEvent<HTMLDialogElement>) {
  if (event.button !== 0 || event.target !== event.currentTarget) return;
  const panel = event.currentTarget;
  const bounds = panel.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) panel.close();
}

export function BgmiShowdown({ data, view, completed = false, eventTab = "overview", eventRecord, liveBadge = false, eventStatus = eventRecord?.status?"ongoing":"completed" }: { data: BmsdCheckpoint; view: EsportsView; completed?: boolean; eventTab?: string; eventRecord?: CompletedEsportsEvent; liveBadge?: boolean; eventStatus?:"upcoming"|"ongoing"|"completed" }) {
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const selectedTeam = data.teams.find(team => team.id === selectedTeamId);
  const selectedArchiveTeam = eventRecord?.archive?.teams.find(team => team.id === selectedTeamId);
  const selectedIdentity = selectedTeam ?? selectedArchiveTeam;
  const selectedRoster = selectedTeam?.roster ?? selectedArchiveTeam?.roster;
  const dialog = useRef<HTMLDialogElement>(null);
  const root=useRef<HTMLDivElement>(null),title=useRef<HTMLElement>(null);
  useLayoutEffect(()=>{if(!completed||!title.current)return;const measure=()=>root.current?.style.setProperty("--event-title-height",`${title.current!.getBoundingClientRect().height}px`);measure();const observer=new ResizeObserver(measure);observer.observe(title.current);return()=>observer.disconnect();},[completed,data.event,data.stage]);
  function inspectTeam(team: BmsdTeam | EventArchiveTeam) {
    setSelectedTeamId(team.id);
    dialog.current?.showModal();
  }

  return <div ref={root} data-event-detail-root data-detail={completed||undefined} className={`${s.hub} ${live.page}`} data-bgmi-checkpoint={`${data.date}-match-${data.completedMatches}`} data-bgmi-live={view === "live" || undefined}>
    <header data-event-heading ref={title} className={live.heading}>
      <div><div className={live.titleLine}><h1>{view === "rankings" ? "Rankings" : view === "past" ? "Past events" : eventStatus==="upcoming"?data.event:`${data.event} - ${data.stage}`}</h1>{liveBadge&&<span className={listing.liveBadge}>LIVE</span>}</div>{view === "live" && <p>{data.fullName} <span>·</span> {data.venue}</p>}</div>
      <div className={view === "live" || completed ? live.checkpoint : s.checkpoint}>{eventStatus==="upcoming"&&eventRecord?.datesLabel?<span>{eventRecord.datesLabel}</span>:<time dateTime={data.date}>{formatEsportsDate(new Date(data.date + "T00:00:00Z")).toUpperCase()}</time>}<span><i aria-hidden="true" />DAY {String(data.day).padStart(2, "0")} · {eventStatus==="upcoming"&&completed?"UPCOMING":data.smashRule.championTeamId?"SMASH COMPLETE":eventRecord?.status??(data.provider?"PUBLISHED RESULTS":completed?"COMPLETED":"LIVE VIEW")}</span></div>
    </header>
    {completed ? <>
      <EsportsEventNavigation event={eventRecord} activeTab={eventTab} mode={eventStatus} />
      {eventTab === "overview" && <>{eventStatus!=="upcoming"&&eventRecord?.archive?.organizers.length ? <p className={live.eventOrganizers}>Organized by <strong>{eventRecord.archive.organizers.join(", ")}</strong></p> : null}{eventStatus==="completed"&&eventRecord && <><EventPodium event={eventRecord} onTeamClick={inspectTeam} /><hr className={live.sectionDivider} /></>}{eventStatus!=="upcoming"&&<SplitStandings data={data} posterEvent={eventRecord} inspectTeam={inspectTeam} medals />}{eventStatus==="completed"&&eventRecord && <><hr className={live.sectionDivider} /><EventAwards event={eventRecord} /></>}{eventRecord?.championRush&&<><hr className={live.sectionDivider} /><ChampionRush event={eventRecord} /></>}{eventStatus!=="upcoming"&&data.smashRule.enabled!==false&&<><hr className={live.sectionDivider} /><SmashRule data={data} /></>}{eventRecord && <>{eventStatus!=="upcoming"&&<hr className={live.sectionDivider} />}{eventStatus==="upcoming"?<UpcomingEventOverview event={eventRecord}/>:<EventArchiveOverview event={eventRecord} />}</>}</>}
      {eventTab === "awards" && eventRecord && <EventAwards event={eventRecord} />}
      {eventTab === "matches" && <>{eventRecord?.archive && <><EventArchivePanel event={eventRecord} view="matches" onTeamClick={inspectTeam} /><hr className={live.sectionDivider} /></>}<div className={live.watchGrid}><LiveBroadcast data={data} title={`Day ${data.day} stream`} /><DaySchedule data={data} /></div><hr className={live.sectionDivider} /><SplitStandings data={data} posterEvent={eventRecord} inspectTeam={inspectTeam}/><PreviousDays data={data} posterEvent={eventRecord} inspectTeam={inspectTeam} /></>}
      {eventTab === "teams" && (eventRecord?.archive ? <EventArchivePanel event={eventRecord} view="teams" onTeamClick={inspectTeam} /> : <FinalTeams data={data} inspectTeam={inspectTeam} />)}
      {(["format","prizes","statistics"] as const).map(tab=>eventTab === tab && eventRecord?.archive ? <EventArchivePanel key={tab} event={eventRecord} view={tab} onTeamClick={inspectTeam} /> : null)}
      {eventTab === "progression" && (eventRecord?.archive && (eventRecord.id!=="bmsd-2026"||eventRecord.archive?.stages.some(s=>s.teamIds)) ? <EventArchiveProgression event={eventRecord} onTeamClick={inspectTeam} /> : <Qualification data={data} inspectTeam={inspectTeam} />)}
      {eventTab === "news" && eventRecord && <EventNews entries={eventRecord.news ?? []} />}
    </> : view === "rankings" ? <BgmiRankings data={data} posterEvent={eventRecord} inspectTeam={inspectTeam} /> : <BgmiLiveFeed data={data} posterEvent={eventRecord} inspectTeam={inspectTeam} />}

    <hr className={live.sectionDivider} />
    <details className={live.sourceRecord}><summary><span><ShieldCheckIcon size={20} aria-hidden="true" />Sources & event record</span><CaretDownIcon size={18} aria-hidden="true" /></summary><div className={live.sourceBody}><dl><div><dt>Event record</dt><dd>{eventStatus==="upcoming"?"Upcoming event":eventRecord?.status?"Ongoing event":data.provider?"Official published standings":completed?"Completed event":"Historical checkpoint"} · {eventRecord?.datesLabel??formatDay(data.date)}</dd></div><div><dt>Standings</dt><dd>{eventStatus==="upcoming"?"Awaiting the first match":<>After Match {data.standingsAfter} · Day {data.standingsDay}</>}</dd></div><div><dt>Broadcast</dt><dd>{data.provider?data.provider.name:data.broadcasts.length?"Official recordings · No real-time provider connected":"Archived results · No real-time provider connected"}</dd></div></dl>{data.standingsAfter < data.completedMatches && <p>Scores after Match {data.completedMatches} are awaiting verification. The table retains the verified Match {data.standingsAfter} results.</p>}{data.provider&&<p>{data.provider.note} Checked {formatEsportsDateTime(new Date(data.provider.checkedAt))}.</p>}<ul>{(eventRecord?[{label:"Official game website",url:officialGameWebsite[eventRecord.game]}]:data.sources).map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer"><span>{source.label}</span><ArrowUpRightIcon size={16} aria-hidden="true" /></a></li>)}</ul></div></details>
    <dialog ref={dialog} className={live.teamPanel} aria-labelledby="bgmi-team-title" onPointerDown={dismissTeamDialogOnBackdrop} onClose={() => setSelectedTeamId(null)}>
      <header className={live.teamPanelHeader}>{selectedIdentity && <TeamCode team={selectedIdentity} />}<h2 id="bgmi-team-title">{selectedTeam?.team ?? selectedArchiveTeam?.name ?? "Team details"}</h2><button type="button" className={live.teamPanelClose} aria-label="Close team details" onClick={() => dialog.current?.close()}><XIcon size={22} aria-hidden="true" /></button></header>
      {selectedIdentity && <div className={live.teamPanelBody}>
        <div className={live.teamPanelEvent}><strong>{data.event}</strong><span>{selectedTeam ? data.stage : "Tournament roster"}</span></div>
        {selectedTeam && <><div className={live.teamPanelRoute}><TrophyIcon size={18} aria-hidden="true" />{data.provider||(eventRecord?.status&&data.stage!=="Grand Finals")?<span>{data.stage} standings</span>:selectedTeam.qualificationPath?.length ? selectedTeam.qualificationPath.map((id,index) => <span className={live.teamRouteStep} key={id}>{index > 0 && <ArrowRightIcon size={16} aria-hidden="true" />}{data.qualificationStages.find(stage => stage.id === id)?.title ?? id}</span>) : <><span>{selectedTeam.qualifiedThrough}</span><ArrowRightIcon size={16} aria-hidden="true" /><span>{data.stage}</span></>}</div>
        <dl className={live.teamPanelStats}>
          <div><dt>Rank</dt><dd>#{selectedTeam.rank}</dd></div>
          <div className={live.teamPanelTotal}><dt>Total points</dt><dd>{selectedTeam.points}</dd></div>
          <div><dt>{data.winLabel??"WWCD"}</dt><dd className={live.teamPanelWins}>{selectedTeam.wins > 0 ? <><WinMark data={data} /><span>× {selectedTeam.wins}</span></> : 0}</dd></div>
          <div><dt>Matches played</dt><dd>{selectedTeam.played}</dd></div>
          <div><dt>Finish points</dt><dd>{selectedTeam.eliminations}</dd></div>
          <div><dt>Position points</dt><dd>{selectedTeam.placement}</dd></div>
          {!!selectedTeam.bonusPoints && <div><dt>Bonus points</dt><dd>{selectedTeam.bonusPoints}</dd></div>}
        </dl></>}
        {selectedRoster?.length ? <EventRoster players={selectedRoster} /> : null}
        {selectedTeam && <footer className={live.teamPanelSnapshot}><span>After Match {data.standingsAfter} · Day {data.standingsDay}</span><time dateTime={data.standingsDate}>{formatEsportsDate(new Date(data.standingsDate + "T00:00:00Z"))}</time></footer>}
      </div>}
    </dialog>
  </div>;
}

function BgmiLiveFeed({ data, inspectTeam, posterEvent }: { posterEvent?:CompletedEsportsEvent; data: BmsdCheckpoint; inspectTeam: (team: BmsdTeam) => void }) {
  return <>
    <div className={live.watchGrid} id="overview">
      <LiveBroadcast data={data} />
      <DaySchedule data={data} />
    </div>
    <hr className={live.sectionDivider} />
    <SplitStandings data={data} posterEvent={posterEvent} inspectTeam={inspectTeam} />
    {data.smashRule.enabled!==false&&<><hr className={live.sectionDivider} /><SmashRule data={data} /></>}
    <PreviousDays data={data} posterEvent={posterEvent} inspectTeam={inspectTeam} />
    {!data.provider&&<><hr className={live.sectionDivider} /><FinalTeams data={data} inspectTeam={inspectTeam} /><hr className={live.sectionDivider} /><Qualification data={data} inspectTeam={inspectTeam} /></>}
  </>;
}

function DaySchedule({ data, idPrefix = "live" }: { data: BmsdCheckpoint; idPrefix?: string }) {
  const completed = data.matches.filter(match => match.status === "Completed" || match.resultRecorded);
  if (!data.matches.length) return <aside className={live.scheduleColumn}><div className={live.scheduleHeader}><h2>Day {data.day} match results</h2></div><div className={live.recordingEmpty}><p>Full match scorecards for this day are not available in this archive.</p></div></aside>;
  return <aside className={live.scheduleColumn} aria-labelledby={`${idPrefix}-day-schedule`}>
        <div className={live.scheduleHeader}><div><h2 id={`${idPrefix}-day-schedule`}>Day {data.day} schedule</h2><p>{data.stage} · {formatEsportsDate(new Date(`${data.date}T00:00:00Z`))}</p></div><span className={live.completion}><strong>{completed.length}<small>/{data.matches.length}</small></strong><span>complete</span></span></div>
        <div className={live.scheduleList} role="list" aria-label={`Day ${data.day} matches`}>
          {data.matches.map(match => {
            const winner = match.status === "Completed" ? data.teams.find(team => team.id === match.winnerId) : undefined;
            return <div key={match.id} role="listitem" className={live.scheduleMatch} data-state={match.status}>
              <span className={live.matchNumber}>{String(match.dayMatchNumber).padStart(2, "0")}</span>
              <span className={live.mapInfo}><span className={live.mapTitle}><strong>{match.map}</strong><span className={[live.scheduleState,winner?live.winnerBadge:""].join(" ")}>{winner ? <><ChickenDinner />Winner</> : match.status === "Next" || match.status === "Live" ? <><span className={live.nextDot} />{match.status === "Live" ? "Live" : "Up next"}</> : match.resultRecorded ? "Scorecard pending" : match.status === "Pending" ? "Awaiting update" : "Queued"}</span></span><span className={live.scheduleWinner} data-slot="winner">{winner ? <><TeamCode team={winner} /><strong title={winner.team}>{winner.team}</strong></> : <span className={live.pendingWinner}>Match {match.number} overall · {match.resultRecorded ? "Winner not recorded" : "Awaiting result"}</span>}</span></span>
              <MatchPoints match={match} />
            </div>;
          })}
        </div>
      </aside>;
}

function LiveBroadcast({ data, idPrefix = "live", title = "Livestream" }: { data: BmsdCheckpoint; idPrefix?: string; title?: string }) {
  const [broadcastId, setBroadcastId] = useState(data.broadcasts[0]?.id);
  const broadcast = data.broadcasts.find(item => item.id === broadcastId) ?? data.broadcasts[0];
  const formatDate = (value: string) => formatEsportsDate(new Date(`${value}T00:00:00Z`));
  return <section className={live.broadcast} id={idPrefix === "live" ? "watch" : `${idPrefix}-watch`} aria-labelledby={`${idPrefix}-broadcast-title`}>
    <div className={live.broadcastHeader}><div><h2 id={`${idPrefix}-broadcast-title`}>{title}</h2><p>{broadcast?.channelName ?? data.broadcastLinks?.[0]?.channelName ?? "Official broadcast"} · Day {data.day}</p></div><div className={live.languages} role="group" aria-label={idPrefix === "live" ? "Broadcast language" : `Day ${data.day} broadcast language`}>{data.broadcasts.map(item => <button key={item.id} type="button" aria-pressed={broadcast?.id === item.id} onClick={() => setBroadcastId(item.id)}>{item.language}</button>)}</div></div>
    <div className={live.player}>{broadcast ? <iframe key={broadcast.videoId} loading={idPrefix === "live" ? undefined : "lazy"} src={`https://www.youtube-nocookie.com/embed/${broadcast.videoId}?autoplay=0&playsinline=1&rel=0`} title={`${data.event} ${data.stage} Day ${data.day} ${broadcast.kind} · ${broadcast.language} · ${broadcast.channelName}`} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <div className={live.recordingEmpty}><BroadcastIcon size={28} aria-hidden="true" /><p>Recording not available.</p>{data.broadcastLinks?.map(link=><a key={link.url} href={link.url} target="_blank" rel="noreferrer">{link.title}<ArrowUpRightIcon size={16} aria-hidden="true" /></a>)}</div>}</div>
    <div className={live.eventOverview}><h3>Event details</h3><dl><div className={live.detailBoxWide}><dt><MapPinIcon size={18} aria-hidden="true" />Venue</dt><dd>{data.venue}</dd></div><div><dt><TrophyIcon size={18} aria-hidden="true" />Stage</dt><dd>{data.stage}</dd></div><div><dt><CalendarBlankIcon size={18} aria-hidden="true" />Stage dates</dt><dd><time dateTime={data.stageStartsOn}>{formatDate(data.stageStartsOn)}</time> – <time dateTime={data.stageEndsOn}>{formatDate(data.stageEndsOn)}</time></dd></div><div><dt><UsersThreeIcon size={18} aria-hidden="true" />Teams</dt><dd>{data.teams.length}</dd></div><div><dt><CrosshairIcon size={18} aria-hidden="true" />Stage matches</dt><dd>{data.stageMatchCount}</dd></div></dl><div className={live.stageProgress}><span>{data.stage}</span><strong>{data.completedMatches} / {data.stageMatchCount} matches complete</strong><progress value={data.completedMatches} max={data.stageMatchCount} style={{ "--stage-match-count": data.stageMatchCount } as CSSProperties} aria-label={`${data.stage} matches completed`} /></div></div>
    <div className={live.broadcastFooter}><span><strong>{broadcast?.title ?? "Official broadcast archive"}</strong></span>{broadcast&&<a href={`https://www.youtube.com/watch?v=${broadcast.videoId}`} target="_blank" rel="noreferrer">Watch on YouTube<ArrowUpRightIcon size={14} aria-hidden="true" /></a>}</div>
  </section>;
}

function PreviousDays({ data,posterEvent,inspectTeam }: { data: BmsdCheckpoint;posterEvent?:CompletedEsportsEvent;inspectTeam:(team:BmsdTeam)=>void }) {
  return getPreviousBgmiDays(data).map(day => {
    const snapshot = projectBgmiPastDay(data, day);
    return <section key={day.id} className={live.previousDay} data-previous-day={day.day} aria-labelledby={`${day.id}-title`}>
      <hr className={live.sectionDivider} />
      <header className={live.previousDayHeading}><h2 id={`${day.id}-title`}>Day {day.day}</h2><time dateTime={day.date}>{formatEsportsDate(new Date(`${day.date}T00:00:00Z`))}</time></header>
      <div className={live.historyGrid}>
        <LiveBroadcast data={snapshot} idPrefix={day.id} title={`Day ${day.day} stream`} />
        <DaySchedule data={snapshot} idPrefix={day.id} />
      </div>
      {snapshot.teams.length?<SplitStandings data={snapshot} posterEvent={posterEvent?{...posterEvent,status:"Ongoing"}:undefined} inspectTeam={inspectTeam} caption={`Standings after Day ${day.day}`}/>:<p>Standings for this day have not been recorded.</p>}
    </section>;
  });
}

export function SplitStandings({ data, inspectTeam, medals: _medals = false, caption, posterEvent }: { posterEvent?:CompletedEsportsEvent; data: BmsdCheckpoint; inspectTeam: (team: BmsdTeam) => void; medals?: boolean; caption?:string }) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const champion=data.smashRule.championTeamId;
  const scoreOrdered = [...data.teams].sort((a,b)=>a.rank-b.rank);
  const ordered = [...scoreOrdered].sort((a,b)=>Number(b.id===champion)-Number(a.id===champion));
  void _medals;
  const place=(team:BmsdTeam)=>champion?(team.id===champion?1:ordered.filter(t=>t.id!==champion).findIndex(t=>t.id===team.id)+2):team.rank;
  const split = Math.ceil(ordered.length / 2);
  const groups = ordered.length > 1 ? [ordered.slice(0, split), ordered.slice(split)] : [ordered];
  const snapshotDate = formatEsportsDate(new Date(`${data.standingsDate}T00:00:00Z`));
  const hasBonus = ordered.some(team=>(team.bonusPoints??0)>0);
  const threshold=data.smashRule.enabled!==false&&data.day>=data.smashRule.enabledFromDay?data.smashRule.threshold:undefined;
  const matchingCount = ordered.filter(team => `${team.team} ${team.code}`.toLowerCase().includes(normalizedQuery)).length;

  return <section className={live.standingsSection} id="standings" data-bgmi-standings="true" data-smash-decided={Boolean(champion)||undefined} aria-labelledby="live-standings-title">
    <header className={live.standingsHeading}><h2 id="live-standings-title">Standings</h2><StandingsDownload data={data} event={posterEvent}/><input type="search" aria-label="Search standings by team" placeholder="Search team" value={query} onChange={event => setQuery(event.target.value)} /></header>


    <div className={live.standingsGrid}>
      {groups.map((group, index) => {
        const rows = group.filter(team => `${team.team} ${team.code}`.toLowerCase().includes(normalizedQuery));
        const range = group.length ? `${String(group[0].rank).padStart(2, "0")}–${String(group.at(-1)!.rank).padStart(2, "0")}` : "";
        return <section className={live.standingsCard} key={index} aria-label={range ? `Ranks ${range}` : "Standings group"} data-standing-group={index + 1}>
          <div className={live.standingsScroll} tabIndex={0} role="region" aria-label={`Standings${range ? ` ranks ${range}` : ""}, horizontally scrollable`}>
            <table className={live.standingsTable}><caption className={s.srOnly}>{caption??<>{data.event} {data.stage}, ranks {range}, {data.verifiedOn ? "final standings" : "verified"} after Match {data.standingsAfter}, Day {data.standingsDay}, on {snapshotDate}.{data.verifiedOn && ` Source checked on ${formatEsportsDate(data.verifiedOn)}.`}</>}</caption><thead><tr><th scope="col">#</th><th scope="col">Team</th><th scope="col"><abbr title="Matches played">MP</abbr></th><th scope="col"><abbr title={data.winLabel??"Winner Winner Chicken Dinner"}>{data.winLabel??"WWCD"}</abbr></th><th scope="col"><abbr title="Finish points">Finish</abbr></th><th scope="col"><abbr title="Position points">Position</abbr></th>{hasBonus&&<th scope="col">Bonus</th>}<th scope="col">Total</th></tr></thead><tbody>{rows.map(team => <tr key={team.id} data-standing-id={team.id} data-rank={team.rank} data-smash-qualified={threshold!==undefined&&team.points>=threshold||undefined} data-smash-cutoff={threshold!==undefined&&team.points>=threshold&&(scoreOrdered.find(t=>t.rank===team.rank+1)?.points??-1)<threshold||undefined} className={medal.medalRow} data-champion={team.id===champion||undefined} data-medal={place(team)<=3 ? place(team) : undefined}><td>{String(place(team)).padStart(2, "0")}{team.id===champion&&<span className={live.smashWinner}>SMASH WINNER</span>}</td><th scope="row"><button type="button" title={team.team} onClick={() => inspectTeam(team)}><TeamNationalityFlag countryCode={team.countryCode} visible={showTeamFlags(data.teams)}/><TeamCode team={team} /><span>{team.team}</span></button></th><td>{team.played}</td><td><span className={live.wwcdValue} role={team.wins > 0 ? "img" : undefined} aria-label={team.wins > 0 ? `${team.wins} ${data.winLabel==="Booyah"?"Booyahs":"chicken dinners"}` : undefined}>{team.wins > 0 ? <><WinMark data={data} /><span aria-hidden="true">× {team.wins}</span></> : 0}</span></td><td>{team.eliminations}</td><td>{team.placement}</td>{hasBonus&&<td>{team.bonusPoints??0}</td>}<td className={live.standingTotal}>{team.points}{threshold!==undefined&&team.points>=threshold&&(scoreOrdered.find(t=>t.rank===team.rank+1)?.points??-1)<threshold&&<span className={live.smashTarget}>SMASH POINT: {threshold}</span>}</td></tr>)}{!rows.length && <tr data-standing-empty="true"><td colSpan={hasBonus?8:7}><p className={live.standingsEmpty} role="status"><span>{normalizedQuery ? "No matching teams in this group." : "Standings are not available yet."}</span>{normalizedQuery && <button type="button" onClick={() => setQuery("")}>Clear search</button>}</p></td></tr>}</tbody></table>

          </div>
        </section>;
      })}
    </div>
    <span className={s.srOnly} role="status">{matchingCount} teams found</span>
  </section>;
}

function BgmiRankings({ data, inspectTeam, posterEvent }: { posterEvent?:CompletedEsportsEvent; data: BmsdCheckpoint; inspectTeam: (team: BmsdTeam) => void }) {
  return <SplitStandings data={data} posterEvent={posterEvent} inspectTeam={inspectTeam} />;
}
function BracketTrack() {
  return <svg className={live.wireTrack} viewBox="0 0 100 2" preserveAspectRatio="none" aria-hidden="true"><path d="M0 1 H100" /></svg>;
}

function Qualification({ data, inspectTeam }: { data: BmsdCheckpoint; inspectTeam: (team: BmsdTeam) => void }) {
  const direct = data.qualificationStages.find(stage => stage.finalistRoute === "Direct qualifiers");
  const semifinal = data.qualificationStages.find(stage => stage.finalistRoute === "Semifinals");
  const lastChance = data.qualificationStages.find(stage => stage.finalistRoute === "Last chance");
  const final = data.qualificationStages.find(stage => stage.id === "grand-finals");
  const rounds = [direct, semifinal, lastChance].filter(stage => !!stage);
  const finalSlots = (stage: typeof direct) => stage?.advances.find(edge => edge.targetId === final?.id)?.count ?? 0;
  const lastChanceSlots = semifinal?.advances.find(edge => edge.targetId === lastChance?.id)?.count ?? 0;
  const earlier = data.qualificationStages.filter(stage => !rounds.includes(stage) && stage !== final);
  return <section className={live.printSection} id="progression" aria-labelledby="road-title">
    <header className={live.printHeader}><h2 id="road-title">Road to final</h2><span>{data.qualificationStages[0]?.entrants ?? 0} invited · {data.teams.length} finalists</span></header>
    <div className={live.bracketScroll} role="region" aria-label="Qualification playoff bracket">
      <div className={live.playoffBracket}>
        {rounds.map(stage => <section key={stage.id} id={`stage-${stage.id}`} className={live.bracketCard} data-round={stage.finalistRoute}>
          <header><div><h3>{stage.title}</h3><time dateTime={stage.endsOn}>{stage === direct ? `Confirmed ${formatDay(stage.endsOn)}` : `${formatDay(stage.startsOn)} – ${formatDay(stage.endsOn)}`}</time></div><span className={live.roundBadge}><strong>{finalSlots(stage)}</strong><small>{stage === direct ? "Direct" : "Advance"}</small></span></header>
          <div className={live.bracketTeams} data-dense={stage === semifinal || undefined}>{data.teams.filter(team => team.qualifiedThrough === stage.finalistRoute).map(team => <button key={team.id} type="button" onClick={() => inspectTeam(team)} aria-label={`View ${team.team} details`}><TeamCode team={team} /><span>{team.team}</span><ShieldCheckIcon size={14} aria-hidden="true" /></button>)}</div>
          <footer>{stage === direct ? <><span>Group A · Top {finalSlots(stage)}</span><strong>Skip Semifinals & Last Chance</strong></> : stage === semifinal ? <><span>{stage.entrants} teams · {finalSlots(stage)} finals places</span><strong>Places {finalSlots(stage)+1}–{stage.entrants} to Last Chance</strong></> : <><span>{stage.entrants} teams · {finalSlots(stage)} finals places</span><strong>{stage.entrants-finalSlots(stage)} teams eliminated</strong></>}</footer>
        </section>)}
        {direct && final && <a className={`${live.bracketWire} ${live.directWire}`} href={`#stage-${final.id}`} aria-label={`${finalSlots(direct)} direct qualifiers advance to ${final.title}`}><BracketTrack /><span>{finalSlots(direct)} direct to final</span><ArrowRightIcon size={18} aria-hidden="true" /></a>}
        {semifinal && final && <a className={live.semiFinalWire} href={`#stage-${final.id}`} aria-label={`Top ${finalSlots(semifinal)} from ${semifinal.title} advance to ${final.title}`}><div className={live.semiRoute} aria-hidden="true"><i /><i /><i /></div><span>Top {finalSlots(semifinal)} to final</span><ArrowRightIcon size={18} aria-hidden="true" /></a>}
        {semifinal && lastChance && <a className={`${live.bracketWire} ${live.lastChanceWire}`} href={`#stage-${lastChance.id}`} aria-label={`${lastChanceSlots} teams from ${semifinal.title} advance to ${lastChance.title}`}><BracketTrack /><span>{lastChanceSlots} to Last Chance</span><ArrowRightIcon size={18} aria-hidden="true" /></a>}
        {lastChance && final && <a className={`${live.bracketWire} ${live.finalWire}`} href={`#stage-${final.id}`} aria-label={`Top ${finalSlots(lastChance)} from ${lastChance.title} advance to ${final.title}`}><BracketTrack /><span>Top {finalSlots(lastChance)} to final</span><ArrowRightIcon size={18} aria-hidden="true" /></a>}
        {final && <section id={`stage-${final.id}`} className={`${live.bracketCard} ${live.bracketFinal}`}><header><TrophyIcon size={32} aria-hidden="true" /><div><h3>{final.title}</h3><time dateTime={final.startsOn}>{formatDay(final.startsOn)} – {formatDay(final.endsOn)}</time></div><span className={live.roundBadge}><strong>{data.teams.length}</strong><small>Teams</small></span></header><div className={live.finalSlots}>{rounds.map(stage => <span key={stage.id} data-source-route={stage.finalistRoute}><strong>{finalSlots(stage)}</strong>{stage.finalistRoute === "Direct qualifiers" ? "Direct" : stage.title}</span>)}</div><div className={live.bracketTeams} data-dense>{data.teams.map(team => <button key={team.id} type="button" data-source-route={team.qualifiedThrough} onClick={() => inspectTeam(team)} aria-label={`View ${team.team} details`}><TeamCode team={team} /><span>{team.team}</span></button>)}</div><footer><span><MapPinIcon size={16} aria-hidden="true" />{data.venue}</span><div className={live.stageProgress}><span>Matches complete</span><strong>{data.completedMatches} / {data.stageMatchCount}</strong><progress value={data.completedMatches} max={data.stageMatchCount} style={{ "--stage-match-count": data.stageMatchCount } as CSSProperties} aria-label="Grand Finals progress in qualification bracket" /></div></footer></section>}
      </div>
    </div>
    <EarlierQualificationStages stages={earlier.map(stage=>({id:stage.id,name:stage.title,startsOn:stage.startsOn,endsOn:stage.endsOn,description:stage.description,rules:stage.advances.map(edge=>({group:"Stage Rules",rank:edge.label.replace(/\s*·\s*Eliminated$/i,""),destination:data.qualificationStages.find(target=>target.id===edge.targetId)?.title??"Eliminated"}))}))} />
  </section>;
}

function FinalTeams({ data, inspectTeam }: { data: BmsdCheckpoint; inspectTeam: (team: BmsdTeam) => void }) {
  return <section className={live.printSection} id="teams" aria-labelledby="final-teams-title"><header className={live.printHeader}><h2 id="final-teams-title">The final {data.teams.length}</h2><span>{data.stage}</span></header><div className={live.finalTeams}>{data.teams.map(team => {
    const stage = data.qualificationStages.find(item => item.finalistRoute === team.qualifiedThrough);
    return <button type="button" key={team.id} onClick={() => inspectTeam(team)}><span className={live.cardFlag}><TeamNationalityFlag countryCode={team.countryCode} visible={showTeamFlags(data.teams)}/></span><TeamCode team={team} /><span><strong>{team.team}</strong><small>{team.qualifiedThrough}</small>{stage && <time dateTime={stage.endsOn}>Qualified {formatDay(stage.endsOn)}</time>}</span><ArrowUpRightIcon size={18} aria-hidden="true" /></button>;
  })}</div></section>;
}

function SmashRule({ data }: { data: BmsdCheckpoint }) {
  const rule = data.smashRule;
  return <section className={live.printSection} id="smash-rule" aria-labelledby="smash-title"><header className={live.printHeader}><h2 id="smash-title">Smash rule</h2><span>Grand Finals · Day {rule.enabledFromDay}</span></header><div className={live.smashContent}><div className={live.smashFormula}><TrophyIcon size={26} aria-hidden="true" /><div><span>Match point target</span><strong>{rule.threshold!==undefined?`${rule.threshold} points`:`Leader after Match ${rule.thresholdAfterMatch}`}<span>{rule.threshold!==undefined?"Confirmed threshold":`+ ${rule.thresholdOffset} points`}</span></strong></div></div><ol><li><strong>Set the target</strong><p>{rule.threshold!==undefined?`The confirmed match point target is ${rule.threshold} points, active from Day ${rule.enabledFromDay}.`:`Normal scoring applies through Match ${rule.thresholdAfterMatch}. Add ${rule.thresholdOffset} to the leader’s total to set the Day ${rule.enabledFromDay} target.`}</p></li><li><strong>Become eligible</strong><p>A team becomes match point eligible when its total reaches or passes that target.</p></li><li><strong>Win a later match</strong><p>The first eligible team to earn a chicken dinner in a later match wins the title. A win in the match that reaches the target does not count.</p></li></ol><div className={live.smashFallback}><FlagCheckeredIcon size={20} aria-hidden="true" /><p>{rule.championTeamId?`${data.teams.find(t=>t.id===rule.championTeamId)?.team??"Champion"} won Smash in Match ${rule.decidedAfterMatch}.` : <>If no eligible team wins by Match {rule.finalMatch}, the team with the most points becomes champion.</>}</p></div></div></section>;
}
