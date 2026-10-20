"use client";

import { useState, type CSSProperties } from "react";
import { FlagIcon, AirplaneTiltIcon, BuildingsIcon, TreeIcon, SparkleIcon } from "@phosphor-icons/react";
import { competitionScores, judgingCategories } from "@/content/spirals-archive";
import "./result-chart-refinements.css";

const inks = ["#a63716", "#225c91", "#596957", "#89703d", "#67586f", "#4a747b", "#8b5750", "#776759", "#586f48", "#756d91"];
const categoryIcons = [FlagIcon, AirplaneTiltIcon, BuildingsIcon, TreeIcon, SparkleIcon];
const seriesOrder = [3, 4, 5, 6, 7, 8, 9, 0, 1, 2];

export function ResultLineChart() {
  const [selected, setSelected] = useState(0);
  const [visible, setVisible] = useState(() => competitionScores.map((_, index) => index < 3));
  const x = (index: number) => 65 + index * 210;
  const y = (score: number) => 295 - score * 48;
  const renderLegend = (index: number) => {
    const result = competitionScores[index];
    return <button key={result.name} type="button" aria-pressed={visible[index]} onClick={() => setVisible(current => current.map((value, i) => i === index ? !value : value))} style={{ "--line-ink": inks[index] } as CSSProperties}><span aria-hidden="true" />{result.name}{index < 3 && <b>{result.score}/25</b>}</button>;
  };

  return <div className="result-comparison result-comparison-ten">
    <div className="result-chart-heading"><h3>EVERY DETAIL COUNTS.</h3><p>Five categories. Ten teams. Scores out of five.</p></div>
    <div className="result-chart-key result-chart-key-primary" aria-label="Show or hide the three leading teams">{[0, 1, 2].map(renderLegend)}</div>
    <div className="result-chart-key result-chart-key-secondary" aria-label="Show or hide the remaining seven teams">{[3, 4, 5, 6, 7, 8, 9].map(renderLegend)}</div>
    <div className="result-chart-canvas">
      <svg viewBox="0 0 970 330" role="img" aria-label={`Judging scores for ${judgingCategories[selected]}. ${competitionScores.filter((_, i) => visible[i]).map(result => `${result.name}: ${result.scores[selected]} out of five`).join(". ")}`}>
        {[0, 1, 2, 3, 4, 5].map(score => <g key={score}><line x1="65" x2="905" y1={y(score)} y2={y(score)} className="result-chart-grid" /><text x="35" y={y(score) + 6} textAnchor="middle">{score}</text></g>)}
        <rect x={x(selected) - 42} y="35" width="84" height="270" className="result-chart-selection" />
        {seriesOrder.map(index => {
          const result = competitionScores[index];
          const leading = index < 3;
          return <g key={result.name} className={visible[index] ? "result-chart-series" : "result-chart-series is-hidden"} style={{ color: inks[index] }}><polyline points={result.scores.map((score, i) => `${x(i)},${y(score)}`).join(" ")} fill="none" stroke="currentColor" strokeWidth={leading ? 4 : 1.5} strokeDasharray={leading ? undefined : "2 6"} strokeLinecap="round" strokeLinejoin="round" />{result.scores.map((score, i) => <circle key={i} cx={x(i)} cy={y(score)} r={leading ? (i === selected ? 8 : 5) : (i === selected ? 4 : 2)} fill="var(--realms-paper, #dfd0bc)" stroke="currentColor" strokeWidth={leading ? 3 : 1.5} />)}</g>;
        })}
        {judgingCategories.map((category, i) => <rect key={category} x={x(i) - 84} y="25" width="168" height="285" fill="transparent" onPointerEnter={() => setSelected(i)} onClick={() => setSelected(i)} />)}
      </svg>
      <div className="result-chart-categories" aria-label="Compare a judging category">{judgingCategories.map((category, i) => { const Icon = categoryIcons[i]; return <button key={category} type="button" aria-pressed={i === selected} onFocus={() => setSelected(i)} onClick={() => setSelected(i)}><Icon size={26} aria-hidden="true" /><span>{category}</span></button>; })}</div>
    </div>
  </div>;
}
