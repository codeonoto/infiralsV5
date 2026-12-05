"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowCounterClockwiseIcon, TrashIcon } from "@phosphor-icons/react";
import { esportsGames } from "@/lib/esports/types";
import type { StudioDeletedEvent } from "@/lib/esports/studio-server";
import { eventDaysRemaining, eventExpiry } from "@/lib/esports/event-retention";
import { formatEsportsDateTime } from "@/lib/esports/date-time";
import { StudioDialog } from "./studio-dialog";
import { StudioEditorButton, StudioEditorNotice } from "./studio-editor-ui";
import s from "./studio.module.css";

export function StudioDeletedEvents({ events, now, busy, readOnly, onRestore, onForceDelete, container }: {
  events: StudioDeletedEvent[]; now: number; busy: boolean; readOnly: boolean; container?: HTMLElement | null;
  onRestore: (event: StudioDeletedEvent) => Promise<boolean>;
  onForceDelete: (event: StudioDeletedEvent) => Promise<boolean>;
}) {
  const [pending, setPending] = useState<{ event: StudioDeletedEvent; restore: boolean } | null>(null);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [restored, setRestored] = useState<StudioDeletedEvent | null>(null);
  const visible = events.filter(event => !removedIds.includes(event.id));

  async function confirm() {
    if (!pending || busy || readOnly) return;
    const { event, restore } = pending;
    if (!await (restore ? onRestore(event) : onForceDelete(event))) return;
    setRemovedIds(ids => [...ids, event.id]);
    setRestored(restore ? event : null);
    setPending(null);
  }

  return <>
    <section className={s.deletedPage} aria-labelledby="deleted-events-heading">
      <header className={s.panelHeader}><h2 id="deleted-events-heading">Deleted events</h2><span>{visible.length} {visible.length === 1 ? "event" : "events"}</span></header>
      <p className={s.deletedNotice}>Shared events stay here until you restore them as drafts. Older Studio events have a 28-day restore period.</p>
      {restored && <div className={s.deletedRestore}>
        <StudioEditorNotice>“{restored.name}” {restored.shared ? "was restored as a draft." : "was restored."}</StudioEditorNotice>
        <Link className={s.buttonLink} href={`/admin/esports?event=${encodeURIComponent(restored.id)}`}>{restored.shared ? "Open restored draft" : "Open restored event"}</Link>
      </div>}
      <div className={s.deletedList}>{visible.map(event => {
        const expired = !event.shared && eventExpiry(event.at) <= now;
        const remaining = eventDaysRemaining(event.at, now);
        return <article className={s.deletedCard} key={event.id}>
          <header>
            <TrashIcon size={22} aria-hidden="true"/>
            <div><h3>{event.name}</h3><span>{esportsGames.find(game => game.id === event.game)?.label ?? "Esports"}</span></div>
            <strong data-expired={expired}>{event.shared ? "Restore anytime" : expired ? "Restore period ended" : `${remaining} ${remaining === 1 ? "day" : "days"} remaining`}</strong>
          </header>
          <dl>
            <div><dt>Moved to Trash</dt><dd>{formatEsportsDateTime(event.at)}</dd></div>
            {event.shared ? <div><dt>Restores as</dt><dd>Draft</dd></div> : <div><dt>Restore deadline</dt><dd>{formatEsportsDateTime(eventExpiry(event.at))}</dd></div>}
          </dl>
          <footer>
            <p>{event.shared ? "Scores, stats and version history are kept." : expired ? "Waiting for automatic cleanup." : "Stages, results and history can be restored together."}</p>
            <StudioEditorButton emphasis="primary" disabled={busy || readOnly || expired} onClick={() => setPending({ event, restore: true })}>
              <ArrowCounterClockwiseIcon size={17} aria-hidden="true"/>{event.shared ? "Restore draft" : "Restore event"}
            </StudioEditorButton>
            {!event.shared && <StudioEditorButton emphasis="danger" disabled={busy || readOnly} onClick={() => setPending({ event, restore: false })}>
              <TrashIcon size={17} aria-hidden="true"/>Force delete
            </StudioEditorButton>}
          </footer>
        </article>;
      })}</div>
      {!visible.length && <div className={s.empty}>No deleted events.</div>}
    </section>
    {pending && <StudioDialog title={pending.restore ? "Restore event?" : "Permanently delete event?"} compact destructive={!pending.restore}
      container={container} onClose={() => { if (!busy) setPending(null); }} disabled={busy || readOnly}
      applyLabel={pending.restore ? "Restore event" : "Permanently delete"} onApply={() => void confirm()}>
      {pending.restore ? <p>{pending.event.shared
        ? `Restore “${pending.event.name}” as a draft. Publish it from the editor when it’s ready to go live.`
        : `Restore “${pending.event.name}” to Events.`}</p>
        : <p>Permanently delete “{pending.event.name}” and its saved stages, results and history. Shared images and authored news are kept.</p>}
    </StudioDialog>}
  </>;
}
