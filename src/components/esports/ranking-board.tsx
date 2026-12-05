"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon, UserIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { rankingPage, type RankingBoard as Board, type RankingKind } from "@/lib/esports/rankings";
import type { GameId } from "@/lib/esports/types";
import { EsportsFrameDivider, EsportsSectionFrame } from "./esports-section-frame";
import { EsportsSectionSearch } from "./esports-section-search";
import { CompetitionReportDialog, type RankingReport } from "./competition-report-dialog";
import { EsportsReportTrigger } from "./esports-report-trigger";
import frame from "./esports-section-frame.module.css";
import { EsportsEmptyState } from "./esports-empty-state";
import s from "./ranking-board.module.css";

const pointsFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const rankingTypes = [
  { value: "teams", label: "Teams", icon: UsersThreeIcon },
  { value: "players", label: "Players", icon: UserIcon },
] as const;

export function RankingBoard({ game, boards, preview = false }: {
  game: GameId; boards: Board[]; preview?: boolean;
}) {
  const [kind, setKind] = useState<RankingKind>(preview ? boards[0]?.kind ?? "teams" : "teams");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [report, setReport] = useState<RankingReport>();
  const board = boards.find(item => item.game === game && item.kind === kind);
  const term = query.trim().toLowerCase();
  const count = board?.rows.filter(row => `${row.name} ${row.team}`.toLowerCase().includes(term)).length ?? 0;
  const pages = Math.max(1, Math.ceil(count / 10));
  const current = Math.min(page, pages - 1);
  const rows = board ? rankingPage(board.rows, current, query) : [];
  const entity = kind === "teams" ? "team" : "player";

  const body = <div className={s.rankings} data-kind={kind} data-preview={preview || undefined}>
    <div className={`${frame.controls} ${s.controls}`} role="group" aria-label="Ranking filters">
      <div className={s.kindField}>
        <span>Ranking type</span>
        <div className={s.kindButtons} role="group" aria-label="Ranking type">
          {rankingTypes.map(({ value, label, icon: Icon }) => <button type="button" key={value}
            aria-pressed={kind === value} onClick={() => { setKind(value); setPage(0); setQuery(""); }}>
            <Icon size={15} aria-hidden="true"/>{label}
          </button>)}
        </div>
      </div>
      <EsportsSectionSearch label={`Search ${kind}`} placeholder="Name or team" value={query}
        onValueChange={value => { setQuery(value); setPage(0); }}/>
      <span className={frame.filterCount} aria-live="polite">{count} {count === 1 ? entity : kind}</span>
    </div>
    {!preview && <EsportsFrameDivider />}
    <div className={s.results}>
      {board && rows.length > 0 && <ol className={s.cards} aria-label={kind === "teams" ? "Team rankings" : "Player rankings"}>
        {rows.map(row => {
          const featured = row.rank <= 3;
          const showPhoto = kind === "teams" || row.rank <= 10;
          const Icon = kind === "teams" ? UsersThreeIcon : UserIcon;
          return <li key={row.id} data-rank={row.rank}
            data-large={row.rank <= 10} data-photo={showPhoto && Boolean(row.photo)}>
            <article className={s.card}>
              <div className={s.body}>
                <div className={s.copy}>
                  <header><span className={s.place}>#{String(row.rank).padStart(2, "0")}</span><h2>{preview ? row.name
                    : <EsportsReportTrigger label={"Open " + row.name + " " + entity + " ranking"} onClick={() => {
                      const teamBoard = kind === "players" && row.team && boards.find(item =>
                        item.game === game && item.kind === "teams" && item.season === board.season && item.system === board.system);
                      const candidates = teamBoard ? teamBoard.rows.filter(team => team.name.trim().toLowerCase() === row.team.trim().toLowerCase()) : [];
                      setReport({row,board,teamRanking:teamBoard && candidates.length === 1 ? {row:candidates[0],board:teamBoard} : undefined});
                    }}>{row.name}</EsportsReportTrigger>}</h2></header>
                  <dl>
                    <div><dt>Ranking points</dt><dd>{pointsFormat.format(row.points)}</dd></div>
                    {row.team && <div><dt>{kind === "players" ? "Team" : "Organization"}</dt><dd>{row.team}</dd></div>}
                    {row.metrics.map((metric, index) => <div key={index}><dt>{metric.label}</dt><dd>{metric.value}</dd></div>)}
                  </dl>
                </div>
                {showPhoto && <div className={s.photo}>
                  {row.photo ? <Image src={row.photo} alt={row.name} width={720} height={900} unoptimized
                    style={{ objectPosition: row.photoPosition ?? "50% 100%" }}/>
                    : <Icon size={featured ? 90 : 36} aria-hidden="true"/>}
                </div>}
              </div>
            </article>
          </li>;
        })}
      </ol>}
      {!rows.length && <EsportsEmptyState announce title={board?.rows.length ? "No matching rankings" : "Rankings pending"}
        description={board?.rows.length ? "Try another search term." : `No ${entity} rankings have been published.`}/>}
      {count > 0 && <nav className={s.pagination} aria-label="Ranking pages">
        <span>{current * 10 + 1}–{Math.min((current + 1) * 10, count)} of {count}</span>
        <button type="button" disabled={current === 0} aria-label="Previous 10 rankings" onClick={() => setPage(current - 1)}>
          <ArrowLeftIcon size={20} aria-hidden="true"/>
        </button>
        <button type="button" disabled={current >= pages - 1} aria-label="Next 10 rankings" onClick={() => setPage(current + 1)}>
          <ArrowRightIcon size={20} aria-hidden="true"/>
        </button>
      </nav>}
      {board && <div className={s.source}>
        <div><strong>{board.system}</strong><span>Source date: {board.asOf} · {board.season}</span></div>
        {board.sourceUrl && <a href={board.sourceUrl} target="_blank" rel="noreferrer">{board.sourceLabel}</a>}
      </div>}
    </div>
  </div>;
  return preview ? <section aria-label="Rankings preview">{body}</section>
    : <EsportsSectionFrame title="Rankings">{body}
      {report && <CompetitionReportDialog initial={{ranking:report}} onClose={() => setReport(undefined)}/>}
    </EsportsSectionFrame>;
}
