"use client";

import { lazy, Suspense, useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ArrowLeftIcon, XIcon } from "@phosphor-icons/react";
import type { Competition } from "@/lib/esports/competition";
import type { FeedResult } from "@/lib/esports/competition-live-view";
import type { RankingBoard, RankingRow } from "@/lib/esports/rankings";
import { EsportsContentSkeleton } from "./esports-content-skeleton";
import actions from "./esports-report-actions.module.css";
import live from "./bgmi-live-feed.module.css";
import s from "./competition-match-sheet.module.css";

const CompetitionMatchSheet = lazy(() => import("./competition-match-sheet").then(module => ({ default: module.CompetitionMatchSheet })));
const CompetitionTeamMatchSheet = lazy(() => import("./competition-team-match-sheet").then(module => ({ default: module.CompetitionTeamMatchSheet })));
const CompetitionEntitySheet = lazy(() => import("./competition-entity-sheet").then(module => ({ default: module.CompetitionEntitySheet })));
const RankingSheet = lazy(() => import("./ranking-sheet").then(module => ({ default: module.RankingSheet })));

export type EntityReport = { kind: "stage" | "match"; id: string; label: string; stageId?: string }
  | { kind: "player"; id: string; teamId: string; label: string; stageId?: string };
export type RankingReport = { row: RankingRow; board: Omit<RankingBoard,"rows">; teamRanking?: { row: RankingRow; board: Omit<RankingBoard,"rows"> } };
export type ReportEvent = Pick<Competition,"id" | "game" | "name">;
export type CompetitionReport = { match: FeedResult; stageId: string } | { teamId: string; stageId: string; label?: string; rosterFirst?: boolean }
  | { entity: EntityReport } | { ranking: RankingReport };

function reportKey(report: CompetitionReport) {
  if ("ranking" in report) return `rank:${report.ranking.board.id}:${report.ranking.row.id}`;
  if ("entity" in report) {
    const entity = report.entity;
    return entity.kind === "player" ? `player:${entity.teamId}:${entity.id}` : `${entity.kind}:${entity.id}`;
  }
  return "match" in report ? `match:${report.match.id}` : `team:${report.teamId}`;
}

function reportLabel(report: CompetitionReport, event?: Competition) {
  if ("ranking" in report) return report.ranking.row.name;
  if ("entity" in report) return report.entity.label;
  if ("match" in report) return report.match.label;
  return report.label || event?.teams.find(team => team.id === report.teamId)?.name || "Team report";
}

export function dismissReportOnBackdrop(event: PointerEvent<HTMLDialogElement>) {
  if (event.button !== 0 || event.target !== event.currentTarget) return;
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) event.currentTarget.close();
}

function ReportFocus({ active, heading, children }: { active: boolean; heading: string; children: ReactNode }) {
  useEffect(() => { if (active) document.getElementById(heading)?.focus({preventScroll:true}); },[active,heading]);
  return children;
}

export function CompetitionReportDialog({ event, scope = event, initial, matchesPath = "", hideScores, shareTeamTarget, onClose }: {
  event?: Competition; scope?: ReportEvent; initial: CompetitionReport; matchesPath?: string; hideScores?: boolean;
  shareTeamTarget?: (teamId:string,stageId:string) => string; onClose: () => void;
}) {
  const [stack,setStack] = useState([initial]);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const current = stack.length-1;
  const heading = `${title}-${current}`;

  useEffect(() => {
    const panel = dialog.current;
    const opener = document.activeElement;
    if (panel && !panel.open) panel.showModal();
    return () => queueMicrotask(() => {
      if ((!panel?.isConnected || !panel.open) && opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll:true });
    });
  }, []);
  useEffect(() => { document.getElementById(heading)?.focus({preventScroll:true}); }, [heading]);

  function open(report: CompetitionReport) {
    setStack(previous => {
      const index = previous.findIndex(entry => reportKey(entry) === reportKey(report));
      return index >= 0 ? previous.slice(0,index+1) : [...previous,report];
    });
  }
  const close = () => dialog.current?.close();
  const back = () => setStack(previous => previous.slice(0,-1));

  return <dialog ref={dialog} className={`${live.teamPanel} ${s.sheet}`} aria-labelledby={heading}
    onPointerDown={dismissReportOnBackdrop} onClose={onClose} onCancel={event => {
      if (current > 0) { event.preventDefault(); back(); }
    }}>
    {current > 0 && <div className={s.reportBack}><button className={actions.action} type="button" onClick={back}>
      <ArrowLeftIcon size={16} aria-hidden="true"/>Back to {reportLabel(stack[current-1],event)}
    </button></div>}
    {stack.map((report,index) => {
      const titleId = `${title}-${index}`;
      const label = reportLabel(report,event);
      const inspectTeam = (teamId: string, stageId: string, label?: string) => open({teamId,stageId,label});
      const inspectEntity = (entity: EntityReport) => open({entity});
      return <div className={s.reportView} key={reportKey(report)} hidden={index !== current}>
        <Suspense fallback={<>
          <header className={s.heading}><div className={s.title}><h2 id={titleId} tabIndex={-1}>{label}</h2></div>
            <button type="button" className={s.close} aria-label="Close report" onClick={close}><XIcon size={20}/></button></header>
          <div className={s.body}><EsportsContentSkeleton label="Loading report" variant="table"/></div>
        </>}>
          <ReportFocus active={index === current} heading={titleId}>{"ranking" in report ? <RankingSheet report={report.ranking} title={titleId} onClose={close}
            onInspect={ranking => open({ranking})}/>
            : scope && ("entity" in report ? <CompetitionEntitySheet event={scope} report={report.entity} title={titleId}
              onClose={close} matchesPath={matchesPath} hideScores={hideScores} onInspectTeam={inspectTeam} onInspect={inspectEntity}/>
              : "match" in report ? event && <CompetitionMatchSheet event={event} match={report.match} stageId={report.stageId} matchesPath={matchesPath}
                title={titleId} onClose={close} onInspectTeam={inspectTeam} onInspectStage={(id,label) => inspectEntity({kind:"stage",id,label})}/>
              : <CompetitionTeamMatchSheet event={event ?? scope} teamId={report.teamId} stageId={report.stageId} fallbackName={label} rosterFirst={report.rosterFirst}
                title={titleId} onClose={close} shareTarget={shareTeamTarget && (stageId => shareTeamTarget(report.teamId,stageId))}
                onInspectMatch={(match,stageId) => event ? open({match,stageId}) : inspectEntity({kind:"match",id:match.id,label:match.label,stageId})}
                onInspectEntity={inspectEntity}/>)}</ReportFocus>
        </Suspense>
      </div>;
    })}
  </dialog>;
}
