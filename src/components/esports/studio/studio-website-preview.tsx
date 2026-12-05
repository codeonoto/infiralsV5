"use client";

import { useEffect, useMemo, useState } from "react";
import { eventArticleNews, type CoverageArticle } from "@/lib/esports/article-coverage-model";
import { visibleEventSections, type EventSection } from "@/lib/esports/event-sections";
import { projectStudioEvent, type StudioDocument } from "@/lib/esports/studio-model";
import { BgmiShowdown } from "../bgmi-showdown";
import { CompletedEventBanner } from "../completed-event-list";
import { EsportsSelect } from "../esports-select";
import { PrizeCurrencyProvider } from "../prize-currency";
import { StudioDialog } from "./studio-dialog";
import type { StudioEventSection } from "./studio-event-chrome";
import s from "./studio.module.css";

const sectionTab: Partial<Record<StudioEventSection, EventSection>> = { matches:"matches", teams:"teams", awards:"awards", statistics:"statistics", coverage:"news", broadcasts:"matches" };
const statusLabel = { upcoming:"Upcoming", ongoing:"Ongoing", completed:"Completed" } as const;

export function StudioWebsitePreview({ draft, now, section, container, onClose }: {
  draft: StudioDocument; now: number; section: StudioEventSection; container: HTMLElement | null; onClose: () => void;
}) {
  const [tab, setTab] = useState<EventSection>(sectionTab[section] ?? "overview");
  const [articles, setArticles] = useState<CoverageArticle[]>([]);
  const tabs = visibleEventSections(draft.status);
  const active = tabs.some(([id]) => id === tab) ? tab : "overview";
  const hasLinks = Boolean(draft.event.articleLinks?.length);
  useEffect(() => {
    if (active !== "news" || !hasLinks) return;
    const controller = new AbortController();
    void fetch("/api/admin/esports/imported-events?articles=1", { signal:controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(result => { if (!controller.signal.aborted && result?.articles) setArticles(result.articles); })
      .catch(() => {});
    return () => controller.abort();
  }, [active, hasLinks]);
  const event = useMemo(() => {
    const projected = projectStudioEvent(draft, new Date(now).toISOString(), now);
    const linked = active === "news" ? eventArticleNews(projected, articles) : [];
    return { ...projected, news:[...(projected.news ?? []).filter(entry => !linked.some(article => article.id === entry.id)),...linked] };
  }, [draft, now, active, articles]);

  return <StudioDialog title="Viewer preview" wide container={container} cancelLabel="Close preview" onClose={onClose}
    toolbar={<div className={s.viewerTools}><EsportsSelect label="Public section" value={active} options={tabs.map(([value,label]) => ({value,label}))}
      onValueChange={value => setTab(value as EventSection)}/></div>}>
    <div className={s.viewerContent} aria-label="Public event layout">
      <PrizeCurrencyProvider>
        <CompletedEventBanner event={event} status={statusLabel[draft.status]} preview/>
        <BgmiShowdown key={active} data={event.checkpoint} view="event" completed eventStatus={draft.status} eventTab={active} eventRecord={event} preview/>
      </PrizeCurrencyProvider>
    </div>
  </StudioDialog>;
}
