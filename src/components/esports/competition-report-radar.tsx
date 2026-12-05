import type { PlayerRadarAxis } from "@/lib/esports/competition-report-charts";
import { competitionMetricLabel } from "@/lib/esports/competition-stat-filters";
import s from "./competition-report-charts.module.css";

export function ReportRadar({ name, axes }: {name:string;axes:{key:string;label:string;ratio:number | null}[]}) {
  if (axes.length < 3 || axes.every(axis => axis.ratio === null)) return null;
  const spokes = axes.map((axis,index) => {
    const angle = (index / axes.length - .25) * 2 * Math.PI;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const point = (distance:number) => [160 + dx * distance, 91 + dy * distance] as const;
    const [x,y] = point(76);
    return { ...axis, point, x, y, anchor:dx > .15 ? "start" : dx < -.15 ? "end" : "middle", value:axis.ratio === null ? null : point(axis.ratio * 64) } as const;
  });
  const complete = spokes.every(spoke => spoke.value);

  return <div className={s.radar}>
    <svg viewBox="0 0 320 182" role="img" aria-label={name}>
      {[16,32,48,64].map(radius => <polygon key={radius} className={s.radarGrid} points={spokes.map(spoke => spoke.point(radius).join(",")).join(" ")}/>)}
      {spokes.map(spoke => <line key={spoke.key} className={s.radarGrid} x1={160} y1={91} x2={spoke.point(64)[0]} y2={spoke.point(64)[1]}/>)}
      {complete && <polygon className={s.radarShape} points={spokes.map(spoke => spoke.value?.join(",")).join(" ")}/>}
      {!complete && spokes.map((spoke,index) => {
        const next = spokes[(index+1)%spokes.length];
        return spoke.value && next.value && <line key={spoke.key} className={s.radarShape} x1={spoke.value[0]} y1={spoke.value[1]} x2={next.value[0]} y2={next.value[1]}/>;
      })}
      {spokes.map(spoke => <g key={spoke.key}>
        {spoke.value && <circle className={s.radarPoint} cx={spoke.value[0]} cy={spoke.value[1]} r={3} />}
        <text className={s.radarLabel} x={spoke.x} y={spoke.y} textAnchor={spoke.anchor} dominantBaseline="middle">{spoke.label}</text>
      </g>)}
    </svg>
  </div>;
}

const playerAxisLabels: Record<string,string> = {
  eliminations:"Elims", survivalSeconds:"Survival", mostEliminations:"Most elims",
  eliminationsPerMatch:"Elims / match", killsPerMatch:"Kills / match",
  fivePlusEliminationMatches:"5+ elim games", zeroEliminationMatches:"0 elim games",
};

export function PlayerStageRadar({ name, axes }: { name:string; axes:PlayerRadarAxis[] }) {
  return <ReportRadar name={name} axes={axes.map(axis => ({
    ...axis, label:playerAxisLabels[axis.key] ?? competitionMetricLabel(axis.key),
  }))}/>;
}
