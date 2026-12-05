"use client";

import { EsportsEmptyState } from "./esports-empty-state";
import {StandingsDownload} from "./standings-download";

import { formatEsportsDate,formatEsportsDateTime } from "@/lib/esports/date-time";
import Image from "next/image";
import { TeamFlagScope, TeamNationalityFlag } from "./team-nationality-flag";
import { competitionShowsTeamFlags } from "@/lib/esports/team-nationality";
import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { ArrowRightIcon, ArrowUpRightIcon, BroadcastIcon, CalendarBlankIcon, CrosshairIcon, FlagCheckeredIcon, MapPinIcon, ShieldCheckIcon, UsersThreeIcon, XIcon } from "@phosphor-icons/react";
import type { BmsdCheckpoint, BmsdMatch, BmsdTeam, CompletedEsportsEvent, EventArchiveTeam, EsportsView, GameId } from "@/lib/esports/types";
import type { EventSection } from "@/lib/esports/event-sections";
import { TrophyImage as TrophyIcon } from "./trophy-image";
import { EventArchivePanel, EventArchiveOverview, EventArchiveEliminators, EventArchiveProgression, EventRoster, EarlierQualificationStages } from "./event-archive";
import { EventPodium, EventAwards } from "./completed-event-results";
import { getPreviousBgmiDays, projectBgmiPastDay } from "@/lib/esports/bgmi-feed";
import s from "./bgmi-showdown.module.css";
import live from "./bgmi-live-feed.module.css";
import medal from "./esports-finishes.module.css";
import listing from "./completed-event-list.module.css";
import { EventNews } from "./event-news";
import { EventOverviewHeading, EventSources } from "./event-overview-section";
import { EventFinishBadge } from "./event-card-podium";
import { eventSmashResult } from "@/lib/esports/event-podium";
import eventLayout from "./competition-event-layout.module.css";

import { UpcomingEventOverview } from "./upcoming-event-overview";
import {officialGameWebsite} from "@/lib/esports/official-sites";
import { EsportsEventNavigation } from "./esports-event-navigation";
import { EsportsWinMark, StandingsWinCount } from "./esports-win-mark";
import { CompetitionReportDialog, type CompetitionReport, type EntityReport } from "./competition-report-dialog";
import { namedAwardPlayer } from "@/lib/esports/competition-roster";
import { EsportsReportTrigger } from "./esports-report-trigger";
import { esportsHref } from "@/lib/esports/section-navigation";

const formatDay = (value: string) => formatEsportsDate(new Date(`${value}T00:00:00Z`));

function TeamCode({ team }: { team: Pick<BmsdTeam,"logoSrc"|"logoBackground"|"countryCode"> }) {
  return <><TeamNationalityFlag countryCode={team.countryCode}/><span className={`${s.teamCode} ${live.teamLogo}`} style={{background:team.logoBackground}} data-team-logo title="" aria-hidden="true">{team.logoSrc?<Image src={team.logoSrc} alt="" width={48} height={48} unoptimized />:<UsersThreeIcon size={24} aria-hidden="true"/>}</span></>;
}

