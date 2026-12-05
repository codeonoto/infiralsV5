import { CrosshairIcon, ListNumbersIcon, RankingIcon } from "@phosphor-icons/react/dist/ssr";
import type { CompetitionStage } from "@/lib/esports/competition";
import type { EventArchiveData } from "@/lib/esports/types";
import { EventOverviewPanel } from "./event-overview-section";
import finish from "./esports-finishes.module.css";
import s from "./event-scoring.module.css";

type ScoringRules = {
  stages?: string[];
  eliminationPoints?: number;
  placementPoints: { place: string | number; points: number }[];
  tieBreakers: string[];
  notes?: string[];
  byGroup?: boolean;
};

const tieBreakLabels = {
  wins: "Match wins",
  eliminations: "Eliminations",
  placementPoints: "Placement points",
  lastMatchPlacement: "Last match placement",
};

function EventScoring({ rules }: { rules: ScoringRules[] }) {
  if (!rules.length) return null;

  return <EventOverviewPanel title="Scoring & tie-breakers">
    <div className={s.rules}>
      {rules.map(({ stages, eliminationPoints, placementPoints, tieBreakers, notes, byGroup }, index) =>
        <div className={s.rule} key={index}>
          {(stages?.length || byGroup) ? <header className={s.summary}>
            {!!stages?.length && <h3>{stages.join(" · ")}</h3>}
            {byGroup && <span className={s.tag}>Scored by group</span>}
          </header> : null}
          <div className={s.scoreGrid}>
            {eliminationPoints != null && <div className={s.elimination}>
              <h3 className={s.strip}><CrosshairIcon size={18} aria-hidden="true"/>Eliminations</h3>
              <p className={s.eliminationValue}><strong>{eliminationPoints}</strong>
                <span>{eliminationPoints === 1 ? "Point per elimination" : "Points per elimination"}</span></p>
            </div>}
            {placementPoints.length > 0 && <div className={s.placement}>
              <h3 className={s.strip}><RankingIcon size={18} aria-hidden="true"/>Placement points</h3>
              <dl className={s.points}>{placementPoints.map(({ place, points }) =>
                <div key={place} className={finish.medalTile} data-medal={Number(place) <= 3 ? place : undefined}
                  data-zero={points === 0 || undefined}><dt>#{place}</dt><dd>{points}</dd></div>)}</dl>
            </div>}
            {tieBreakers.length > 0 && <div className={s.tieBreakers}>
              <h3 className={s.strip}><ListNumbersIcon size={18} aria-hidden="true"/>Tie-break order</h3>
              <ol className={s.ties}>{tieBreakers.map((rule, order) =>
                <li key={order}><span aria-hidden="true">{String(order + 1).padStart(2, "0")}</span><span>{rule}</span></li>)}</ol>
            </div>}
          </div>
          {!!notes?.length && <ul className={s.notes}>{notes.map((note, index) => <li key={index}>{note}</li>)}</ul>}
        </div>)}
    </div>
  </EventOverviewPanel>;
}

export function CompetitionEventScoring({ stages }: { stages: readonly CompetitionStage[] }) {
  const groups = new Map<string, ScoringRules>();
  for (const { name, scoring } of stages) {
    if (!scoring) continue;
    const { eliminationPoints, placementPoints, tieBreakers, byGroup } = scoring;
    const key = JSON.stringify([eliminationPoints, placementPoints, tieBreakers, Boolean(byGroup)]);
    const existing = groups.get(key);
    if (existing) {
      existing.stages?.push(name);
      continue;
    }
    groups.set(key, {
      stages: stages.length > 1 ? [name] : undefined,
      eliminationPoints,
      placementPoints: placementPoints.map((points, index) => ({ place: index + 1, points })),
      tieBreakers: tieBreakers.map(rule => tieBreakLabels[rule]),
      byGroup,
    });
  }
  return <EventScoring rules={[...groups.values()]}/>;
}

export function ArchiveEventScoring({ archive }: { archive?: EventArchiveData }) {
  if (!archive) return null;
  const placementPoints = Object.entries(archive.placementPoints).map(([place, points]) => ({ place, points }));
  if (!placementPoints.length && !archive.tieBreakers.length && !archive.scoringNotes?.length) return null;

  return <EventScoring rules={[{ placementPoints, tieBreakers: archive.tieBreakers, notes: archive.scoringNotes }]}/>;
}
