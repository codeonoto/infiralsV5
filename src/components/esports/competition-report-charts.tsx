"use client";

import { useId, type ReactNode } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CompetitionTeamProfile } from "@/lib/esports/competition-team-profile";
import type { CompetitionTeamMatch } from "@/lib/esports/competition-scorecard";
import { competitionPlayerRadars, competitionPointsByMap, competitionPointsByMatch } from "@/lib/esports/competition-report-charts";
import { competitionMetricLabel } from "@/lib/esports/competition-stat-filters";
import { formatEsportsDate } from "@/lib/esports/date-time";
import { matchCardTitle } from "./competition-match-card-parts";
import { EsportsReportTrigger } from "./esports-report-trigger";
import { PlayerStageRadar, ReportRadar } from "./competition-report-radar";
import s from "./competition-report-charts.module.css";

const scoreNumber = new Intl.NumberFormat("en-IN",{maximumFractionDigits:2});
const chartTick = {fill:"var(--es-ink)",fontFamily:"var(--font-esports-ui)",fontSize:11,fontWeight:700};

function ChartCard({ title, detail, children }: {title:ReactNode; detail?:string; children:ReactNode}) {
  const id = useId();
  return <section className={s.card} aria-labelledby={id}>
    <header className={s.heading}><h4 id={id} className={s.chartTitle}>{title}</h4>{detail && <p>{detail}</p>}</header>
    {children}
  </section>;
}

function ChartStats({ items }: {items:{key:string;label:string;value:number;detail?:string}[]}) {
  return <dl className={s.chartStats}>{items.map(item => <div key={item.key} data-stat={item.key}>
    <dt>{item.label}</dt><dd>{scoreNumber.format(item.value)}{item.detail && <small>{item.detail}</small>}</dd>
  </div>)}</dl>;
}

export function TeamReportCharts({ rows }: { rows: CompetitionTeamMatch[] }) {
  const points = competitionPointsByMatch(rows);
  const maps = competitionPointsByMap(rows);
  const scored = points.flatMap(point => point.points === null ? [] : [point.points]);
  const byId = new Map(points.map(point => [point.id,point]));
  const mapMax = Math.max(1,...maps.map(map => Math.ceil(map.average)));
  if (!scored.length && !maps.length) return null;

  return <div className={s.teamCharts} data-two-charts={Boolean(scored.length && maps.length)}>
    {!!scored.length && <ChartCard title="Match points trend" detail={`${scored.length} of ${points.length} matches scored`}>
      <div className={s.trend}>
        <ResponsiveContainer width="100%" height={201} minWidth={0} initialDimension={{width:340,height:201}}>
          <LineChart data={points} margin={{top:12,right:17,left:0,bottom:1}} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="var(--es-soft-line)" strokeDasharray="3 5"/>
            <YAxis width={34} domain={[0,"auto"]} allowDecimals={false} tick={chartTick} tickLine={false} axisLine={false}/>
            <XAxis dataKey="id" tickFormatter={id => {
              const point = byId.get(id);
              return point?.number == null ? point?.date?.slice(5) ?? "" : `M${point.number}`;
            }} interval="preserveStartEnd" minTickGap={10} tickMargin={10} tick={chartTick} tickLine={false} axisLine={false}/>
            <Tooltip isAnimationActive={false} filterNull={false} cursor={{stroke:"var(--es-soft-line)",strokeDasharray:"4 4"}}
              content={({active,label}) => {
                const point = active ? byId.get(String(label)) : undefined;
                if (!point) return null;
                const {title,number} = matchCardTitle(point.title);
                const matchNumber = point.number ?? number;
                return <div className={s.tooltip} role="status" aria-atomic="true">
                  <div className={s.tooltipMatch}>
                    {matchNumber != null && <span>Match {matchNumber}</span>}
                    <strong>{title}</strong>
                    {point.date && <time dateTime={point.date}>{formatEsportsDate(point.date)}</time>}
                  </div>
                  <div className={s.tooltipScore}>
                    <strong>{point.points == null ? "—" : scoreNumber.format(point.points)}</strong>
                    <span>{point.points == null ? "Points unavailable" : "Match points"}</span>
                  </div>
                </div>;
              }}/>
            <Line name="Match points" type="linear" dataKey="points" stroke="var(--es-accent-ink)" strokeWidth={2.75}
              dot={(points.length <= 24 || scored.length < 3) && {r:3.75,fill:"var(--es-accent-ink)",stroke:"var(--es-bg)",strokeWidth:1.5}}
              activeDot={{r:5.5,fill:"var(--es-accent-ink)",stroke:"var(--es-bg)",strokeWidth:1.5}} connectNulls={false} isAnimationActive={false}/>
          </LineChart>
        </ResponsiveContainer>
      </div>
      <ChartStats items={[
        {key:"best",label:"Best match points",value:Math.max(...scored)},
        {key:"average",label:"Points per match",value:scored.reduce((total,points) => total+points,0)/scored.length},
      ]}/>
    </ChartCard>}
    {!!maps.length && <ChartCard title="Average points by map" detail="Points per scored match">
      <ReportRadar name="Average points by map radar" axes={maps.map(map => ({key:map.id,label:map.label,ratio:map.average/mapMax}))}/>
      <ChartStats items={maps.map(map => ({key:map.id,label:map.label,value:map.average,detail:`${map.matches} ${map.matches === 1 ? "match" : "matches"}`}))}/>
    </ChartCard>}
  </div>;
}

function playerStatLabel(key:string) {
  if (key === "survivalSeconds") return "Survival (s)";
  if (key === "eliminationsPerMatch") return "Eliminations per match";
  if (key === "killsPerMatch") return "Kills per match";
  return competitionMetricLabel(key);
}

export function PlayerReportCards({ players, columns, onInspect }: {
  players:CompetitionTeamProfile["stages"][number]["players"]; columns:string[]; onInspect?:(id:string,name:string)=>void;
}) {
  const reports = competitionPlayerRadars(players,columns);
  const hasRadar = reports.some(player => player.axes.length >= 3 && player.axes.some(axis => axis.ratio !== null));
  return <div className={s.playerPanel}>
    {hasRadar && <p className={s.scaleNote}>Each axis uses the team’s highest recorded value for this stage.</p>}
    <div className={s.playerCards}>
      {reports.map(player => <ChartCard key={player.id}
        title={onInspect ? <EsportsReportTrigger onClick={() => onInspect(player.id,player.name)}>{player.name}</EsportsReportTrigger> : player.name}>
        <PlayerStageRadar name={`${player.name} stats radar`} axes={player.axes}/>
        <ChartStats items={player.stats.map(stat => ({...stat,label:playerStatLabel(stat.key)}))}/>
      </ChartCard>)}
    </div>
  </div>;
}