export function ChampionRush({event}:{event:Pick<CompletedEsportsEvent,"championRush">}) {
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

export function BgmiShowdown({ data, view, completed = false, eventTab = "overview", eventRecord, game = eventRecord?.game ?? "bgmi", liveBadge = false, eventStatus = eventRecord?.status?"ongoing":"completed", preview, masthead, sections }: { data: BmsdCheckpoint; view: EsportsView; completed?: boolean; eventTab?: string; eventRecord?: CompletedEsportsEvent; game?:GameId; liveBadge?: boolean; eventStatus?:"upcoming"|"ongoing"|"completed"; preview?:boolean; masthead?: ReactNode; sections?: EventSection[] }) {
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [report,setReport] = useState<CompetitionReport>();
  const selectedTeam = data.teams.find(team => team.id === selectedTeamId);
  const selectedArchiveTeam = eventRecord?.archive?.teams.find(team => team.id === selectedTeamId);
  const selectedIdentity = selectedTeam ?? selectedArchiveTeam;
  const selectedRoster = selectedTeam?.roster ?? selectedArchiveTeam?.roster;
  const dialog = useRef<HTMLDialogElement>(null);
  const archiveReport = !preview && eventRecord?.archive ? eventRecord : undefined;
  const stageId = archiveReport?.archive?.stages.find(stage => stage.name === data.stage)?.id ?? "";
  const inspectEntity = archiveReport ? (entity:EntityReport) => setReport({entity}) : undefined;
  function inspectTeam(team: BmsdTeam | EventArchiveTeam) {
    if (archiveReport?.archive?.teams.some(item => item.id === team.id)) {
      setReport({teamId:team.id,stageId,label:"name" in team ? team.name : team.team});
      return;
    }
    setSelectedTeamId(team.id);
    dialog.current?.showModal();
  }

  const flags = competitionShowsTeamFlags({game,teams:data.teams,showTeamFlags:eventRecord?.showTeamFlags});
  const sectionLayout = preview ? eventLayout.sections : eventLayout.framedSections;
  return <TeamFlagScope visible={flags}><div data-event-detail-root data-detail={completed||undefined} data-shared-event-layout={completed && !preview || undefined}
    className={`${s.hub} ${live.page}`} data-bgmi-checkpoint={`${data.date}-match-${data.completedMatches}`} data-bgmi-live={view === "live" || undefined}>
    {completed && !preview && eventRecord ? <>
      <EsportsEventNavigation event={eventRecord} activeTab={eventTab} mode={eventStatus} sections={sections}
        identity={{game:eventRecord.game,name:eventRecord.name,logo:eventRecord.logoSrc,logoVariants:eventRecord.logoVariants,
          status:liveBadge?"Live now":eventStatus==="upcoming"?"Upcoming":eventStatus==="ongoing"?"Ongoing":"Completed",
          primaryHeading:eventTab!=="overview"||!masthead}}/>
    </> : <header data-event-heading className={live.heading}>
      <div><div className={live.titleLine}><h1>{view === "rankings" ? "Rankings" : view === "past" ? "Past events" : eventStatus==="upcoming"?data.event:`${data.event} - ${data.stage}`}</h1>{liveBadge&&<span className={listing.liveBadge}>LIVE</span>}</div>{view === "live" && <p>{data.fullName} <span>·</span> {data.venue}</p>}</div>
      <div className={view === "live" || completed ? live.checkpoint : s.checkpoint}>{eventStatus==="upcoming"&&eventRecord?.datesLabel?<span>{eventRecord.datesLabel}</span>:<time dateTime={data.date}>{formatEsportsDate(new Date(data.date + "T00:00:00Z")).toUpperCase()}</time>}<span><i aria-hidden="true" />DAY {String(data.day).padStart(2, "0")} · {eventStatus==="upcoming"&&completed?"UPCOMING":data.smashRule.championTeamId?"SMASH COMPLETE":eventRecord?.status??(data.provider?"PUBLISHED RESULTS":completed?"COMPLETED":"LIVE VIEW")}</span></div>
    </header>}
    {completed ? <>
      {eventTab === "overview" && <div className={sectionLayout}>
        {!preview && masthead}
        {eventStatus === "completed" && eventRecord?.podium.length ? <EventPodium event={eventRecord} onTeamClick={inspectTeam}/> : null}
        {eventStatus !== "upcoming" && data.teams.length > 0 && <SplitStandings data={data} posterEvent={eventRecord} inspectTeam={inspectTeam} medals/>}
        {eventRecord?.championRush && <ChampionRush event={eventRecord}/>}
        {eventStatus !== "upcoming" && data.smashRule.enabled !== false && <SmashRule data={data}/>}
        {eventRecord && (eventStatus === "upcoming" ? <UpcomingEventOverview event={eventRecord}/> : <EventArchiveOverview event={eventRecord}/>)}
        <EventSources sources={eventRecord?.archive?.sources?.length ? eventRecord.archive.sources
          : data.sources.length ? data.sources : eventRecord ? [{label:"Official game website",url:officialGameWebsite[eventRecord.game]}] : []}
          facts={[
            ["Event dates",eventRecord?.datesLabel ?? formatDay(data.date)],
            ["Event status",eventStatus === "upcoming" ? "Upcoming" : eventStatus === "ongoing" ? "Ongoing" : "Completed"],
            ...(data.standingsAfter > 0 ? [["Standings",`After Match ${data.standingsAfter} · Day ${data.standingsDay}`] as [string,string]] : []),
          ]}>
          {data.standingsAfter < data.completedMatches && <p>Scores after Match {data.completedMatches} are awaiting verification. The table shows the verified Match {data.standingsAfter} results.</p>}
          {data.provider && <p>{data.provider.note} Checked {formatEsportsDateTime(new Date(data.provider.checkedAt))}.</p>}
        </EventSources>
      </div>}
      {eventTab === "awards" && eventRecord && <div className={sectionLayout}>
        <EventAwards event={eventRecord} showFlags={flags} onInspectTeam={id => {
          const team = eventRecord.archive?.teams.find(row => row.id === id) ?? data.teams.find(row => row.id === id);
          if (team) inspectTeam(team);
        }} renderRecipient={award => {
          if (!inspectEntity || !award.teamId) return null;
          const team = eventRecord.archive?.teams.find(row => row.id === award.teamId);
          const player = team && namedAwardPlayer(team.roster,award.playerName);
          return team && player ? <EsportsReportTrigger label={`View ${player.name} stats`} onClick={() =>
            inspectEntity({kind:"player",id:player.id,teamId:team.id,label:player.name})}>{award.playerName}</EsportsReportTrigger> : null;
        }}/><EventArchiveEliminators event={eventRecord}/>
      </div>}
      {eventTab === "matches" && <div className={sectionLayout}>
        {eventRecord?.archive && <EventArchivePanel event={eventRecord} view="matches" onTeamClick={inspectTeam} onInspectReport={inspectEntity}/>}
        <div className={`${live.watchGrid} ${eventLayout.matchWatch}`}><LiveBroadcast data={data} title={`Day ${data.day} stream`}/><DaySchedule data={data}/></div>
        <SplitStandings data={data} posterEvent={eventRecord} inspectTeam={inspectTeam}/>
        <PreviousDays data={data} posterEvent={eventRecord} inspectTeam={inspectTeam}/>
      </div>}
      {eventTab === "teams" && (eventRecord?.archive ? <EventArchivePanel event={eventRecord} view="teams" onTeamClick={inspectTeam} onInspectReport={inspectEntity}/> : <FinalTeams data={data} inspectTeam={inspectTeam} />)}
      {(["prizes","statistics"] as const).map(tab=>eventTab === tab && eventRecord?.archive ? <EventArchivePanel key={tab} event={eventRecord} view={tab} onTeamClick={inspectTeam} onInspectReport={inspectEntity}/> : null)}
      {eventTab === "progression" && (eventRecord?.archive && (eventRecord.id!=="bmsd-2026"||eventRecord.archive?.stages.some(s=>s.teamIds)) ? <EventArchiveProgression event={eventRecord} onTeamClick={inspectTeam} /> : <Qualification data={data} inspectTeam={inspectTeam} />)}
      {eventTab === "news" && eventRecord && <EventNews entries={eventRecord.news ?? []} />}
    </> : view === "rankings" ? <BgmiRankings data={data} posterEvent={eventRecord} inspectTeam={inspectTeam} /> : <BgmiLiveFeed data={data} posterEvent={eventRecord} inspectTeam={inspectTeam} />}

    {archiveReport && report && <CompetitionReportDialog scope={{id:archiveReport.id,game:archiveReport.game,name:archiveReport.name}}
      initial={report} matchesPath={esportsHref(archiveReport.game,"events/" + archiveReport.slug,{tab:"matches"})}
      onClose={() => setReport(undefined)}/>}
    <dialog ref={dialog} className={live.teamPanel} aria-labelledby="bgmi-team-title" onPointerDown={dismissTeamDialogOnBackdrop} onClose={() => setSelectedTeamId(null)}>
      <header className={live.teamPanelHeader}>{selectedIdentity && <TeamCode team={selectedIdentity} />}<h2 id="bgmi-team-title">{selectedTeam?.team ?? selectedArchiveTeam?.name ?? "Team details"}</h2><button type="button" className={live.teamPanelClose} aria-label="Close team details" onClick={() => dialog.current?.close()}><XIcon size={22} aria-hidden="true" /></button></header>
      {selectedIdentity && <div className={live.teamPanelBody}>
        <div className={live.teamPanelEvent}><strong>{data.event}</strong><span>{selectedTeam ? data.stage : "Tournament roster"}</span></div>
        {selectedTeam && <><div className={live.teamPanelRoute}><TrophyIcon size={18} aria-hidden="true" />{data.provider||(eventRecord?.status&&data.stage!=="Grand Finals")?<span>{data.stage} standings</span>:selectedTeam.qualificationPath?.length ? selectedTeam.qualificationPath.map((id,index) => <span className={live.teamRouteStep} key={id}>{index > 0 && <ArrowRightIcon size={16} aria-hidden="true" />}{data.qualificationStages.find(stage => stage.id === id)?.title ?? id}</span>) : <><span>{selectedTeam.qualifiedThrough}</span><ArrowRightIcon size={16} aria-hidden="true" /><span>{data.stage}</span></>}</div>
        <dl className={live.teamPanelStats}>
          <div><dt>Rank</dt><dd>#{selectedTeam.rank}</dd></div>
          <div className={live.teamPanelTotal}><dt>Total points</dt><dd>{selectedTeam.points}</dd></div>
          <div><dt>{data.winLabel??"WWCD"}</dt><dd className={live.teamPanelWins}>{selectedTeam.wins > 0 ? <><EsportsWinMark booyah={data.winLabel === "Booyah"}/><span>× {selectedTeam.wins}</span></> : 0}</dd></div>
          <div><dt>Matches played</dt><dd>{selectedTeam.played}</dd></div>
          <div><dt>Finish points</dt><dd>{selectedTeam.eliminations}</dd></div>
          <div><dt>Position points</dt><dd>{selectedTeam.placement}</dd></div>
          {!!selectedTeam.bonusPoints && <div><dt>Bonus points</dt><dd>{selectedTeam.bonusPoints}</dd></div>}
        </dl></>}
        {selectedRoster?.length ? <EventRoster players={selectedRoster} /> : null}
        {selectedTeam && <footer className={live.teamPanelSnapshot}><span>After Match {data.standingsAfter} · Day {data.standingsDay}</span><time dateTime={data.standingsDate}>{formatEsportsDate(new Date(data.standingsDate + "T00:00:00Z"))}</time></footer>}
      </div>}
    </dialog>
  </div></TeamFlagScope>;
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
  if (!data.matches.length) return <aside className={live.scheduleColumn}><div className={live.scheduleHeader}><h2>Day {data.day} match results</h2></div>
    <EsportsEmptyState title="Scorecards unavailable" description="This archive has no full scorecards for the selected day."/></aside>;
  return <aside className={live.scheduleColumn} aria-labelledby={`${idPrefix}-day-schedule`}>
        <div className={live.scheduleHeader}><div><h2 id={`${idPrefix}-day-schedule`}>Day {data.day} schedule</h2><p>{data.stage} · {formatEsportsDate(new Date(`${data.date}T00:00:00Z`))}</p></div><span className={live.completion}><strong>{completed.length}<small>/{data.matches.length}</small></strong><span>complete</span></span></div>
        <div className={live.scheduleList} role="list" aria-label={`Day ${data.day} matches`}>
          {data.matches.map(match => {
            const winner = match.status === "Completed" ? data.teams.find(team => team.id === match.winnerId) : undefined;
            return <div key={match.id} role="listitem" className={live.scheduleMatch} data-state={match.status}>
              <span className={live.matchNumber}>{String(match.dayMatchNumber).padStart(2, "0")}</span>
              <span className={live.mapInfo}><span className={live.mapTitle}><strong>{match.map}</strong><span className={[live.scheduleState,winner?live.winnerBadge:""].join(" ")}>{winner ? <><EsportsWinMark/>Winner</> : match.status === "Next" || match.status === "Live" ? <><span className={live.nextDot} />{match.status === "Live" ? "Live" : "Up next"}</> : match.resultRecorded ? "Scorecard pending" : match.status === "Pending" ? "Awaiting update" : "Queued"}</span></span><span className={live.scheduleWinner} data-slot="winner">{winner ? <><TeamCode team={winner} /><strong title={winner.team}>{winner.team}</strong></> : <span className={live.pendingWinner}>Match {match.number} overall · {match.resultRecorded ? "Winner not recorded" : "Awaiting result"}</span>}</span></span>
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
    <div className={live.player} data-unavailable={!broadcast || undefined}>{broadcast ? <iframe key={broadcast.videoId} loading={idPrefix === "live" ? undefined : "lazy"} src={`https://www.youtube-nocookie.com/embed/${broadcast.videoId}?autoplay=0&playsinline=1&rel=0`} title={`${data.event} ${data.stage} Day ${data.day} ${broadcast.kind} · ${broadcast.language} · ${broadcast.channelName}`} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <EsportsEmptyState title="Recording unavailable" icon={<BroadcastIcon size={24}/>}
      action={data.broadcastLinks?.map(link=><a key={link.url} href={link.url} target="_blank" rel="noreferrer">{link.title}<ArrowUpRightIcon size={16} aria-hidden="true" /></a>)}/>}</div>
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

export function SplitStandings({ data, inspectTeam, medals: overview = false, caption, posterEvent }: { posterEvent?:CompletedEsportsEvent; data: BmsdCheckpoint; inspectTeam: (team: BmsdTeam) => void; medals?: boolean; caption?:string }) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const champion=data.smashRule.championTeamId;
  const scoreOrdered = [...data.teams].sort((a,b)=>a.rank-b.rank);
  const ordered = [...scoreOrdered].sort((a,b)=>Number(b.id===champion)-Number(a.id===champion));
  const place=(team:BmsdTeam)=>champion?(team.id===champion?1:ordered.filter(t=>t.id!==champion).findIndex(t=>t.id===team.id)+2):team.rank;
  const finished = overview && posterEvent && posterEvent.status !== "Ongoing";
  const smashWinner = finished ? eventSmashResult(posterEvent)?.championTeamId : undefined;
  function finishRank(team: BmsdTeam) {
    if (!finished) return;
    if (team.id === smashWinner) return 1;
    const rank = posterEvent.podium.find(finish => finish.teamId === team.id)?.rank ?? (posterEvent.podium.length ? undefined : place(team));
    return rank && rank <= 3 ? rank : undefined;
  }
  const split = Math.ceil(ordered.length / 2);
  const groups = overview ? Array.from({length:Math.ceil(ordered.length/8)},(_,index) => ordered.slice(index*8,index*8+8))
    : ordered.length > 1 ? [ordered.slice(0,split),ordered.slice(split)] : [ordered];
  const snapshotDate = formatEsportsDate(new Date(`${data.standingsDate}T00:00:00Z`));
  const hasBonus = ordered.some(team=>(team.bonusPoints??0)>0);
  const threshold=data.smashRule.enabled!==false&&data.day>=data.smashRule.enabledFromDay?data.smashRule.threshold:undefined;
  const matchingCount = ordered.filter(team => `${team.team} ${team.code}`.toLowerCase().includes(normalizedQuery)).length;

  const search=<input type="search" aria-label="Search standings by team" placeholder="Name or code" value={query} onChange={event => setQuery(event.target.value)}/>;
  const download=<StandingsDownload data={data} event={posterEvent}/>;
  return <section className={live.standingsSection} id="standings" data-bgmi-standings="true" data-smash-decided={Boolean(champion)||undefined}
    data-layout={overview ? "live-feed" : undefined} data-compact={overview || undefined} data-overview-table={overview || undefined} aria-labelledby="live-standings-title">
    {overview ? <>
      <EventOverviewHeading title="Points table" id="live-standings-title" detail={`${data.stage} · After match ${data.standingsAfter}`} action={download}/>
      <div className={live.standingFilters}><label className={live.standingSearch}><span>Search team</span>{search}</label></div>
    </> : <header className={live.standingsHeading}><h2 id="live-standings-title">Standings</h2>{download}{search}</header>}


    <div className={live.standingsGrid}>
      {groups.map((group, index) => {
        const rows = group.filter(team => `${team.team} ${team.code}`.toLowerCase().includes(normalizedQuery));
        const range = group.length ? `${String(group[0].rank).padStart(2, "0")}–${String(group.at(-1)!.rank).padStart(2, "0")}` : "";
        return <section className={live.standingsCard} key={index} aria-label={range ? `Ranks ${range}` : "Standings group"} data-standing-group={index + 1}>
          <div className={live.standingsScroll} tabIndex={0} role="region" aria-label={`Standings${range ? ` ranks ${range}` : ""}, horizontally scrollable`}>
            <table className={live.standingsTable}><caption className={s.srOnly}>{caption??<>{data.event} {data.stage}, ranks {range}, {data.verifiedOn ? "final standings" : "verified"} after Match {data.standingsAfter}, Day {data.standingsDay}, on {snapshotDate}.{data.verifiedOn && ` Source checked on ${formatEsportsDate(data.verifiedOn)}.`}</>}</caption><thead><tr><th scope="col">#</th><th scope="col">Team</th><th scope="col"><abbr title="Matches played">MP</abbr></th><th scope="col"><abbr title={data.winLabel??"Winner Winner Chicken Dinner"}>{data.winLabel??"WWCD"}</abbr></th><th scope="col"><abbr title="Finish points">Finish</abbr></th><th scope="col"><abbr title="Position points">Position</abbr></th>{hasBonus&&<th scope="col">Bonus</th>}<th scope="col">Total</th></tr></thead><tbody>{rows.map(team => <tr key={team.id} data-standing-id={team.id} data-rank={team.rank} data-smash-qualified={threshold!==undefined&&team.points>=threshold||undefined} data-smash-cutoff={threshold!==undefined&&team.points>=threshold&&(scoreOrdered.find(t=>t.rank===team.rank+1)?.points??-1)<threshold||undefined} className={medal.medalRow} data-champion={team.id===champion||undefined} data-medal={overview ? finishRank(team) : place(team)<=3 ? place(team) : undefined}><td>{String(place(team)).padStart(2, "0")}{!overview && team.id===champion&&<span className={live.smashWinner}>SMASH WINNER</span>}</td><th scope="row"><div className={overview ? live.standingTeam : undefined}><button type="button" title={team.team} onClick={() => inspectTeam(team)}><TeamCode team={team} /><span>{team.team}</span></button>{finished && <EventFinishBadge className={live.standingResult} rank={finishRank(team) ?? 0} smashWinner={team.id === smashWinner}/>}</div></th><td>{team.played}</td><td><StandingsWinCount wins={team.wins} booyah={data.winLabel === "Booyah"}/></td><td>{team.eliminations}</td><td>{team.placement}</td>{hasBonus&&<td>{team.bonusPoints??0}</td>}<td className={live.standingTotal}>{team.points}{threshold!==undefined&&team.points>=threshold&&(scoreOrdered.find(t=>t.rank===team.rank+1)?.points??-1)<threshold&&<span className={live.smashTarget}>SMASH POINT: {threshold}</span>}</td></tr>)}{!rows.length && <tr data-standing-empty="true"><td colSpan={hasBonus?8:7}><p className={live.standingsEmpty} role="status"><span>{normalizedQuery ? "No matching teams in this group." : "Standings are not available yet."}</span>{normalizedQuery && <button type="button" onClick={() => setQuery("")}>Clear search</button>}</p></td></tr>}</tbody></table>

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
    return <button type="button" key={team.id} onClick={() => inspectTeam(team)}><TeamCode team={team} /><span><strong>{team.team}</strong><small>{team.qualifiedThrough}</small>{stage && <time dateTime={stage.endsOn}>Qualified {formatDay(stage.endsOn)}</time>}</span><ArrowUpRightIcon size={18} aria-hidden="true" /></button>;
  })}</div></section>;
}

function SmashRule({ data }: { data: BmsdCheckpoint }) {
  const rule = data.smashRule;
  return <section className={live.printSection} id="smash-rule" aria-labelledby="smash-title"><header className={live.printHeader}><h2 id="smash-title">Smash rule</h2><span>Grand Finals · Day {rule.enabledFromDay}</span></header><div className={live.smashContent}><div className={live.smashFormula}><TrophyIcon size={26} aria-hidden="true" /><div><span>Match point target</span><strong>{rule.threshold!==undefined?`${rule.threshold} points`:`Leader after Match ${rule.thresholdAfterMatch}`}<span>{rule.threshold!==undefined?"Confirmed threshold":`+ ${rule.thresholdOffset} points`}</span></strong></div></div><ol><li><strong>Set the target</strong><p>{rule.threshold!==undefined?`The confirmed match point target is ${rule.threshold} points, active from Day ${rule.enabledFromDay}.`:`Normal scoring applies through Match ${rule.thresholdAfterMatch}. Add ${rule.thresholdOffset} to the leader’s total to set the Day ${rule.enabledFromDay} target.`}</p></li><li><strong>Become eligible</strong><p>A team becomes match point eligible when its total reaches or passes that target.</p></li><li><strong>Win a later match</strong><p>The first eligible team to earn a chicken dinner in a later match wins the title. A win in the match that reaches the target does not count.</p></li></ol><div className={live.smashFallback}><FlagCheckeredIcon size={20} aria-hidden="true" /><p>{rule.championTeamId?`${data.teams.find(t=>t.id===rule.championTeamId)?.team??"Champion"} won Smash in Match ${rule.decidedAfterMatch}.` : <>If no eligible team wins by Match {rule.finalMatch}, the team with the most points becomes champion.</>}</p></div></div></section>;
}
