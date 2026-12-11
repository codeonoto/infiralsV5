import { competitionCardPodium } from "@/lib/esports/event-podium";
import type { Competition } from "@/lib/esports/competition";
import { eventSections, type EventSection } from "@/lib/esports/event-sections";
import type { EventNewsEntry } from "@/lib/esports/types";
import { EventOverviewPanel } from "./event-overview-section";
import s from "./event-overview-section.module.css";

export function CompetitionArchiveSummary({ event, path, sections, news }: {
  event: Competition;
  path: string;
  sections: EventSection[];
  news: EventNewsEntry[];
}) {
  const stageNames = [...new Set(event.stages.map(stage => stage.name.trim()).filter(Boolean))];
  const results = new Set([
    ...event.brMatches.filter(match => match.results.length > 0).map(match => match.id),
    ...(event.matchStandings ?? []).filter(board => board.rows.length > 0).map(board => board.id),
    ...event.series.filter(series => series.status === "completed" && series.score.every(score => score !== null)).map(series => series.id),
  ]).size;
  const completed = event.status === "completed";
  const winner = competitionCardPodium(event).find(place => place.rank === 1);
  const teamCount = event.teams.length;
  const source = event.sources.find(item => !item.retired && /^https?:\/\//i.test(item.url));
  const articles = news.filter(entry => entry.articlePath).slice(0, 4);
  if (!winner && !teamCount && !results && stageNames.length === 0 && !articles.length && !source) return null;

  const links = eventSections.filter(([section]) => section !== "overview" && sections.includes(section));
  return <EventOverviewPanel title={completed ? "Tournament recap" : "Tournament coverage"}>
    <div className={s.recordCopy}>
      {winner && <p><strong>{winner.name}</strong> won {event.name}{winner.points === undefined
        ? "." : " with " + winner.points.toLocaleString("en-IN") + " points."}</p>}
      {teamCount > 0 && <p>{teamCount} {teamCount === 1 ? "team" : "teams"} in the published tournament roster.</p>}
      {stageNames.length > 0 && <p>Stages include {stageNames.join(", ")}.</p>}
      {results > 0 && <p>Results are available for {results} {results === 1 ? "match" : "matches"}.</p>}
      {links.length > 0 && <nav aria-label="Tournament coverage">
        {links.map(([section, label], index) => <span key={section}>
          {index > 0 && " · "}<a href={path + "?tab=" + section}>{label}</a>
        </span>)}
      </nav>}
      {source && <p>Source: <a href={source.url} target="_blank" rel="noreferrer">{source.label}</a></p>}
      {articles.length > 0 && <ul>{articles.map(article =>
        <li key={article.id}><a href={article.articlePath}>{article.title}</a></li>
      )}</ul>}
    </div>
  </EventOverviewPanel>;
}
