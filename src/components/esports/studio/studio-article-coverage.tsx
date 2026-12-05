"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CoverageArticle } from "@/lib/esports/article-coverage-model";
import type { Competition } from "@/lib/esports/competition";
import type { CompletedEsportsEvent, EventNewsEntry } from "@/lib/esports/types";
import { esportsHref } from "@/lib/esports/section-navigation";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { EsportsSelect } from "../esports-select";
import { EsportsContentSkeleton } from "../esports-content-skeleton";
import { StudioDateField } from "./studio-date-field";
import { StudioEditorButton, StudioEditorCard, StudioEditorCardGrid, StudioEditorField, StudioEditorFields, StudioEditorNotice } from "./studio-editor-ui";
import s from "./studio-competition-editor.module.css";
import nav from "./studio-navigation-control.module.css";

export function StudioArticleCoverage({ event, articles, current, locked, published, canWriteArticles, onChange }: {
  event: Pick<Competition, "id" | "game" | "articleLinks">; articles: CoverageArticle[] | null; current: EventNewsEntry[]; locked: boolean; published: boolean;
  canWriteArticles: boolean; onChange: (links: NonNullable<Competition["articleLinks"]>) => void;
}) {
  const [chosen, setChosen] = useState("");
  const [query, setQuery] = useState("");
  const links = event.articleLinks ?? [];
  const options = (articles ?? []).filter(article => !links.some(link => link.id === article.id) &&
    (article.id === chosen || article.title.toLowerCase().includes(query.toLowerCase().trim())));
  const recapUrl = "/admin/articles?section=creator&recap=" + encodeURIComponent(esportsHref(event.game, "events/" + event.id));
  return <>
    <StudioEditorCard title="Linked coverage" actions={published && canWriteArticles && <Link className={nav.control} data-studio-action="" href={recapUrl} target="_blank" rel="noopener">
      <ArrowUpRightIcon size={15} aria-hidden="true"/>Start recap in Article Room
    </Link>}>
    <p>{links.length} linked {links.length === 1 ? "article" : "articles"}. Published events show their linked articles under News.</p>
    {links.length ? <StudioEditorCardGrid>
    {links.map(link => {
      const article = articles?.find(option => option.id === link.id);
      const existing = current.find(entry => entry.id === "article:" + link.id);
      const href = article?.path ?? existing?.articlePath;
      return <StudioEditorCard key={link.id} title={article?.title ?? existing?.title ?? "Article unavailable"}>
        <StudioDateField label="Verified on" value={link.verifiedOn ?? ""} disabled={locked}
          onChange={value => onChange(links.map(item => item.id === link.id ? { ...item, verifiedOn: value || null } : item))}/>
        <div className={s.actions}>{href && <Link className={nav.control} data-studio-action="" href={href} target="_blank" rel="noopener">Open article</Link>}
          <StudioEditorButton emphasis="danger" disabled={locked} onClick={() => onChange(links.filter(item => item.id !== link.id))}>Detach article</StudioEditorButton>
        </div>
      </StudioEditorCard>;
    })}
    </StudioEditorCardGrid> : <p>No articles are linked to this event.</p>}
    </StudioEditorCard>
    {articles ? <StudioEditorCard title="Attach published coverage">
      <p>Choose a published Article Room post. Its original link and publication date stay with it.</p>
      <StudioEditorFields>
        <StudioEditorField label="Search published articles"><input type="search" value={query} onChange={input => setQuery(input.target.value)}/></StudioEditorField>
        <EsportsSelect label="Published article" value={chosen} disabled={locked} onValueChange={setChosen}
          placeholder={options.length ? "Choose article" : "No matching articles"}
          options={options.map(article => ({ value: article.id, label: article.title }))}/>
      </StudioEditorFields>
      <div><StudioEditorButton emphasis="primary" disabled={locked || !chosen || links.length >= 25} onClick={() => {
        onChange([...links, { id: chosen, verifiedOn: null }]); setChosen(""); setQuery("");
      }}>Attach article</StudioEditorButton></div>
    </StudioEditorCard> : <EsportsContentSkeleton label="Loading published articles"/>}
  </>;
}

export function StudioNativeCoverage({ event, locked, published, canWriteArticles, onChange }: {
  event: CompletedEsportsEvent; locked: boolean; published: boolean; canWriteArticles: boolean;
  onChange: (links: NonNullable<Competition["articleLinks"]>) => void;
}) {
  const [articles, setArticles] = useState<CoverageArticle[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/admin/esports/imported-events?articles=1", { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw Error(result.error);
        if (!controller.signal.aborted) setArticles(result.articles);
      }).catch(() => { if (!controller.signal.aborted) setError("Published articles could not load."); });
    return () => controller.abort();
  }, []);
  return error ? <StudioEditorNotice error>{error}</StudioEditorNotice> : <StudioArticleCoverage event={event} articles={articles}
    current={event.news ?? []} locked={locked} published={published} canWriteArticles={canWriteArticles} onChange={onChange}/>;
}
