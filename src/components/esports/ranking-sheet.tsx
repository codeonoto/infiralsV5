"use client";

import Image from "next/image";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { formatEsportsDate } from "@/lib/esports/date-time";
import type { RankingReport } from "./competition-report-dialog";
import { EsportsReportHeader } from "./esports-report-header";
import { EsportsReportTrigger } from "./esports-report-trigger";
import actions from "./esports-report-actions.module.css";
import s from "./competition-match-sheet.module.css";
import styles from "./competition-entity-sheet.module.css";

const points = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function RankingSheet({ report, title, onClose, onInspect }: {
  report: RankingReport; title: string; onClose: () => void; onInspect: (report: RankingReport) => void;
}) {
  const { row, board, teamRanking } = report;
  return <>
    <EsportsReportHeader title={title} name={row.name} context={board.kind === "teams" ? "Team ranking" : "Player ranking"} onClose={onClose}>
      <dl className={s.reportContext}>
        <div><dt>Ranking system</dt><dd>{board.system}</dd></div>
        {board.season && <div><dt>Season</dt><dd>{board.season}</dd></div>}
        {board.asOf && <div><dt>As of</dt><dd><time dateTime={board.asOf}>{formatEsportsDate(board.asOf)}</time></dd></div>}
      </dl>
    </EsportsReportHeader>
    <div className={s.body}>
      <section className={styles.ranking} data-photo={Boolean(row.photo) || undefined}>
        <div className={styles.sections}>
          <dl className={s.statGrid}>
            <div><dt>Rank</dt><dd>#{row.rank}</dd></div>
            <div><dt>Ranking points</dt><dd>{points.format(row.points)}</dd></div>
            {row.metrics.map((metric,index) => <div key={index}><dt>{metric.label}</dt><dd>{metric.value}</dd></div>)}
          </dl>
          {row.team && <section className={s.detailPanel}>
            <h3 className={s.resultsHeading}>{board.kind === "players" ? "Team" : "Organization"}</h3>
            <div className={styles.inset}>{teamRanking
              ? <EsportsReportTrigger label={"Open " + row.team + " team ranking"} onClick={() => onInspect(teamRanking)}>{row.team}</EsportsReportTrigger>
              : row.team}</div>
          </section>}
        </div>
        {row.photo && <figure className={styles.rankingPhoto}><Image src={row.photo} alt="" width={360} height={360} unoptimized/>
          {row.photoCredit && <figcaption>{row.photoCredit}</figcaption>}</figure>}
      </section>
    </div>
    {board.sourceUrl && <footer className={s.actions}><a className={actions.action} href={board.sourceUrl} target="_blank" rel="noopener noreferrer">
      {board.sourceLabel || "Ranking source"}<ArrowUpRightIcon size={15} aria-hidden="true"/>
    </a></footer>}
  </>;
}
